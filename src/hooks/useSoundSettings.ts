import { useEffect, useState } from 'react';
import { soundEngine, type AudioSnapshot } from '../utils/soundEngine.ts';

export function useSoundSettings() {
  const [snapshot, setSnapshot] = useState<AudioSnapshot>(() => soundEngine.getSnapshot());

  useEffect(() => {
    return soundEngine.subscribe(setSnapshot);
  }, []);

  return {
    settings: snapshot.settings,
    unlocked: snapshot.unlocked,
    musicPlaying: snapshot.musicPlaying,
    currentTrack: snapshot.currentTrack,
    lastReaction: snapshot.lastReaction,
    toggleMute: () => soundEngine.toggleMute(),
    setMuted: (muted: boolean) => soundEngine.setMuted(muted),
    setMusicEnabled: (enabled: boolean) => soundEngine.setMusicEnabled(enabled),
    setSfxEnabled: (enabled: boolean) => soundEngine.setSfxEnabled(enabled),
    setMasterVolume: (vol: number) => soundEngine.setMasterVolume(vol),
    setMusicVolume: (vol: number) => soundEngine.setMusicVolume(vol),
    setSfxVolume: (vol: number) => soundEngine.setSfxVolume(vol),
  };
}
