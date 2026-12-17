import React, { useEffect, useState } from 'react';
import {
  CHEF_EMOTE_MAP,
  CHEF_MAP,
  DEFAULT_EQUIPPED_COSMETICS,
  LOBBY_CHAT_PRESET_MAP,
} from '../../shared/catalog.ts';
import type {
  ActiveLobbyBubble,
  ActivePlayerEmote,
  ChefEmoteId,
  ChefId,
  ChefMood,
  EquippedCosmetics,
} from '../../shared/types.ts';
import {
  ChefHatOverlay,
  ChefInsideLayersOverlay,
} from './ChefCosmeticsOverlay.tsx';

export type ChefLobbyAnimState = 'idle' | 'ready' | 'joined' | 'group_pose';

interface ChefAvatarProps {
  chefId: ChefId;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  bounce?: boolean;
  mood?: ChefMood;
  celebration?: 'winner' | 'clap' | 'consolation' | null;
  cosmetics?: EquippedCosmetics | null;
  emote?: ActivePlayerEmote | null;
  lobbyBubble?: ActiveLobbyBubble | null;
  lobbyState?: ChefLobbyAnimState | null;
  reactKey?: number | string;
}

const SIZE_CLASSES: Record<NonNullable<ChefAvatarProps['size']>, string> = {
  sm: 'w-11 h-11 rounded-2xl',
  md: 'w-16 h-16 rounded-2xl',
  lg: 'w-24 h-24 rounded-3xl',
  xl: 'w-32 h-32 rounded-3xl',
  '2xl': 'w-40 h-40 rounded-[2rem]',
};

const MOOD_ANIMATION: Record<ChefMood, string> = {
  idle: '',
  cooking: 'animate-chef-cook',
  happy: 'animate-chef-happy',
  oops: 'animate-chef-oops',
  panic: 'animate-wiggle-panic',
};

const CELEBRATION_ANIMATION: Record<'winner' | 'clap' | 'consolation', string> = {
  winner: 'animate-winner-dance',
  clap: 'animate-chef-clap',
  consolation: 'animate-chef-sad',
};

const EMOTE_ANIMATION: Record<ChefEmoteId, string> = {
  wave: 'animate-chef-happy',
  laugh: 'animate-chef-happy',
  dance: 'animate-winner-dance',
  cry: 'animate-chef-sad',
  shocked: 'animate-wiggle-panic',
  facepalm: 'animate-chef-oops',
  heart: 'animate-chef-clap',
  kitchen_buddy: 'animate-chef-happy',
  boo_ghost: 'animate-wiggle-panic',
  snow_sparkles: 'animate-chef-clap',
  love_letter: 'animate-chef-clap',
  beach_vibes: 'animate-winner-dance',
  party_popper: 'animate-winner-dance',
};

const LOBBY_ANIMATION: Record<ChefLobbyAnimState, string> = {
  idle: 'animate-chef-idle',
  ready: 'animate-chef-ready',
  joined: 'animate-join-celebrate',
  group_pose: 'animate-group-pose',
};

