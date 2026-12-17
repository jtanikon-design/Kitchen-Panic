import React, { useEffect, useState } from 'react';
import { CHEF_EMOTES, EMOTE_COOLDOWN_MS } from '../../shared/catalog.ts';
import type { ChefEmoteId } from '../../shared/types.ts';

interface ChefEmoteBarProps {
  cooldownUntil: number;
  onSendEmote: (emoteId: ChefEmoteId) => void;
  compact?: boolean;
}

export const ChefEmoteBar: React.FC<ChefEmoteBarProps> = ({
  cooldownUntil,
  onSendEmote,
  compact = false,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (cooldownUntil <= Date.now()) return;
    setNowMs(Date.now());
    const id = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (now >= cooldownUntil) {
        clearInterval(id);
      }
    }, 100);
    return () => clearInterval(id);
  }, [cooldownUntil]);

  const remainingMs = Math.max(0, cooldownUntil - nowMs);
  const onCooldown = remainingMs > 0;
  const cooldownSec = (remainingMs / 1000).toFixed(1);
  const pct = onCooldown
    ? Math.min(100, Math.round((remainingMs / EMOTE_COOLDOWN_MS) * 100))
    : 0;

  return (
    <div
      className={`rounded-2xl bg-white border-2 border-[#3B2322] shadow-[0_3px_0_rgba(59,35,34,0.14)] flex flex-wrap items-center justify-between gap-2 ${
        compact ? 'px-3 py-2' : 'px-4 py-2.5'
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="font-display font-extrabold text-xs text-[#3B2322] whitespace-nowrap">
          Chef Emotes
        </span>
        {onCooldown && (
          <span className="text-[11px] font-mono-tabular font-bold text-[#D97706] whitespace-nowrap">
            Ready in {cooldownSec}s
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {CHEF_EMOTES.map((emote) => {
          const emoji = emote.bubbleText.split(' ')[0];
          return (
            <button
              key={emote.id}
              type="button"
              disabled={onCooldown}
              onClick={() => onSendEmote(emote.id)}
              title={emote.label}
              aria-label={`Send ${emote.label} emote`}
              className="relative px-2.5 py-1.5 rounded-xl border-2 border-[#3B2322]/80 hover:border-[#3B2322] text-xs font-extrabold text-[#3B2322] flex items-center gap-1 transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              style={{ backgroundColor: emote.bgHex }}
            >
              <span aria-hidden="true">{emoji}</span>
              <span className="hidden sm:inline">{emote.label}</span>
            </button>
          );
        })}
      </div>

      {onCooldown && (
        <div className="w-full h-1 rounded-full bg-[#FFF3B0] overflow-hidden">
          <div
            className="h-full bg-[#FF4D7D] transition-all duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
};
