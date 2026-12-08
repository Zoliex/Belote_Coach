import React from 'react';
import {
  Card,
  Suit,
  RANK_SHORT_FR,
  SUIT_NAMES,
  cardFullName,
  getCardPoints,
  getCardRankPosition,
} from '../engine/belote';
import { SuitIcon } from './SuitIcon';

interface PlayingCardProps {
  card: Card;
  trumpSuit?: Suit | null;
  showHelperBadges?: boolean;
  showBadgesOnHoverOnly?: boolean;
  playable?: boolean;
  disabled?: boolean;
  dimOnHoverOnly?: boolean;
  shake?: boolean;
  recommended?: boolean;
  selected?: boolean;
  size?: 'sm' | 'md' | 'lg';
  faceDown?: boolean;
  onClick?: () => void;
  reasonTooltip?: string;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  trumpSuit = null,
  showHelperBadges = false,
  showBadgesOnHoverOnly = false,
  playable = false,
  disabled = false,
  dimOnHoverOnly = false,
  shake = false,
  recommended = false,
  selected = false,
  size = 'md',
  faceDown = false,
  onClick,
  reasonTooltip,
}) => {
  const sizeClasses = {
    sm: 'w-13 h-19 rounded-lg p-1.5',
    md: 'w-[78px] h-[114px] rounded-xl p-2',
    lg: 'w-24 h-35 rounded-xl p-2.5',
  }[size];

  if (faceDown) {
    return (
      <div
        className={`${sizeClasses} relative select-none bg-[#1B3328] border border-[#D9A441]/50 playing-card-shadow flex items-center justify-center overflow-hidden`}
        aria-label="Carte face cachée"
      >
        <div
          className="w-full h-full rounded-md border border-[#D9A441]/35 flex items-center justify-center"
          style={{
            backgroundImage:
              'radial-gradient(rgba(217, 164, 65, 0.24) 1px, transparent 1px)',
            backgroundSize: '8px 8px',
          }}
        >
          <div className="w-5 h-5 rotate-45 border border-[#D9A441]/55 bg-[#12261D]" />
        </div>
      </div>
    );
  }

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const isTrump = trumpSuit !== null && card.suit === trumpSuit;
  const points = getCardPoints(card, trumpSuit);
  const rankPos = getCardRankPosition(card, trumpSuit);
  const shortLabel = RANK_SHORT_FR[card.rank];

  const interactiveClasses = dimOnHoverOnly
    ? 'cursor-pointer hover:opacity-40 hover:saturate-0 hover:cursor-not-allowed transition-all duration-150'
    : playable && !disabled
    ? 'cursor-pointer playing-card-playable'
    : disabled
    ? 'opacity-45 saturate-0 cursor-not-allowed'
    : '';

  const shakeClass = shake ? 'animate-card-shake' : '';

  const surfaceBg = isTrump ? 'bg-[#FFFDF6]' : 'bg-[#FFFFFF]';

  const borderClasses = recommended
    ? `${surfaceBg} ring-2 ring-[#D9A441] border-[#B07D2B]`
    : selected
    ? `${surfaceBg} ring-2 ring-[#D9A441] border-[#D9A441]`
    : isTrump
    ? `${surfaceBg} border-[#C9963B]`
    : `${surfaceBg} border-[#DDD3C0]`;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      title={reasonTooltip || cardFullName(card)}
      aria-label={`${cardFullName(card)}${isTrump ? ' (Atout)' : ''}${
        showHelperBadges ? `, ${points} points` : ''
      }`}
      className={`group ${sizeClasses} ${borderClasses} ${interactiveClasses} ${shakeClass} relative border text-left select-none playing-card-shadow flex flex-col justify-between transition-all`}
    >
      {/* Unified top pill so Conseil and Atout never overlap */}
      {recommended && isTrump ? (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded-full bg-[#163F2C] text-[#F9D978] border border-[#D9A441] text-[8.5px] font-bold tracking-wide shadow-sm">
          Conseil · Atout
        </span>
      ) : recommended ? (
        <span className="absolute -top-2.5 left-1.5 px-1.5 py-0.5 rounded-full bg-[#163F2C] text-[#F9D978] border border-[#D9A441] text-[9px] font-bold tracking-wide shadow-sm">
          Conseil
        </span>
      ) : isTrump ? (
        <span
          className={`absolute right-1.5 rounded-full bg-[#B07D2B] text-[#FFFDF8] font-bold tracking-wide uppercase shadow-sm ${
            size === 'sm'
              ? '-top-1.5 px-1 py-0 text-[8px]'
              : '-top-2 px-1.5 py-0.5 text-[9px]'
          }`}
        >
          Atout
        </span>
      ) : null}

      {/* Top-left corner index */}
      <div className="flex flex-col items-start leading-none">
        <span
          className={`font-bold tabular-nums ${
            size === 'sm' ? 'text-xs' : size === 'md' ? 'text-base' : 'text-lg'
          } ${isRed ? 'text-[#B4232A]' : 'text-[#1A1F24]'}`}
        >
          {shortLabel}
        </span>
        <SuitIcon suit={card.suit} size={size === 'sm' ? 11 : 14} />
      </div>

      {/* Center emblem */}
      <div className="flex flex-col items-center justify-center my-auto leading-none">
        <SuitIcon
          suit={card.suit}
          size={size === 'sm' ? 18 : size === 'md' ? 22 : 30}
        />
        {['J', 'Q', 'K'].includes(card.rank) && size !== 'sm' && (
          <span
            className={`mt-0.5 text-[8px] font-semibold uppercase tracking-wider leading-none ${
              isRed ? 'text-[#B4232A]/80' : 'text-[#1A1F24]/75'
            }`}
          >
            {card.rank === 'J' ? 'Valet' : card.rank === 'Q' ? 'Dame' : 'Roi'}
          </span>
        )}
      </div>

      {/* Hover-only compact points pill for small trick cards */}
      {showBadgesOnHoverOnly && size === 'sm' && (
        <span className="hidden group-hover:inline-block absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.2 rounded-full bg-[#163F2C] text-[#F9D978] border border-[#D9A441] text-[8.5px] font-bold tabular-nums shadow-sm z-10">
          n°{rankPos} · {points} pt{points > 1 ? 's' : ''}
        </span>
      )}

      {/* Pedagogical helper badge OR bottom-right index */}
      {showHelperBadges && size !== 'sm' ? (
        <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#EAE2D0] text-[10px] font-semibold tabular-nums">
          <span
            className={
              rankPos <= 2
                ? 'text-[#163F2C] font-bold'
                : 'text-[#6B5E4F]'
            }
            title={`Force n°${rankPos} sur 8 en ${SUIT_NAMES[card.suit]}`}
          >
            n°{rankPos}
          </span>
          <span
            className={`px-1 py-0.2 rounded ${
              points >= 10
                ? 'bg-[#F5E6C4] text-[#7A5110] font-bold'
                : points > 0
                ? 'bg-[#EFE9DC] text-[#4E4439]'
                : 'text-[#8C8070]'
            }`}
          >
            {points} pt{points > 1 ? 's' : ''}
          </span>
        </div>
      ) : showBadgesOnHoverOnly && size !== 'sm' ? (
        <>
          <div className="hidden group-hover:flex items-center justify-between gap-1 pt-1 border-t border-[#EAE2D0] text-[10px] font-semibold tabular-nums">
            <span
              className={
                rankPos <= 2
                  ? 'text-[#163F2C] font-bold'
                  : 'text-[#6B5E4F]'
              }
              title={`Force n°${rankPos} sur 8 en ${SUIT_NAMES[card.suit]}`}
            >
              n°{rankPos}
            </span>
            <span
              className={`px-1 py-0.2 rounded ${
                points >= 10
                  ? 'bg-[#F5E6C4] text-[#7A5110] font-bold'
                  : points > 0
                  ? 'bg-[#EFE9DC] text-[#4E4439]'
                  : 'text-[#8C8070]'
              }`}
            >
              {points} pt{points > 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex group-hover:hidden flex-col items-start leading-none rotate-180 self-end">
            <span
              className={`font-bold tabular-nums leading-none text-xs ${
                isRed ? 'text-[#B4232A]' : 'text-[#1A1F24]'
              }`}
            >
              {shortLabel}
            </span>
            <SuitIcon suit={card.suit} size={11} />
          </div>
        </>
      ) : (
        <div className="flex flex-col items-start leading-none rotate-180 self-end">
          <span
            className={`font-bold tabular-nums leading-none ${
              size === 'sm' ? 'text-xs' : 'text-xs'
            } ${isRed ? 'text-[#B4232A]' : 'text-[#1A1F24]'}`}
          >
            {shortLabel}
          </span>
          <SuitIcon suit={card.suit} size={size === 'sm' ? 9 : 11} />
        </div>
      )}
    </button>
  );
};