export const ChefAvatar: React.FC<ChefAvatarProps> = ({
  chefId,
  size = 'md',
  className = '',
  bounce = false,
  mood = 'idle',
  celebration = null,
  cosmetics = null,
  emote = null,
  lobbyBubble = null,
  lobbyState = null,
  reactKey,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isReacting, setIsReacting] = useState(false);

  const chef = CHEF_MAP[chefId] ?? CHEF_MAP.mochi;
  const resolvedCosmetics = cosmetics ?? DEFAULT_EQUIPPED_COSMETICS;

  useEffect(() => {
    setImgFailed(false);
  }, [chefId]);

  useEffect(() => {
    if (reactKey === undefined) return;
    setIsReacting(true);
    const t = setTimeout(() => setIsReacting(false), 520);
    return () => clearTimeout(t);
  }, [reactKey]);

  useEffect(() => {
    if (!emote) return;
    setNowMs(Date.now());
    const remaining = emote.expiresAt - Date.now();
    if (remaining <= 0) return;
    const t = setTimeout(() => setNowMs(Date.now()), remaining + 30);
    return () => clearTimeout(t);
  }, [emote]);

  useEffect(() => {
    if (!lobbyBubble) return;
    setNowMs(Date.now());
    const remaining = lobbyBubble.expiresAt - Date.now();
    if (remaining <= 0) return;
    const t = setTimeout(() => setNowMs(Date.now()), remaining + 30);
    return () => clearTimeout(t);
  }, [lobbyBubble]);

  const activeEmote =
    emote && nowMs <= emote.expiresAt ? CHEF_EMOTE_MAP[emote.emoteId] ?? null : null;
  const activeChatBubble =
    lobbyBubble && nowMs <= lobbyBubble.expiresAt ? lobbyBubble : null;

  const preferChatBubble =
    Boolean(activeChatBubble) &&
    (!activeEmote ||
      (activeChatBubble!.triggeredAt >= (emote?.triggeredAt ?? 0)));

  const animClass = activeEmote && emote
    ? EMOTE_ANIMATION[emote.emoteId]
    : isReacting
      ? 'animate-wardrobe-react'
      : celebration
        ? CELEBRATION_ANIMATION[celebration]
        : lobbyState
          ? LOBBY_ANIMATION[lobbyState]
          : mood !== 'idle'
            ? MOOD_ANIMATION[mood]
            : bounce
              ? 'animate-float-slow'
              : '';

  const showBubble = (Boolean(activeEmote) || Boolean(activeChatBubble)) && size !== 'sm';
  const showCompactEmoteBadge = Boolean(activeEmote) && !preferChatBubble && size === 'sm';

  const chatPreset = activeChatBubble
    ? LOBBY_CHAT_PRESET_MAP[activeChatBubble.presetId] ?? null
    : null;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 overflow-visible ${SIZE_CLASSES[size]} ${animClass} ${className}`}
    >
      {/* Hat layer floating cleanly above the top border */}
      {resolvedCosmetics.hat && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[25%] left-1/2 -translate-x-1/2 w-[94%] flex justify-center z-20"
        >
          <ChefHatOverlay hatId={resolvedCosmetics.hat} />
        </div>
      )}

      {/* Portrait inner frame */}
      <div
        className={`relative w-full h-full overflow-hidden border-2 shadow-sm flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
        style={{
          backgroundColor: chef.themeBg,
          borderColor: chef.themeBorder,
        }}
      >
        {!imgFailed ? (
          <img
            src={chef.avatarPath}
            alt={chef.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center p-1">
            <span
              className="font-display font-bold text-sm leading-tight"
              style={{ color: chef.accentHex }}
            >
              {chef.name.replace('Chef ', '')}
            </span>
          </div>
        )}

        <ChefInsideLayersOverlay cosmetics={resolvedCosmetics} />
      </div>

      {/* Live Speech Bubble (newest between Emote and Lobby Chat wins so they never overlap) */}
      {showBubble && preferChatBubble && activeChatBubble && (
        <div
          key={`chat-${activeChatBubble.triggeredAt}`}
          role="status"
          className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 z-30 px-2.5 py-1 rounded-xl border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] font-display font-extrabold text-[11px] whitespace-nowrap animate-emote-pop max-w-[190px] truncate"
          style={{
            backgroundColor: chatPreset?.bgHex ?? '#FFF3B0',
            color: '#3B2322',
          }}
        >
          {activeChatBubble.emoji} {activeChatBubble.text}
        </div>
      )}

      {showBubble && !preferChatBubble && activeEmote && (
        <div
          key={`emote-${emote?.triggeredAt}`}
          role="status"
          className="pointer-events-none absolute -top-6 -right-3 z-30 px-2.5 py-1 rounded-xl border-2 border-[#3B2322] shadow-[0_2px_0_#3B2322] font-display font-extrabold text-[11px] whitespace-nowrap animate-emote-pop"
          style={{
            backgroundColor: activeEmote.bgHex,
            color: '#3B2322',
          }}
        >
          {activeEmote.bubbleText}
        </div>
      )}

      {showCompactEmoteBadge && activeEmote && (
        <div
          key={`compact-${emote?.triggeredAt}`}
          role="status"
          className="pointer-events-none absolute -top-3.5 -right-2 z-30 px-1.5 py-0.5 rounded-lg border-[1.5px] border-[#3B2322] shadow-sm text-[10px] font-extrabold whitespace-nowrap animate-emote-pop"
          style={{
            backgroundColor: activeEmote.bgHex,
            color: '#3B2322',
          }}
        >
          {activeEmote.bubbleText.split(' ')[0]}
        </div>
      )}
    </div>
  );
};
