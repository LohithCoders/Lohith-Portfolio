'use client';

import Link from 'next/link';
import { createPortal } from 'react-dom';
import { Pause, Play, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type PointerEvent } from 'react';
import { navigation } from '@/data/profile';
import { orbitIcons } from '@/components/content/orbit-icons';

const accents: Record<string, string> = {
  about: '#e6c79c',
  skills: '#8dc9c2',
  projects: '#8bbac8',
  experience: '#e49a81',
  achievements: '#e9ca83',
  leadership: '#a7c9b2',
  research: '#b7a3ca',
  contact: '#81bdc2',
};

type OrbitLayout = { width: number; height: number; centerX: number; centerY: number; radiusX: number; radiusY: number };

function calculateOrbitLayout(width: number, height: number): OrbitLayout {
  const compact = width < 600;
  const linkWidth = compact ? Math.min(96, width - 16) : 132;
  const linkHeight = compact ? 94 : 104;
  const centerX = width / 2;
  const centerY = height * (compact ? 0.52 : 0.46);
  const radiusX = Math.max(0, Math.min(width * 0.43, width / 2 - linkWidth / 2 - 10));
  const radiusY = Math.max(0, Math.min(
    height * (compact ? 0.39 : 0.39),
    centerY - linkHeight / 2 - 10,
    height - centerY - linkHeight / 2 - 10,
  ));
  return { width, height, centerX, centerY, radiusX, radiusY };
}

function equalArcAngles(radiusX: number, radiusY: number, count: number) {
  const samples = 1024;
  const cumulative = [0];
  let previousX = radiusX;
  let previousY = 0;
  for (let sample = 1; sample <= samples; sample += 1) {
    const angle = sample * Math.PI * 2 / samples;
    const x = radiusX * Math.cos(angle);
    const y = radiusY * Math.sin(angle);
    cumulative.push(cumulative[sample - 1]! + Math.hypot(x - previousX, y - previousY));
    previousX = x;
    previousY = y;
  }
  const perimeter = cumulative[samples]!;
  return Array.from({ length: count }, (_, index) => {
    const target = perimeter * index / count;
    let low = 0;
    let high = samples;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (cumulative[middle]! < target) low = middle + 1;
      else high = middle;
    }
    return low * Math.PI * 2 / samples;
  });
}

