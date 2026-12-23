'use client';

import {useEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import {companionArtwork} from '@/data/cinematic';

type Position = {left: number; top: number};
type Action = 'acting' | 'tapping' | '';

export function ClockCompanion({hint, onEnable, onDismiss}: {
  hint: boolean;
  onEnable: () => void;
  onDismiss: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{x: number; y: number; left: number; top: number; moved: boolean} | null>(null);
  const suppressClick = useRef(false);
  const [position, setPosition] = useState<Position | null>(null);
  const [action, setAction] = useState<Action>('');

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let next: ReturnType<typeof setTimeout>;
    let finish: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(next);
      if (document.hidden || motion.matches) return;
      next = setTimeout(() => {
        setAction(Math.random() < .55 ? 'tapping' : 'acting');
        finish = setTimeout(() => {setAction(''); schedule();}, 1350);
      }, 2000 + Math.random() * 4000);
    };
    const reset = () => {clearTimeout(next); clearTimeout(finish); setAction(''); schedule();};
    schedule();
    document.addEventListener('visibilitychange', reset);
    motion.addEventListener('change', reset);
    return () => {
      clearTimeout(next); clearTimeout(finish);
      document.removeEventListener('visibilitychange', reset);
      motion.removeEventListener('change', reset);
    };
  }, []);

  const move = (left: number, top: number) => {
    const bounds = root.current?.getBoundingClientRect();
    if (!bounds) return;
    setPosition({
      left: Math.max(0, Math.min(window.innerWidth - bounds.width, left)),
      top: Math.max(0, Math.min(window.innerHeight - bounds.height, top)),
    });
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

  return <div ref={root} className={`clock-companion ${action}`} style={position ? {...position, right:'auto', bottom:'auto'} : undefined}>
    {hint && <div className="cinematic-sound-hint">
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
  </div>;
}
