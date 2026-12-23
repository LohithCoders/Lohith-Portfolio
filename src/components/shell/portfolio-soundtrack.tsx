'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {usePathname} from 'next/navigation';
import {musicForPath, portfolioMusic, type MusicKey} from '@/data/portfolio-music';
import {assetPath} from '@/lib/asset-path';
import './portfolio-soundtrack.css';

export function PortfolioSoundtrack() {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(false);
  const [introActive, setIntroActive] = useState(true);
  const [visible, setVisible] = useState(true);
  const current = useRef<{key: MusicKey; player: HTMLAudioElement} | null>(null);
  const players = useRef(new Set<HTMLAudioElement>());
  const fade = useRef(0);
  const key = musicForPath(pathname);
  const inIntro = pathname === '/' && introActive;

  const stop = useCallback(() => {
    cancelAnimationFrame(fade.current);
    players.current.forEach(player => {player.pause(); player.removeAttribute('src'); player.load();});
    players.current.clear();
    current.current = null;
  }, []);

  const playTrack = useCallback((track: MusicKey) => {
    if (current.current?.key === track && !current.current.player.paused) return;
    cancelAnimationFrame(fade.current);
    const outgoing = current.current?.player;
    players.current.forEach(player => {
      if (player !== outgoing) {player.pause(); player.removeAttribute('src'); player.load(); players.current.delete(player);}
    });
    const player = new Audio(assetPath(portfolioMusic[track].src));
    player.loop = true;
    player.volume = 0;
    players.current.add(player);
    current.current = {key: track, player};
    void player.play().catch(() => {
      if (current.current?.player === player) {stop(); setEnabled(false);}
    });
    const previousVolume = outgoing?.volume ?? 0;
    const started = performance.now();
    const tick = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - started) / 1200));
      player.volume = .16 * progress;
      if (outgoing) outgoing.volume = previousVolume * (1 - progress);
      if (progress < 1) fade.current = requestAnimationFrame(tick);
      else if (outgoing) {outgoing.pause(); outgoing.removeAttribute('src'); outgoing.load(); players.current.delete(outgoing);}
    };
    fade.current = requestAnimationFrame(tick);
  }, [stop]);

  useEffect(() => {
    const onCinematic = (event: Event) => {
      const detail = (event as CustomEvent<{active: boolean; sound: boolean}>).detail;
      setIntroActive(detail.active);
      if (!detail.active && detail.sound) setEnabled(true);
    };
    const onVisibility = () => setVisible(!document.hidden);
    window.addEventListener('cinematic-state', onCinematic);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('cinematic-state', onCinematic);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    if (pathname !== '/') return;
    const frame = requestAnimationFrame(() => {
      const host = document.querySelector('.cinematic-host');
      setIntroActive(Boolean(host && host.getBoundingClientRect().bottom > 0));
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  useEffect(() => {
    if (enabled && !inIntro && visible) playTrack(key);
    else stop();
  }, [enabled, inIntro, key, visible, playTrack, stop]);

  useEffect(() => () => stop(), [stop]);

  if (inIntro) return null;
  return <button type="button" className="portfolio-soundtrack" aria-label={enabled ? 'Mute portfolio music' : 'Enable portfolio music'} aria-pressed={enabled}
    title={enabled ? `Mute music · ${portfolioMusic[key].title}` : 'Enable portfolio music'}
    onClick={() => {
      if (enabled) {setEnabled(false); stop();}
      else {setEnabled(true); if (visible) playTrack(key);}
    }}>
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9v6h4l5 4V5L7 9H3Z"/>
      {enabled ? <path d="M15 8a6 6 0 0 1 0 8 M18 5a10 10 0 0 1 0 14"/> : <path d="m16 9 5 6 m0-6-5 6"/>}
    </svg>
  </button>;
}
