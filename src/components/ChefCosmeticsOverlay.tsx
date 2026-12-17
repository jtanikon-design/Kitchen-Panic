import React from 'react';
import type { EquippedCosmetics } from '../../shared/types.ts';

interface OverlayProps {
  cosmetics: EquippedCosmetics;
}

export const ChefHatOverlay: React.FC<{ hatId: string | null }> = ({ hatId }) => {
  if (!hatId) return null;

  switch (hatId) {
    case 'chef_hat':
      return (
        <svg viewBox="0 0 120 56" className="w-[82%] h-auto drop-shadow-sm">
          <path
            d="M24 44 C12 40 12 22 26 20 C28 8 46 4 60 8 C74 4 92 8 94 20 C108 22 108 40 96 44 Z"
            fill="#FFFDF9"
            stroke="#3B2322"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <rect
            x="24"
            y="38"
            width="72"
            height="14"
            rx="5"
            fill="#FFF3E0"
            stroke="#3B2322"
            strokeWidth="4.5"
          />
          <path d="M44 16 V36 M60 14 V36 M76 16 V36" stroke="#D6C4B8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'strawberry_hat':
      return (
        <svg viewBox="0 0 120 58" className="w-[84%] h-auto drop-shadow-sm">
          <path
            d="M22 46 C22 22 40 14 60 14 C80 14 98 22 98 46 Q60 54 22 46 Z"
            fill="#FF4D7D"
            stroke="#3B2322"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          {/* Berry seeds */}
          <circle cx="42" cy="30" r="2.2" fill="#FFF3B0" />
          <circle cx="58" cy="26" r="2.2" fill="#FFF3B0" />
          <circle cx="75" cy="31" r="2.2" fill="#FFF3B0" />
          <circle cx="50" cy="39" r="2.2" fill="#FFF3B0" />
          <circle cx="68" cy="40" r="2.2" fill="#FFF3B0" />
          {/* Leafy crown */}
          <path
            d="M60 16 L44 6 L55 15 L60 3 L65 15 L76 6 Z"
            fill="#22C55E"
            stroke="#3B2322"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'bunny_ears':
      return (
        <svg viewBox="0 0 120 64" className="w-[84%] h-auto drop-shadow-sm">
          <g transform="rotate(-12 38 44)">
            <ellipse cx="38" cy="30" rx="12" ry="25" fill="#FFF9F5" stroke="#3B2322" strokeWidth="4.5" />
            <ellipse cx="38" cy="31" rx="6.5" ry="17" fill="#FF9BB6" />
          </g>
          <g transform="rotate(12 82 44)">
            <ellipse cx="82" cy="30" rx="12" ry="25" fill="#FFF9F5" stroke="#3B2322" strokeWidth="4.5" />
            <ellipse cx="82" cy="31" rx="6.5" ry="17" fill="#FF9BB6" />
          </g>
          <path d="M26 54 Q60 44 94 54" stroke="#FF4D7D" strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M26 54 Q60 44 94 54" stroke="#3B2322" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'flower_crown':
      return (
        <svg viewBox="0 0 120 50" className="w-[88%] h-auto drop-shadow-sm">
          <path d="M18 38 Q60 26 102 38" stroke="#15803D" strokeWidth="7" strokeLinecap="round" fill="none" />
          {[
            { cx: 28, cy: 33, petal: '#FF9BB6', center: '#FACC15' },
            { cx: 49, cy: 27, petal: '#FFF3B0', center: '#FB923C' },
            { cx: 71, cy: 27, petal: '#C4B5FD', center: '#FACC15' },
            { cx: 92, cy: 33, petal: '#FCA5A5', center: '#FEF08A' },
          ].map((f, idx) => (
            <g key={idx}>
              <circle cx={f.cx - 6} cy={f.cy} r="5" fill={f.petal} stroke="#3B2322" strokeWidth="2.4" />
              <circle cx={f.cx + 6} cy={f.cy} r="5" fill={f.petal} stroke="#3B2322" strokeWidth="2.4" />
              <circle cx={f.cx} cy={f.cy - 6} r="5" fill={f.petal} stroke="#3B2322" strokeWidth="2.4" />
              <circle cx={f.cx} cy={f.cy + 6} r="5" fill={f.petal} stroke="#3B2322" strokeWidth="2.4" />
              <circle cx={f.cx} cy={f.cy} r="4" fill={f.center} stroke="#3B2322" strokeWidth="2" />
            </g>
          ))}
        </svg>
      );

    case 'bear_hood':
      return (
        <svg viewBox="0 0 120 58" className="w-[88%] h-auto drop-shadow-sm">
          <circle cx="28" cy="24" r="15" fill="#C68B59" stroke="#3B2322" strokeWidth="4.5" />
          <circle cx="28" cy="24" r="8" fill="#FDE8CC" />
          <circle cx="92" cy="24" r="15" fill="#C68B59" stroke="#3B2322" strokeWidth="4.5" />
          <circle cx="92" cy="24" r="8" fill="#FDE8CC" />
          <path
            d="M20 50 C22 28 40 20 60 20 C80 20 98 28 100 50 Z"
            fill="#C68B59"
            stroke="#3B2322"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="33" r="4.5" fill="#FACC15" stroke="#3B2322" strokeWidth="2.5" />
        </svg>
      );

    case 'star_toque':
      return (
        <svg viewBox="0 0 120 58" className="w-[84%] h-auto drop-shadow-sm">
          <path
            d="M24 46 C12 40 14 22 28 20 C32 7 50 4 60 8 C70 4 88 7 92 20 C106 22 108 40 96 46 Z"
            fill="#FFFDF5"
            stroke="#3B2322"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <rect x="24" y="40" width="72" height="13" rx="5" fill="#FACC15" stroke="#3B2322" strokeWidth="4" />
          <polygon
            points="60,12 63.5,21 73,21 65.5,26.5 68,35.5 60,30 52,35.5 54.5,26.5 47,21 56.5,21"
            fill="#FACC15"
            stroke="#3B2322"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'pumpkin_hat':
      return (
        <svg viewBox="0 0 120 58" className="w-[84%] h-auto drop-shadow-sm">
          <path
            d="M20 48 C22 24 40 16 60 16 C80 16 98 24 100 48 Z"
            fill="#FB923C"
            stroke="#3B2322"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <path d="M44 19 Q40 34 42 48 M76 19 Q80 34 78 48 M60 16 V48" stroke="#C2410C" strokeWidth="2.8" fill="none" />
          <path d="M56 16 Q58 6 66 5 L68 13 Q62 14 62 18 Z" fill="#15803D" stroke="#3B2322" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      );

    case 'sun_visor':
      return (
        <svg viewBox="0 0 120 50" className="w-[88%] h-auto drop-shadow-sm">
          <path d="M22 32 Q60 18 98 32" stroke="#FF4D7D" strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M22 32 Q60 18 98 32" stroke="#3B2322" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path
            d="M16 32 Q60 44 104 32 Q92 48 60 48 Q28 48 16 32 Z"
            fill="#FEF08A"
            stroke="#3B2322"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'party_cone_hat':
      return (
        <svg viewBox="0 0 120 64" className="w-[78%] h-auto drop-shadow-sm">
          <polygon points="60,8 28,54 92,54" fill="#A78BFA" stroke="#3B2322" strokeWidth="4.5" strokeLinejoin="round" />
          <line x1="44" y1="32" x2="76" y2="32" stroke="#FEF08A" strokeWidth="5" strokeLinecap="round" />
          <line x1="36" y1="44" x2="84" y2="44" stroke="#FF7AA2" strokeWidth="5" strokeLinecap="round" />
          <circle cx="60" cy="8" r="7" fill="#FF4D7D" stroke="#3B2322" strokeWidth="3" />
        </svg>
      );

    default:
      return null;
  }
};

export const ChefInsideLayersOverlay: React.FC<OverlayProps> = ({ cosmetics }) => {
  return (
    <svg
      viewBox="0 0 100 100"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
    >
      {/* 1. TINY BACKPACK STRAPS (behind/over shoulders) */}
      {cosmetics.accessory === 'tiny_backpack' && (
        <g>
          <rect x="6" y="72" width="14" height="24" rx="5" fill="#A78BFA" stroke="#3B2322" strokeWidth="2.5" />
          <rect x="80" y="72" width="14" height="24" rx="5" fill="#A78BFA" stroke="#3B2322" strokeWidth="2.5" />
          <path d="M22 76 L26 100 M78 76 L74 100" stroke="#7C3AED" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M22 76 L26 100 M78 76 L74 100" stroke="#3B2322" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {/* 2. OUTFITS (bottom chest framing) */}
      {cosmetics.outfit === 'classic_uniform' && (
        <g>
          <path
            d="M10 100 L16 80 Q50 75 84 80 L90 100 Z"
            fill="#FFFFFF"
            stroke="#3B2322"
            strokeWidth="2.8"
          />
          <path d="M36 80 L50 93 L64 80" fill="#FFE5D4" stroke="#3B2322" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="43" cy="92" r="2" fill="#F59E0B" stroke="#3B2322" strokeWidth="1" />
          <circle cx="57" cy="92" r="2" fill="#F59E0B" stroke="#3B2322" strokeWidth="1" />
        </g>
      )}

      {cosmetics.outfit === 'pastel_hoodie' && (
        <g>
          <path
            d="M8 100 L15 79 Q50 73 85 79 L92 100 Z"
            fill="#A7F3D0"
            stroke="#3B2322"
            strokeWidth="2.8"
          />
          <path d="M25 79 Q50 91 75 79" fill="none" stroke="#7C4DFF" strokeWidth="4" strokeLinecap="round" />
          <line x1="43" y1="84" x2="42" y2="97" stroke="#3B2322" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="57" y1="84" x2="58" y2="97" stroke="#3B2322" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="42" cy="97" r="2.2" fill="#FF9BB6" stroke="#3B2322" strokeWidth="1.2" />
          <circle cx="58" cy="97" r="2.2" fill="#FF9BB6" stroke="#3B2322" strokeWidth="1.2" />
        </g>
      )}

      {cosmetics.outfit === 'strawberry_outfit' && (
        <g>
          <path
            d="M8 100 L15 79 Q50 74 85 79 L92 100 Z"
            fill="#FF7AA2"
            stroke="#3B2322"
            strokeWidth="2.8"
          />
          {/* Scalloped cream collar */}
          <path
            d="M25 79 Q37 91 50 82 Q63 91 75 79 Z"
            fill="#FFF8EE"
            stroke="#3B2322"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="92" r="2.2" fill="#FFF3B0" />
          <circle cx="72" cy="92" r="2.2" fill="#FFF3B0" />
        </g>
      )}

      {cosmetics.outfit === 'dinosaur_suit' && (
        <g>
          <path
            d="M8 100 L15 78 Q50 73 85 78 L92 100 Z"
            fill="#4ADE80"
            stroke="#3B2322"
            strokeWidth="2.8"
          />
          <ellipse cx="50" cy="96" rx="18" ry="11" fill="#FEF08A" stroke="#3B2322" strokeWidth="2.2" />
          {/* Cute dino spikes */}
          <polygon points="10,84 18,78 18,88" fill="#16A34A" stroke="#3B2322" strokeWidth="2" />
          <polygon points="90,84 82,78 82,88" fill="#16A34A" stroke="#3B2322" strokeWidth="2" />
        </g>
      )}

      {/* 3. APRONS (draped over lower center) */}
      {cosmetics.apron === 'pizza_apron' && (
        <g>
          <rect x="27" y="79" width="46" height="22" rx="4" fill="#FFF3B0" stroke="#3B2322" strokeWidth="2.4" />
          <polygon points="50,82 41,97 59,97" fill="#FACC15" stroke="#3B2322" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="40" y="95" width="20" height="3.5" rx="1.5" fill="#D97706" stroke="#3B2322" strokeWidth="1.3" />
          <circle cx="50" cy="89" r="1.8" fill="#E11D48" />
          <circle cx="47" cy="93" r="1.6" fill="#E11D48" />
        </g>
      )}

      {cosmetics.apron === 'heart_apron' && (
        <g>
          <rect x="27" y="79" width="46" height="22" rx="4" fill="#FFD6E0" stroke="#3B2322" strokeWidth="2.4" />
          <path
            d="M50 96 C43 91 39 86 43 83 C46 81 49 83 50 85 C51 83 54 81 57 83 C61 86 57 91 50 96 Z"
            fill="#FF4D7D"
            stroke="#3B2322"
            strokeWidth="1.7"
          />
        </g>
      )}

      {cosmetics.apron === 'cat_apron' && (
        <g>
          <rect x="27" y="79" width="46" height="22" rx="4" fill="#EAE0FF" stroke="#3B2322" strokeWidth="2.4" />
          <polygon points="41,85 43,79 47,84" fill="#FFFDF9" stroke="#3B2322" strokeWidth="1.6" />
          <polygon points="59,85 57,79 53,84" fill="#FFFDF9" stroke="#3B2322" strokeWidth="1.6" />
          <ellipse cx="50" cy="91" rx="9" ry="7" fill="#FFFDF9" stroke="#3B2322" strokeWidth="1.8" />
          <circle cx="47" cy="90" r="1.2" fill="#3B2322" />
          <circle cx="53" cy="90" r="1.2" fill="#3B2322" />
          <polygon points="49,92 51,92 50,93.5" fill="#FF4D7D" />
        </g>
      )}

      {cosmetics.apron === 'rainbow_apron' && (
        <g>
          <rect x="27" y="79" width="46" height="22" rx="4" fill="#FFFFFF" stroke="#3B2322" strokeWidth="2.4" />
          <rect x="29" y="81" width="42" height="4" fill="#FF9BB6" />
          <rect x="29" y="85" width="42" height="4" fill="#FDE047" />
          <rect x="29" y="89" width="42" height="4" fill="#86EFAC" />
          <rect x="29" y="93" width="42" height="4" fill="#93C5FD" />
          <polygon points="50,82 52,87 57,87 53,90 54,95 50,92 46,95 47,90 43,87 48,87" fill="#FFF" stroke="#3B2322" strokeWidth="1.4" />
        </g>
      )}

      {cosmetics.apron === 'beginner_apron' && (
        <g>
          <rect x="27" y="79" width="46" height="22" rx="4" fill="#CFF5E7" stroke="#3B2322" strokeWidth="2.4" />
          <circle cx="50" cy="89" r="6" fill="#FFF3B0" stroke="#3B2322" strokeWidth="1.8" />
          <path d="M47 89 L49 91 L53 87" fill="none" stroke="#159A73" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {/* 4. COLLAR & FACE ACCESSORIES */}
      {cosmetics.accessory === 'bows' && (
        <g transform="translate(50 79)">
          <polygon points="0,0 -13,-6 -13,6" fill="#FF4D7D" stroke="#3B2322" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="0,0 13,-6 13,6" fill="#FF4D7D" stroke="#3B2322" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="4" fill="#FFF3B0" stroke="#3B2322" strokeWidth="2" />
        </g>
      )}

      {cosmetics.accessory === 'scarves' && (
        <g>
          <path
            d="M25 76 Q50 85 75 76 Q74 84 50 89 Q26 84 25 76 Z"
            fill="#FB923C"
            stroke="#3B2322"
            strokeWidth="2.2"
          />
          <path d="M55 83 L66 96 L56 97 L49 85 Z" fill="#FB923C" stroke="#3B2322" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="36" y1="81" x2="39" y2="85" stroke="#FFF3B0" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="63" y1="81" x2="60" y2="85" stroke="#FFF3B0" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {cosmetics.accessory === 'glasses' && (
        <g>
          <circle cx="37" cy="46" r="10.5" fill="rgba(224,242,254,0.28)" stroke="#3B2322" strokeWidth="2.6" />
          <circle cx="63" cy="46" r="10.5" fill="rgba(224,242,254,0.28)" stroke="#3B2322" strokeWidth="2.6" />
          <line x1="47.5" y1="45" x2="52.5" y2="45" stroke="#3B2322" strokeWidth="2.6" />
          <line x1="20" y1="43" x2="26.5" y2="45" stroke="#3B2322" strokeWidth="2.4" />
          <line x1="73.5" y1="45" x2="80" y2="43" stroke="#3B2322" strokeWidth="2.4" />
          <path d="M32 42 L36 39" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M58 42 L62 39" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {cosmetics.accessory === 'festive_scarf' && (
        <g>
          <path
            d="M24 76 Q50 86 76 76 Q74 84 50 90 Q26 84 24 76 Z"
            fill="#38BDF8"
            stroke="#3B2322"
            strokeWidth="2.2"
          />
          <path d="M56 83 L67 96 L56 98 L49 85 Z" fill="#38BDF8" stroke="#3B2322" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="38" cy="82" r="2" fill="#FFFFFF" />
          <circle cx="58" cy="88" r="2" fill="#FFFFFF" />
          <circle cx="63" cy="82" r="2" fill="#FFFFFF" />
        </g>
      )}

      {cosmetics.accessory === 'heart_shades' && (
        <g>
          <path
            d="M36 55 C28 50 24 44 28 39 C31 36 35 38 36 41 C37 38 41 36 44 39 C48 44 44 50 36 55 Z"
            fill="rgba(255,77,125,0.45)"
            stroke="#3B2322"
            strokeWidth="2.4"
          />
          <path
            d="M64 55 C56 50 52 44 56 39 C59 36 63 38 64 41 C65 38 69 36 72 39 C76 44 72 50 64 55 Z"
            fill="rgba(255,77,125,0.45)"
            stroke="#3B2322"
            strokeWidth="2.4"
          />
          <line x1="46" y1="43" x2="54" y2="43" stroke="#3B2322" strokeWidth="2.4" />
        </g>
      )}

      {/* 5. EXPRESSIVE FACE STICKERS */}
      {cosmetics.face === 'happy' && (
        <g>
          <ellipse cx="26" cy="56" rx="5.5" ry="3" fill="#FF7AA2" opacity="0.55" />
          <ellipse cx="74" cy="56" rx="5.5" ry="3" fill="#FF7AA2" opacity="0.55" />
          <path d="M84 23 L86 27 L90 29 L86 31 L84 35 L82 31 L78 29 L82 27 Z" fill="#FACC15" stroke="#3B2322" strokeWidth="1.2" />
        </g>
      )}

      {cosmetics.face === 'sleepy' && (
        <g>
          <path d="M29 47 Q36 51 43 47" fill="none" stroke="#3B2322" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M57 47 Q64 51 71 47" fill="none" stroke="#3B2322" strokeWidth="2.6" strokeLinecap="round" />
          <text x="74" y="25" fontSize="11" fontWeight="900" fill="#6366F1" stroke="#FFF" strokeWidth="0.6">
            Zzz
          </text>
        </g>
      )}

      {cosmetics.face === 'excited' && (
        <g>
          <polygon points="35,38 37,43 42,43 38,46 39,51 35,48 31,51 32,46 28,43 33,43" fill="#FACC15" stroke="#3B2322" strokeWidth="1.4" />
          <polygon points="65,38 67,43 72,43 68,46 69,51 65,48 61,51 62,46 58,43 63,43" fill="#FACC15" stroke="#3B2322" strokeWidth="1.4" />
          <ellipse cx="26" cy="56" rx="5.5" ry="3" fill="#FF4D7D" opacity="0.65" />
          <ellipse cx="74" cy="56" rx="5.5" ry="3" fill="#FF4D7D" opacity="0.65" />
        </g>
      )}

      {cosmetics.face === 'shocked' && (
        <g>
          <path
            d="M80 22 C84 28 85 33 80 35 C75 33 76 28 80 22 Z"
            fill="#38BDF8"
            stroke="#3B2322"
            strokeWidth="1.8"
          />
          <ellipse cx="50" cy="64" rx="5" ry="6.5" fill="#FF4D7D" stroke="#3B2322" strokeWidth="2" />
        </g>
      )}

      {cosmetics.face === 'silly' && (
        <g>
          <path d="M58 45 L68 42 M58 45 L68 49" stroke="#3B2322" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M47 64 Q51 73 56 64 Z" fill="#FF4D7D" stroke="#3B2322" strokeWidth="1.8" />
          <path d="M16 25 L19 30 L24 31 L19 33 L16 38 L14 33 L9 31 L14 30 Z" fill="#FF4D7D" stroke="#3B2322" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
};