export function OrbitingNavigation() {
  const rootRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const linksRef = useRef<Array<HTMLAnchorElement | null>>([]);
  const pathsRef = useRef<Array<SVGPathElement | null>>([]);
  const dotsRef = useRef<Array<SVGCircleElement | null>>([]);
  const layoutRef = useRef<OrbitLayout>({ width: 0, height: 0, centerX: 0, centerY: 0, radiusX: 0, radiusY: 0 });
  const anglesRef = useRef<number[]>([]);
  const phaseRef = useRef(0);
  const lastTimeRef = useRef(0);
  const pausedRef = useRef(false);
  const interactingRef = useRef(false);
  const pointerOnLinkRef = useRef(false);
  const focusOnLinkRef = useRef(false);
  const visibleRef = useRef(true);
  const reducedRef = useRef(false);
  const startRef = useRef<() => void>(() => {});
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = () => {
      reducedRef.current = media.matches;
      setReducedMotion(media.matches);
      if (!media.matches) startRef.current();
    };
    onMotionChange();
    media.addEventListener('change', onMotionChange);

    const measure = () => {
      const rect = root.getBoundingClientRect();
      layoutRef.current = calculateOrbitLayout(rect.width, rect.height);
      svgRef.current?.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
      anglesRef.current = equalArcAngles(layoutRef.current.radiusX, layoutRef.current.radiusY, navigation.length);
    };
    measure();

    let frame = 0;
    let running = false;
    const tick = (now: number) => {
      if (!running) return;
      const { width, height, centerX, centerY, radiusX, radiusY } = layoutRef.current;
      if (width === 0 || height === 0) {
        running = false;
        return;
      }
      const delta = lastTimeRef.current ? Math.min((now - lastTimeRef.current) / 1000, 0.05) : 0;
      lastTimeRef.current = now;
      if (!pausedRef.current && !interactingRef.current && !reducedRef.current) {
        phaseRef.current += delta * (Math.PI * 2 / 58);
      }

      const faceX = centerX;
      const faceY = height * 0.32;
      const faceRadiusX = width * 0.27;
      const faceRadiusY = height * 0.18;

      navigation.forEach((item, index) => {
        const angle = (anglesRef.current[index] ?? Math.PI * 2 * index / navigation.length) + phaseRef.current;
        const x = radiusX * Math.cos(angle);
        const y = radiusY * Math.sin(angle);
        const depth = Math.sin(angle);
        const link = linksRef.current[index];
        if (link) {
          link.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${0.93 + (depth + 1) * 0.045})`;
          link.style.zIndex = String(Math.round(10 + depth * 8));
        }

        const path = pathsRef.current[index];
        const dot = dotsRef.current[index];
        const endX = faceX + x;
        const endY = centerY + y;
        const dx = endX - faceX;
        const dy = endY - faceY;
        const startScale = 1 / Math.sqrt((dx * dx) / (faceRadiusX * faceRadiusX) + (dy * dy) / (faceRadiusY * faceRadiusY));
        const startX = faceX + dx * startScale;
        const startY = faceY + dy * startScale;
        const distance = Math.max(1, Math.hypot(dx, dy));
        const bend = (index % 2 === 0 ? 1 : -1) * Math.min(26, distance * 0.1);
        const controlX = (startX + endX) / 2 - (dy / distance) * bend;
        const controlY = (startY + endY) / 2 + (dx / distance) * bend;
        if (path) {
          path.setAttribute('d', `M ${startX} ${startY} Q ${controlX} ${controlY} ${endX} ${endY}`);
        }
        if (dot) {
          dot.setAttribute('cx', String(endX));
          dot.setAttribute('cy', String(endY));
        }
      });
      if (reducedRef.current) {
        running = false;
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || !visibleRef.current || document.visibilityState === 'hidden' || layoutRef.current.width === 0 || layoutRef.current.height === 0) return;
      running = true;
      lastTimeRef.current = 0;
      frame = window.requestAnimationFrame(tick);
    };
    startRef.current = start;
    const stop = () => {
      running = false;
      window.cancelAnimationFrame(frame);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry?.isIntersecting === true;
      if (visibleRef.current) start();
      else stop();
    });
    observer.observe(root);
    const resizeObserver = new ResizeObserver(() => {
      measure();
      start();
    });
    resizeObserver.observe(root);
    const onVisibility = () => document.visibilityState === 'hidden' ? stop() : start();
    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      stop();
      observer.disconnect();
      resizeObserver.disconnect();
      media.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibility);
      startRef.current = () => {};
    };
  }, []);

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  const pauseForInteraction = (id: string) => {
    interactingRef.current = true;
    setActiveId(id);
  };
  const resumeAfterInteraction = (event: PointerEvent<HTMLAnchorElement> | FocusEvent<HTMLAnchorElement>) => {
    const next = event.relatedTarget;
    event.currentTarget.style.removeProperty('--tilt-x');
    event.currentTarget.style.removeProperty('--tilt-y');
    event.currentTarget.style.removeProperty('--pointer-x');
    event.currentTarget.style.removeProperty('--pointer-y');
    if (event.type === 'pointerleave') pointerOnLinkRef.current = false;
    else focusOnLinkRef.current = next instanceof Element && Boolean(next.closest('.orbiting-link'));
    const remainsOnLink = pointerOnLinkRef.current || focusOnLinkRef.current;
    interactingRef.current = remainsOnLink;
    if (!remainsOnLink) setActiveId(null);
  };
  const trackPointer = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    event.currentTarget.style.setProperty('--pointer-x', `${Math.round(x * 100)}%`);
    event.currentTarget.style.setProperty('--pointer-y', `${Math.round(y * 100)}%`);
    event.currentTarget.style.setProperty('--tilt-x', `${((0.5 - y) * 7).toFixed(1)}deg`);
    event.currentTarget.style.setProperty('--tilt-y', `${((x - 0.5) * 9).toFixed(1)}deg`);
  };
  const toggleMotion = () => {
    const next = !pausedRef.current;
    pausedRef.current = next;
    setPaused(next);
  };

  return <>
    <nav ref={rootRef} className="orbiting-navigation" aria-label="Explore portfolio sections">
    <svg ref={svgRef} className="orbiting-connectors" aria-hidden="true" preserveAspectRatio="none">
      {navigation.map((item, index) => <g key={item.id}>
        <path
          ref={element => { pathsRef.current[index] = element; }}
          className="orbiting-connector"
          style={{ stroke: accents[item.id] }}
          d="M 50 32 Q 50 41 50 50"
        />
        <circle
          ref={element => { dotsRef.current[index] = element; }}
          className="orbiting-connector-dot"
          style={{ fill: accents[item.id] }}
          cx="50" cy="50" r="2.2"
        />
      </g>)}
    </svg>

    {navigation.map((item, index) => {
      const Icon: LucideIcon = orbitIcons[item.id];
      return <Link
        key={item.id}
        ref={element => { linksRef.current[index] = element; }}
        className={`orbiting-link${activeId === item.id ? ' is-active' : ''}`}
        href={item.href}
        style={{ '--orbit-accent': accents[item.id] } as CSSProperties}
        onPointerEnter={() => { pointerOnLinkRef.current = true; pauseForInteraction(item.id); }}
        onPointerMove={trackPointer}
        onPointerLeave={resumeAfterInteraction}
        onPointerDown={() => pauseForInteraction(item.id)}
        onFocus={() => { focusOnLinkRef.current = true; pauseForInteraction(item.id); }}
        onBlur={resumeAfterInteraction}
        aria-label={`Explore ${item.label}`}
      >
        <span className="orbiting-link-inner">
          <span className="orbiting-gem"><Icon aria-hidden="true" size={25} strokeWidth={1.8}/></span>
          <span className="orbiting-label">{item.label}</span>
        </span>
      </Link>;
    })}

    {!reducedMotion && <button
      className="orbit-motion-toggle"
      type="button"
      aria-pressed={paused}
      aria-label={paused ? 'Resume orbiting navigation' : 'Pause orbiting navigation'}
      onClick={toggleMotion}
    >
      {paused ? <Play aria-hidden="true" size={14}/> : <Pause aria-hidden="true" size={14}/>}
      <span>{paused ? 'Resume' : 'Pause'} motion</span>
    </button>}
    {reducedMotion && <p className="orbit-motion-note">Motion paused by your device setting</p>}
    </nav>
    <MobileNavigationDock />
  </>;
}

const subscribeToClientMount = () => () => {};
const getClientMountSnapshot = () => true;
const getServerMountSnapshot = () => false;

function MobileNavigationDock() {
  const mounted = useSyncExternalStore(subscribeToClientMount, getClientMountSnapshot, getServerMountSnapshot);
  if (!mounted) return null;

  return createPortal(<nav className="mobile-journey-nav" aria-label="Quick portfolio navigation">
    <div className="mobile-journey-links">
      {navigation.map(item => {
        const Icon: LucideIcon = orbitIcons[item.id];
        return <Link href={item.href} key={item.id} className="mobile-journey-link" aria-label={item.label} title={item.label}>
          <Icon aria-hidden="true" size={19} strokeWidth={1.8}/>
        </Link>;
      })}
    </div>
  </nav>, document.body);
}
