export const portfolioMusic = {
  technology: {
    id: 'music-stage', slug: 'stage', title: 'Demo Stage Music',
    src: '/portfolio-music/technology.mp3',
    source: 'https://cdn.pixabay.com/download/audio/2024/10/23/audio_5621af6dd3.mp3',
  },
  focus: {
    id: 'music-focus', slug: 'focus', title: 'Lofi Study — FASSounds',
    src: '/portfolio-music/focus.mp3',
    source: 'https://pixabay.com/music/beats-lofi-study-calm-peaceful-chill-hop-112191/',
  },
  cinematic: {
    id: 'music-cinematic', slug: 'cinematic', title: 'Inspiring Cinematic Ambient — Lexin Music',
    src: '/portfolio-music/adventure.mp3',
    source: 'https://cdn.pixabay.com/download/audio/2022/08/02/audio_884fe92c21.mp3',
  },
  calm: {
    id: 'music-lullaby', slug: 'lullaby', title: 'Breton Lullaby — Lorenzo Buczek',
    src: '/portfolio-music/cinematic.mp3',
    source: 'https://cdn.pixabay.com/download/audio/2024/02/27/audio_f76c4a5d60.mp3',
  },
} as const;

export type MusicKey = keyof typeof portfolioMusic;

export function musicForPath(path: string): MusicKey {
  const section = path.split('/')[1];
  if (section === 'skills' || section === 'research') return 'focus';
  if (section === 'projects' || section === 'experience' || section === 'leadership') return 'technology';
  if (section === 'about' || section === 'contact') return 'calm';
  return 'cinematic';
}
