'use client';

import {motion, useAnimationControls} from 'framer-motion';
import {useEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import {companionArtwork} from '@/data/cinematic';

type Position = {x: number; y: number};
type Action = 'acting' | 'tapping' | 'walking' | '';

const sceneObstacles: Record<number, string[]> = {
  0: ['.archive-title', '.archive-kicker', '.archive-meta', '.timeline-track'],
  1: ['.signal-console', '.archive-caption'],
  2: ['.case-file', '.case-stamp', '.variant-brief'],
  4: ['.walk-title'],
};

function findOpenSpot(root: HTMLDivElement, scene: number): Position | null {
  const width = root.offsetWidth || Math.min(window.innerWidth * .2, 150);
  const height = root.offsetHeight || width * 1.05;
  const rightLimit = Math.max(8, window.innerWidth - width - 14);
  const bottomLimit = Math.max(8, window.innerHeight - height - 90);
  const activeScene = root.closest('.cinematic-host')?.querySelector<HTMLElement>('.scene.on');
  const obstacles = [
    ...((sceneObstacles[scene] ?? []).flatMap(selector => activeScene ? [...activeScene.querySelectorAll<HTMLElement>(selector)] : [])),
    ...document.querySelectorAll<HTMLElement>('.cinematic-host .hud, .cinematic-host .cinematic-skip, .cinematic-host .sound-orb'),
  ].filter(element => {
    const style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > .35;
  }).map(element => element.getBoundingClientRect());

  if (scene === 4) {
    const screen = {left: window.innerWidth * .43, top: window.innerHeight * .09, right: window.innerWidth * .77, bottom: window.innerHeight * .59};
    obstacles.push(screen as DOMRect);
  }

  const candidates = [
    [.035, .12], [.78, .12], [.035, .68], [.78, .66],
    [.035, .4], [.78, .4], [.4, .08], [.4, .68],
  ].map(([x, y]) => ({x: Math.min(rightLimit, Math.round(window.innerWidth * x)), y: Math.min(bottomLimit, Math.round(window.innerHeight * y))}));
  let best: {position: Position; cost: number; overlap: number} | undefined;
  for (const position of candidates) {
    const box = {left: position.x, top: position.y, right: position.x + width, bottom: position.y + height};
    let overlap = 0;
    for (const obstacle of obstacles) {
      const intersection = Math.max(0, Math.min(box.right, obstacle.right) - Math.max(box.left, obstacle.left)) * Math.max(0, Math.min(box.bottom, obstacle.bottom) - Math.max(box.top, obstacle.top));
      overlap += intersection / Math.max(1, width * height);
    }
    const previous = root.getBoundingClientRect();
    const distance = Math.hypot(position.x - previous.left, position.y - previous.top);
    const cost = overlap * 1000 - Math.min(distance / Math.max(window.innerWidth, window.innerHeight), 1) * 2;
    if (!best || cost < best.cost) best = {position, cost, overlap};
  }
  return best && best.overlap < .22 ? best.position : null;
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
  const suppressClick = useRef(false);
  const controls = useAnimationControls();
  const [action, setAction] = useState<Action>('');
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let cancelled = false;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const moveToOpenSpace = async (initial = false) => {
      if (scene === 3) {
        setUnavailable(true);
        controls.set({opacity: 0});
        return;
      }
      const destination = findOpenSpot(element, scene);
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
      const heading = destination.x >= previous.x ? 1 : -1;
      await controls.start({opacity: 1, rotateY: heading * 58, rotate: heading * 8, transition: {duration: .2, ease: 'easeInOut'}});
      if (cancelled) return;
      setAction('walking');
      await controls.start({x: destination.x, y: destination.y, transition: {duration: .82, ease: [.22, .7, .2, 1]}});
      if (cancelled) return;
      currentPosition.current = destination;
      await controls.start({rotateY: 0, rotate: 0, transition: {duration: .18, ease: 'easeOut'}});
      if (!cancelled) setAction('');
    };

    void moveToOpenSpace(!currentPosition.current);
    const onResize = () => {
      if (scene === 3) return;
      const destination = findOpenSpot(element, scene);
      if (!destination) return;
      currentPosition.current = destination;
      controls.start({x: destination.x, y: destination.y, rotate: 0, rotateY: 0, transition: motionPreference.matches ? {duration: 0} : {duration: .25}});
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelled = true;
      controls.stop();
      window.removeEventListener('resize', onResize);
    };
  }, [controls, scene]);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let next: ReturnType<typeof setTimeout>;
    let finish: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(next);
      if (document.hidden || motionPreference.matches || scene === 3) return;
      next = setTimeout(() => {
        setAction(Math.random() < .55 ? 'tapping' : 'acting');
        finish = setTimeout(() => {setAction(''); schedule();}, 1350);
      }, 2000 + Math.random() * 4000);
    };
    const reset = () => {clearTimeout(next); clearTimeout(finish); setAction(''); schedule();};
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
      onKeyDown={keyboardMove} onAnimationEnd={() => setAction('')} onClick={() => {
        if (suppressClick.current) {suppressClick.current=false; return;}
        setAction('');
        window.requestAnimationFrame(() => setAction('acting'));
      }}>
      <span dangerouslySetInnerHTML={{__html:companionArtwork}}/>
    </button>
  </motion.div>;
}
