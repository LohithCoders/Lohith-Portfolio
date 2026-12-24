'use client';

import {motion, useAnimationControls} from 'framer-motion';
import {useEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import {companionArtwork} from '@/data/cinematic';

type Position = {x: number; y: number};
type Action = 'acting' | 'tapping' | 'rolling' | '';

const sceneObstacles: Record<number, string[]> = {
  0: ['.archive-title', '.archive-kicker', '.archive-meta', '.timeline-track'],
  1: ['.signal-console', '.archive-caption'],
  2: ['.case-file', '.case-stamp', '.variant-brief'],
  4: ['.walk-title'],
};

function getSceneObstacles(root: HTMLDivElement, scene: number): DOMRect[] {
  const activeScene = root.closest('.cinematic-host')?.querySelector<HTMLElement>('.scene.on');
  const elements = [
    ...((sceneObstacles[scene] ?? []).flatMap(selector => activeScene ? [...activeScene.querySelectorAll<HTMLElement>(selector)] : [])),
    ...document.querySelectorAll<HTMLElement>('.cinematic-host .hud, .cinematic-host .cinematic-skip, .cinematic-host .sound-orb'),
  ].filter(element => {
    const style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > .35;
  });
  const obstacles = elements.map(element => element.getBoundingClientRect());
  if (scene === 4) obstacles.push(new DOMRect(window.innerWidth * .43, window.innerHeight * .09, window.innerWidth * .34, window.innerHeight * .5));
  return obstacles;
}

function findOpenSpot(root: HTMLDivElement, scene: number): Position | null {
  const width = root.offsetWidth || Math.min(window.innerWidth * .2, 150);
  const height = root.offsetHeight || width * 1.05;
  const rightLimit = Math.max(8, window.innerWidth - width - 14);
  const bottomLimit = Math.max(8, window.innerHeight - height - 18);
  const preferred = scene === 0 ? [.69, .48] : scene === 1 ? [.88, .35] : scene === 4 ? [.26, .69] : null;
  const candidates = [
    ...(preferred ? [preferred] : []),
    [.035, .12], [.78, .12], [.035, .68], [.78, .66],
    [.035, .4], [.78, .4], [.4, .08], [.4, .68],
  ].map(([x, y]) => ({x: Math.min(rightLimit, Math.round(window.innerWidth * x)), y: Math.min(bottomLimit, Math.round(window.innerHeight * y))}));
  const obstacles = getSceneObstacles(root, scene);
  let best: {position: Position; cost: number; overlap: number} | undefined;
  for (const [index, position] of candidates.entries()) {
    const box = {left: position.x, top: position.y, right: position.x + width, bottom: position.y + height};
    let overlap = 0;
    for (const obstacle of obstacles) {
      const intersection = Math.max(0, Math.min(box.right, obstacle.right) - Math.max(box.left, obstacle.left)) * Math.max(0, Math.min(box.bottom, obstacle.bottom) - Math.max(box.top, obstacle.top));
      overlap += intersection / Math.max(1, width * height);
    }
    const previous = root.getBoundingClientRect();
    const distance = Math.hypot(position.x - previous.left, position.y - previous.top);
    const cost = overlap * 1000 + index * 2 - Math.min(distance / Math.max(window.innerWidth, window.innerHeight), 1) * .05;
    if (!best || cost < best.cost) best = {position, cost, overlap};
  }
  return best && best.overlap < .22 ? best.position : null;
}

function circularPath(start: Position, end: Position, width: number, height: number, obstacles: DOMRect[]): Position[] {
  const dx = end.x - start.x, dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 28) return [end];
  const ux = dx / distance, uy = dy / distance;
  const amplitude = Math.min(distance * .36, 160);
  const bounds = {left: 8, top: 8, right: window.innerWidth - width - 8, bottom: window.innerHeight - height - 16};
  const paths = [1, -1].map(side => Array.from({length: 9}, (_, index) => {
    const progress = index / 8;
    const bend = Math.sin(Math.PI * progress) * amplitude * side;
    return {
      x: start.x + dx * progress - uy * bend,
      y: start.y + dy * progress + ux * bend,
    };
  }));
  const cost = (path: Position[]) => path.slice(1, -1).reduce((total, point) => {
    const box = {left: point.x, top: point.y, right: point.x + width, bottom: point.y + height};
    const outside = Math.max(0, bounds.left - box.left) + Math.max(0, bounds.top - box.top) + Math.max(0, box.right - bounds.right) + Math.max(0, box.bottom - bounds.bottom);
    const covered = obstacles.reduce((sum, obstacle) => sum + Math.max(0, Math.min(box.right, obstacle.right) - Math.max(box.left, obstacle.left)) * Math.max(0, Math.min(box.bottom, obstacle.bottom) - Math.max(box.top, obstacle.top)) / Math.max(1, width * height), 0);
    return total + outside * 8 + covered * 18;
  }, 0);
  const selected = (cost(paths[0]) <= cost(paths[1]) ? paths[0] : paths[1]).map(point => ({
    x: Math.max(bounds.left, Math.min(bounds.right, point.x)),
    y: Math.max(bounds.top, Math.min(bounds.bottom, point.y)),
  }));
  selected[0] = start;
  selected[selected.length - 1] = end;
  return selected;
}

