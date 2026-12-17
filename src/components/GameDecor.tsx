import React from 'react';
import { Crown } from 'lucide-react';

/**
 * Torn-paper / zig-zag divider inspired by playful indie game landing pages.
 */
export const TornPaperEdge: React.FC<{ fillColor?: string; className?: string }> = ({
  fillColor = '#FFF8EE',
  className = '',
}) => (
  <div className={`w-full overflow-hidden leading-none select-none ${className}`} aria-hidden="true">
    <svg
      viewBox="0 0 1200 36"
      preserveAspectRatio="none"
      className="w-full h-6 sm:h-8 block"
    >
      <path
        d="M0,36 L0,16 L24,26 L48,10 L76,24 L104,8 L136,25 L168,12 L198,27 L232,9 L264,24 L296,11 L328,26 L360,10 L394,25 L426,9 L458,24 L492,11 L524,26 L556,10 L590,25 L622,8 L654,24 L688,12 L720,27 L752,9 L786,25 L818,11 L850,26 L884,10 L916,25 L948,9 L982,26 L1014,12 L1048,25 L1080,10 L1112,24 L1146,11 L1176,24 L1200,14 L1200,36 Z"
        fill={fillColor}
      />
    </svg>
  </div>
);

/**
 * Chunky wooden/parchment game crest inspired by the reference game title plaque.
 */
export const KitchenPanicCrest: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className={`inline-flex flex-col items-center select-none ${compact ? 'scale-90' : ''}`}>
    <div className="-mb-2.5 z-10 w-9 h-9 rounded-full bg-[#FFE169] border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] flex items-center justify-center text-[#3B2322]">
      <Crown className="w-5 h-5 fill-[#FFB703]" />
    </div>
    <div className="relative px-6 py-3 rounded-[1.75rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_6px_0_#3B2322]">
      <div className="flex flex-col items-center leading-none">
        <span className="font-display text-xs sm:text-sm font-extrabold tracking-widest uppercase text-[#3B2322] mb-0.5">
          3-Player Chaos
        </span>
        <span
          className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#FF4D7D]"
          style={{
            WebkitTextStroke: '1.5px #3B2322',
            textShadow: '0 3px 0 #3B2322',
          }}
        >
          KITCHEN PANIC
        </span>
      </div>
    </div>
  </div>
);

/**
 * Tilted Polaroid frame with translucent pastel masking tape strips.
 */
export const TapedPolaroid: React.FC<{
  children: React.ReactNode;
  caption: string;
  tilt?: 'left' | 'right';
}> = ({ children, caption, tilt = 'left' }) => (
  <div
    className={`relative bg-white p-3 pb-5 rounded-2xl border-[2.5px] border-[#3B2322] shadow-[0_8px_0_rgba(59,35,34,0.18)] transition-transform duration-200 hover:rotate-0 ${
      tilt === 'left' ? '-rotate-2' : 'rotate-2'
    }`}
  >
    {/* Top-left & top-right pastel tape strips */}
    <span
      aria-hidden="true"
      className="absolute -top-3 left-5 w-14 h-5 bg-[#FFF3B0]/90 border border-[#3B2322]/40 -rotate-12 z-10"
    />
    <span
      aria-hidden="true"
      className="absolute -top-3 right-5 w-14 h-5 bg-[#CFF5E7]/90 border border-[#3B2322]/40 rotate-12 z-10"
    />
    <div className="rounded-xl overflow-hidden border-2 border-[#3B2322]/15">{children}</div>
    <p className="font-display font-bold text-sm text-[#3B2322] text-center mt-3">{caption}</p>
  </div>
);
