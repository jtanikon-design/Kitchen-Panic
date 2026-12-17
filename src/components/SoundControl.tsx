import React, { useEffect, useRef, useState } from 'react';
import { Music, SlidersHorizontal, Volume2, VolumeX, Zap } from 'lucide-react';
import { useSoundSettings } from '../hooks/useSoundSettings.ts';

interface SoundControlProps {
  compact?: boolean;
}

const TRACK_LABELS: Record<string, string> = {
  landing: 'Cafe Bossa',
  lobby: 'Party Prep',
  cooking: 'Bistro Rush',
  chaos: 'Kitchen Chaos',
  final_countdown: 'Final Dash',
  celebration: 'Victory Fanfare',
};

export const SoundControl: React.FC<SoundControlProps> = ({ compact = false }) => {
  const {
    settings,
    musicPlaying,
    currentTrack,
    toggleMute,
    setMusicEnabled,
    setSfxEnabled,
    setMasterVolume,
    setMusicVolume,
    setSfxVolume,
  } = useSoundSettings();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleMute}
        aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
        title={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
        className={`rounded-xl border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] flex items-center justify-center gap-1.5 font-extrabold text-xs cursor-pointer transition-colors min-h-[40px] ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
        } ${
          settings.muted
            ? 'bg-[#FFE3E6] text-[#9F1239]'
            : 'bg-white hover:bg-[#FFF3B0] text-[#3B2322]'
        }`}
      >
        {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#159A73]" />}
        {!compact && (
          <span className="hidden sm:inline">
            {settings.muted ? 'Muted' : musicPlaying && currentTrack ? TRACK_LABELS[currentTrack] ?? 'Audio' : 'Sound'}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Open volume mixer"
        title="Volume Mixer"
        className="w-10 h-10 rounded-xl bg-white hover:bg-[#EAE0FF] border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] flex items-center justify-center text-[#3B2322] cursor-pointer"
      >
        <SlidersHorizontal className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Audio Volume Controls"
          className="absolute right-0 top-12 z-50 w-72 rounded-2xl bg-[#FFF8EE] border-[2.5px] border-[#3B2322] shadow-[0_8px_0_rgba(59,35,34,0.22)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-display font-extrabold text-sm text-[#3B2322]">
              Kitchen Audio Mixer
            </span>
            <span className="text-[11px] font-bold text-[#765855]">
              {settings.muted ? 'Muted' : currentTrack ? TRACK_LABELS[currentTrack] : 'Idle'}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#3B2322]">
              <span>Master Volume</span>
              <span className="font-mono-tabular">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.masterVolume * 100)}
              onChange={(e) => setMasterVolume(Number(e.target.value) / 100)}
              aria-label="Master Volume"
              className="w-full accent-[#FF4D7D] cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#3B2322]">
              <button
                type="button"
                onClick={() => setMusicEnabled(!settings.musicEnabled)}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <Music className="w-3.5 h-3.5 text-[#7C4DFF]" />
                <span>Music {settings.musicEnabled ? 'On' : 'Off'}</span>
              </button>
              <span className="font-mono-tabular">{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!settings.musicEnabled}
              value={Math.round(settings.musicVolume * 100)}
              onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
              aria-label="Music Volume"
              className="w-full accent-[#7C4DFF] cursor-pointer disabled:opacity-40"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#3B2322]">
              <button
                type="button"
                onClick={() => setSfxEnabled(!settings.sfxEnabled)}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 text-[#159A73]" />
                <span>SFX {settings.sfxEnabled ? 'On' : 'Off'}</span>
              </button>
              <span className="font-mono-tabular">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!settings.sfxEnabled}
              value={Math.round(settings.sfxVolume * 100)}
              onChange={(e) => setSfxVolume(Number(e.target.value) / 100)}
              aria-label="Sound Effects Volume"
              className="w-full accent-[#159A73] cursor-pointer disabled:opacity-40"
            />
          </div>
        </div>
      )}
    </div>
  );
};