export function ClockCompanion({scene, hint, onEnable, onDismiss}: {
  scene: number;
  hint: boolean;
  onEnable: () => void;
  onDismiss: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{x: number; y: number; left: number; top: number; moved: boolean} | null>(null);
  const currentPosition = useRef<Position | null>(null);
  const rolling = useRef(false);
  const sceneRef = useRef(scene);
  const moveRequest = useRef<(() => void) | null>(null);
  const suppressClick = useRef(false);
  const controls = useAnimationControls();
  const [action, setAction] = useState<Action>('');
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let cancelled = false;
    let moving = false;
    let completedScene: number | null = null;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const moveToOpenSpace = async (targetScene: number, initial: boolean) => {
      if (targetScene === 3) {
        setUnavailable(true);
        controls.set({opacity: 0});
        return;
      }
      const destination = findOpenSpot(element, targetScene);
      if (!destination) {
        setUnavailable(true);
        controls.start({opacity: 0, transition: {duration: .18}});
        return;
      }
      setUnavailable(false);
      if (!currentPosition.current || initial || motionPreference.matches) {
        currentPosition.current = destination;
        controls.set({x: destination.x, y: destination.y, rotate: 0, rotateY: 0, opacity: 1});
        return;
      }
      const previous = currentPosition.current;
      const path = circularPath(previous, destination, element.offsetWidth, element.offsetHeight, getSceneObstacles(element, targetScene));
      rolling.current = true;
      setAction('rolling');
      await new Promise(resolve => window.setTimeout(resolve, 150));
      if (cancelled) return;
      await controls.start({
        x: path.map(point => point.x),
        y: path.map(point => point.y),
        rotate: [0, 45, 90, 180, 270, 315, 360],
        opacity: 1,
        transition: {duration: 1.18, ease: 'easeInOut'},
      });
      if (cancelled) return;
      currentPosition.current = destination;
      controls.set({x: destination.x, y: destination.y, rotate: 0, rotateY: 0, opacity: 1});
      await new Promise(resolve => window.setTimeout(resolve, 110));
      rolling.current = false;
      if (!cancelled) setAction('');
    };

    const processLatestScene = async () => {
      if (cancelled || moving) return;
      moving = true;
      try {
        while (!cancelled && completedScene !== sceneRef.current) {
          const targetScene = sceneRef.current;
          const initial = completedScene === null;
          completedScene = targetScene;
          await moveToOpenSpace(targetScene, initial);
        }
      } finally {
        moving = false;
        if (!cancelled && completedScene !== sceneRef.current) void processLatestScene();
      }
    };
    moveRequest.current = () => {void processLatestScene();};
    void processLatestScene();
    const onResize = () => {
      const currentScene = sceneRef.current;
      if (currentScene === 3 || rolling.current) return;
      const destination = findOpenSpot(element, currentScene);
      if (!destination) return;
      currentPosition.current = destination;
      controls.start({x: destination.x, y: destination.y, rotate: 0, rotateY: 0, transition: motionPreference.matches ? {duration: 0} : {duration: .25}});
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelled = true;
      const transform = element.style.transform;
      const x = Number.parseFloat(transform.match(/translateX\((-?[\d.]+)px\)/)?.[1] ?? '');
      const y = Number.parseFloat(transform.match(/translateY\((-?[\d.]+)px\)/)?.[1] ?? '');
      if (Number.isFinite(x) && Number.isFinite(y)) currentPosition.current = {x, y};
      controls.stop();
      controls.set({x: currentPosition.current?.x ?? 0, y: currentPosition.current?.y ?? 0, rotate: 0, rotateY: 0, opacity: sceneRef.current === 3 ? 0 : 1});
      rolling.current = false;
      moveRequest.current = null;
      window.removeEventListener('resize', onResize);
    };
  }, [controls]);

  useEffect(() => {sceneRef.current = scene; moveRequest.current?.();}, [scene]);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let next: ReturnType<typeof setTimeout>;
    let finish: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(next);
      if (document.hidden || motionPreference.matches || sceneRef.current === 3) return;
      next = setTimeout(() => {
        if (rolling.current) {schedule(); return;}
        setAction(Math.random() < .55 ? 'tapping' : 'acting');
        finish = setTimeout(() => {if (!rolling.current) setAction(''); schedule();}, 1350);
      }, 2000 + Math.random() * 4000);
    };
    const reset = () => {clearTimeout(next); clearTimeout(finish); if (!rolling.current) setAction(''); schedule();};
    schedule();
    document.addEventListener('visibilitychange', reset);
    motionPreference.addEventListener('change', reset);
    return () => {
      clearTimeout(next); clearTimeout(finish);
      document.removeEventListener('visibilitychange', reset);
      motionPreference.removeEventListener('change', reset);
    };
  }, [scene]);

  const move = (left: number, top: number) => {
    const bounds = root.current?.getBoundingClientRect();
    if (!bounds) return;
    const destination = {
      x: Math.max(0, Math.min(window.innerWidth - bounds.width, left)),
      y: Math.max(0, Math.min(window.innerHeight - bounds.height - 12, top)),
    };
    currentPosition.current = destination;
    controls.stop();
    controls.set({x: destination.x, y: destination.y, rotate: 0, rotateY: 0, opacity: 1});
  };
  const start = (event: PointerEvent<HTMLButtonElement>) => {
    const bounds = root.current?.getBoundingClientRect();
    if (!bounds) return;
    drag.current = {x:event.clientX, y:event.clientY, left:bounds.left, top:bounds.top, moved:false};
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const movePointer = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    const d = drag.current;
    const dx = event.clientX - d.x, dy = event.clientY - d.y;
    if (Math.hypot(dx, dy) > 4) d.moved = true;
    if (d.moved) move(d.left + dx, d.top + dy);
  };
  const end = () => {
    suppressClick.current = drag.current?.moved ?? false;
    drag.current = null;
  };
  const keyboardMove = (event: KeyboardEvent<HTMLButtonElement>) => {
    const offsets: Record<string, [number, number]> = {
      ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16],
    };
    const offset = offsets[event.key], bounds = root.current?.getBoundingClientRect();
    if (!offset || !bounds) return;
    event.preventDefault();
    move(bounds.left + offset[0], bounds.top + offset[1]);
  };

  return <motion.div ref={root} className={`clock-companion ${action}`} style={{left: 0, top: 0, right: 'auto', bottom: 'auto', pointerEvents: unavailable ? 'none' : 'auto'}} animate={controls} aria-hidden={unavailable}>
    {hint && !unavailable && <div className="cinematic-sound-hint">
      <span>Enable cinematic sound?</span>
      <button type="button" onClick={onEnable}>Enable</button>
      <button type="button" aria-label="Dismiss sound suggestion" onClick={onDismiss}>×</button>
    </div>}
    <button type="button" className="clock-companion-trigger" aria-label="Clock companion. Drag or use arrow keys to move. Activate to check the watch."
      onPointerDown={start} onPointerMove={movePointer} onPointerUp={end} onPointerCancel={end}
      onKeyDown={keyboardMove} onClick={() => {
        if (rolling.current) return;
        if (suppressClick.current) {suppressClick.current=false; return;}
        setAction('');
        window.requestAnimationFrame(() => setAction('acting'));
      }}>
      <span dangerouslySetInnerHTML={{__html:companionArtwork}}/>
    </button>
  </motion.div>;
}
