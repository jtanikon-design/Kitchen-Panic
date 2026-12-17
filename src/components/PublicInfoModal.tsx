import React, { useState } from 'react';
import { BookOpen, HelpCircle, ShieldCheck, Users, Utensils, X } from 'lucide-react';
import { CHEF_CHARACTERS, KITCHEN_DISASTERS, RECIPES, SPECIAL_GAME_MODES } from '../../shared/catalog.ts';

export type PublicInfoSection =
  | 'how-to-play'
  | 'features'
  | 'recipes'
  | 'chefs'
  | 'faq'
  | 'privacy'
  | 'terms'
  | 'support';

interface PublicInfoModalProps {
  open: boolean;
  initialSection?: PublicInfoSection;
  onClose: () => void;
}

const SECTIONS: Array<{ id: PublicInfoSection; label: string }> = [
  { id: 'how-to-play', label: 'How to Play' },
  { id: 'features', label: 'Features' },
  { id: 'recipes', label: 'Recipes' },
  { id: 'chefs', label: 'Chefs' },
  { id: 'faq', label: 'FAQ' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Service' },
  { id: 'support', label: 'Support' },
];

export const PublicInfoModal: React.FC<PublicInfoModalProps> = ({
  open,
  initialSection = 'how-to-play',
  onClose,
}) => {
  const [section, setSection] = useState<PublicInfoSection>(initialSection);

  React.useEffect(() => {
    if (open) setSection(initialSection);
  }, [open, initialSection]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kitchen Panic Information & Guides"
      className="fixed inset-0 z-50 bg-[#3B2322]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl rounded-[2rem] bg-[#FFF8EE] border-[3px] border-[#3B2322] shadow-[0_10px_0_rgba(59,35,34,0.25)] overflow-hidden my-auto max-h-[94vh] flex flex-col">
        <div className="bg-[#FFD6E0] border-b-[2.5px] border-[#3B2322] px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#FF4D7D]" />
            <h2 className="font-display text-xl font-extrabold text-[#3B2322]">
              Kitchen Panic Guide &amp; Information
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Information"
            className="w-11 h-11 rounded-xl bg-white hover:bg-[#FFE3E6] game-btn flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-white border-b border-[#3B2322]/15 flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 cursor-pointer min-h-[38px] ${
                section === s.id
                  ? 'bg-[#3B2322] text-white border-[#3B2322]'
                  : 'bg-[#FFF8EE] text-[#3B2322] border-[#E5CFC2]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-sm text-[#3B2322]">
          {section === 'how-to-play' && (
            <div className="space-y-3">
              <h3 className="font-display text-lg font-extrabold">How 3-Player Kitchen Panic Works</h3>
              <ol className="list-decimal pl-5 space-y-2 font-semibold text-[#5D3F3D]">
                <li>Create a Kitchen Room or join with a 6-character code. Up to 3 players cook simultaneously, while optional Spectators watch live.</li>
                <li>When all 3 chefs mark Ready, each round reveals a dish ticket with 4 required ingredients, 1 bonus garnish, and 1 decoy trap.</li>
                <li>Pick ingredients from the Pantry Shelf, run hands-on cooking stations (Chop, Mix, Fry, Plate), and react to synchronized Kitchen Disasters!</li>
                <li>Serve fast before the timer ends! After all rounds, the 3-2-1 Podium reveals placements, funny chef awards, Coins, XP, and Challenge progress.</li>
              </ol>
            </div>
          )}

          {section === 'features' && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white game-card p-4 space-y-1">
                <h4 className="font-display font-extrabold flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#FF4D7D]" /> Party Lobby &amp; Spectator Broadcast
                </h4>
                <p className="text-xs font-semibold text-[#5D3F3D]">
                  Instant room codes, invite links, preset lobby chat, emotes, spectator mode with hidden unsubmitted bowls, and live match highlights.
                </p>
              </div>
              <div className="rounded-2xl bg-white game-card p-4 space-y-1">
                <h4 className="font-display font-extrabold flex items-center gap-1.5">
                  <Utensils className="w-4 h-4 text-[#159A73]" /> {SPECIAL_GAME_MODES.length} Modes &amp; Custom Creator
                </h4>
                <p className="text-xs font-semibold text-[#5D3F3D]">
                  Play Classic Ranked or switch to Rush Hour, Teamwork Kitchen, Maximum Chaos, Mystery Recipe, Relaxed, or shareable Custom Rules.
                </p>
              </div>
            </div>
          )}

          {section === 'recipes' && (
            <div className="space-y-3">
              <h3 className="font-display text-lg font-extrabold">
                Recipe Gallery ({RECIPES.length} Core Dishes) &amp; {KITCHEN_DISASTERS.length} Disasters
              </h3>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {RECIPES.map((r) => (
                  <div key={r.id} className="rounded-xl bg-white border-2 border-[#E5CFC2] p-3">
                    <p className="font-display font-extrabold text-sm">{r.name}</p>
                    <p className="text-xs text-[#765855]">{r.tagline}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'chefs' && (
            <div className="grid sm:grid-cols-2 gap-3">
              {CHEF_CHARACTERS.map((c) => (
                <div key={c.id} className="rounded-2xl bg-white game-card p-4 flex items-center gap-3">
                  <img
                    src={c.avatarPath}
                    alt={`${c.name} — ${c.role}`}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-[#3B2322]"
                  />
                  <div>
                    <h4 className="font-display font-extrabold text-base">{c.name}</h4>
                    <p className="text-xs font-extrabold text-[#FF4D7D]">{c.role}</p>
                    <p className="text-xs text-[#5D3F3D] mt-0.5">&ldquo;{c.motto}&rdquo;</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'faq' && (
            <div className="space-y-3">
              <h3 className="font-display text-lg font-extrabold flex items-center gap-1.5">
                <HelpCircle className="w-5 h-5 text-[#7C4DFF]" /> Frequently Asked Questions
              </h3>
              <div className="space-y-2.5 text-xs font-semibold text-[#5D3F3D]">
                <p><strong>Do cosmetics or levels boost gameplay speed or score?</strong><br />No. Every hat, outfit, apron, accessory, emote, and Chef Level is 100% cosmetic.</p>
                <p><strong>Why don&apos;t custom rooms count on Ranked Leaderboards?</strong><br />Custom Rulesets and Solo Practice are marked Unranked so Classic Ranked competitions stay fair.</p>
                <p><strong>Can players in one room use different languages?</strong><br />Yes! Language selection translates every UI element, recipe, and ingredient locally per player while the server synchronizes game IDs seamlessly.</p>
              </div>
            </div>
          )}

          {section === 'privacy' && (
            <div className="space-y-3 text-xs font-semibold text-[#5D3F3D]">
              <h3 className="font-display text-lg font-extrabold text-[#3B2322] flex items-center gap-1.5">
                <ShieldCheck className="w-5 h-5 text-[#159A73]" /> Privacy Policy
              </h3>
              <p>
                Kitchen Panic stores your chosen chef display name, cosmetic unlocks, match statistics, friend connections, accessibility preferences, and notification choices so your profile persists across sessions. Secret session tokens and recovery hashes are never exposed in data exports.
              </p>
              <p>
                You can download a complete JSON copy of your profile data or permanently delete your account at any time inside <strong>Profile &amp; Ranks → Safety, Accessibility &amp; Data</strong>.
              </p>
              <div className="rounded-xl bg-[#FFF3B0] border border-[#3B2322] p-3 text-[#3B2322]">
                <strong>[Owner Input Required]:</strong> Before public commercial launch, insert your legal entity name, governing jurisdiction, and data-protection contact email here.
              </div>
            </div>
          )}

          {section === 'terms' && (
            <div className="space-y-3 text-xs font-semibold text-[#5D3F3D]">
              <h3 className="font-display text-lg font-extrabold text-[#3B2322]">
                Terms of Service &amp; Fair Play
              </h3>
              <p>
                Play kindly, choose respectful display names and custom rule titles, and avoid automated spam or client tampering. Moderators may warn, temporarily restrict, or suspend accounts violating fair play.
              </p>
              <div className="rounded-xl bg-[#FFF3B0] border border-[#3B2322] p-3 text-[#3B2322]">
                <strong>[Owner Input Required]:</strong> Review and publish your final Terms of Service, age-appropriateness notice, and governing law details before general launch.
              </div>
            </div>
          )}

          {section === 'support' && (
            <div className="space-y-3 text-xs font-semibold text-[#5D3F3D]">
              <h3 className="font-display text-lg font-extrabold text-[#3B2322]">
                Contact &amp; Troubleshooting Support
              </h3>
              <p>
                Need help transferring your chef account to a new phone? Generate a one-time <strong>KP-XXXX-XXXX Recovery Passkey</strong> in Settings on your original device and redeem it on your new browser.
              </p>
              <div className="rounded-xl bg-[#FFF3B0] border border-[#3B2322] p-3 text-[#3B2322]">
                <strong>[Owner Input Required]:</strong> Add your live support email address, community Discord link, or issue tracker URL before launch.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
