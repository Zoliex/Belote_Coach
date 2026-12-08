export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';
export type Seat = 'south' | 'west' | 'north' | 'east';
export type Team = 'us' | 'them';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export interface TrickPlay {
  seat: Seat;
  card: Card;
  beloteCall?: 'Belote !' | 'Rebelote !';
}

export interface CompletedTrick {
  number: number;
  plays: TrickPlay[];
  winner: Seat;
  points: number;
}

export interface BidAction {
  seat: Seat;
  round: 1 | 2;
  type: 'pass' | 'take';
  suit?: Suit;
}

export interface RoundSummary {
  roundNumber: number;
  taker: Seat;
  takerTeam: Team;
  trumpSuit: Suit;
  rawUs: number;
  rawThem: number;
  dixDeDer: Team;
  beloteTeam: Team | null;
  capotTeam: Team | null;
  status: 'contract_made' | 'dedans' | 'litige';
  awardedUs: number;
  awardedThem: number;
  explanation: string;
}

export const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
export const RANKS: Rank[] = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SEATS: Seat[] = ['south', 'west', 'north', 'east'];

export const SUIT_NAMES: Record<Suit, string> = {
  spades: 'Pique',
  hearts: 'Cœur',
  diamonds: 'Carreau',
  clubs: 'Trèfle',
};

export const RANK_NAMES: Record<Rank, string> = {
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  J: 'Valet',
  Q: 'Dame',
  K: 'Roi',
  A: 'As',
};

export const RANK_SHORT_FR: Record<Rank, string> = {
  '7': '7',
  '8': '8',
  '9': '9',
  '10': '10',
  J: 'V',
  Q: 'D',
  K: 'R',
  A: 'A',
};

export const SEAT_INFO: Record<Seat, { name: string; role: string; team: Team }> = {
  south: { name: 'Vous', role: 'Sud', team: 'us' },
  north: { name: 'Camille', role: 'Partenaire (Nord)', team: 'us' },
  west: { name: 'Lucas', role: 'Adversaire (Ouest)', team: 'them' },
  east: { name: 'Chloé', role: 'Adversaire (Est)', team: 'them' },
};

// Order from weakest (index 0) to strongest (index 7)
export const TRUMP_ORDER: Rank[] = ['7', '8', 'Q', 'K', '10', 'A', '9', 'J'];
export const NON_TRUMP_ORDER: Rank[] = ['7', '8', '9', 'J', 'Q', 'K', '10', 'A'];

export const TRUMP_POINTS: Record<Rank, number> = {
  J: 20,
  '9': 14,
  A: 11,
  '10': 10,
  K: 4,
  Q: 3,
  '8': 0,
  '7': 0,
};

export const NON_TRUMP_POINTS: Record<Rank, number> = {
  A: 11,
  '10': 10,
  K: 4,
  Q: 3,
  J: 2,
  '9': 0,
  '8': 0,
  '7': 0,
};

export function getTeam(seat: Seat): Team {
  return seat === 'south' || seat === 'north' ? 'us' : 'them';
}

export function getPartner(seat: Seat): Seat {
  switch (seat) {
    case 'south':
      return 'north';
    case 'north':
      return 'south';
    case 'west':
      return 'east';
    case 'east':
      return 'west';
  }
}

export function nextSeat(seat: Seat): Seat {
  const idx = SEATS.indexOf(seat);
  return SEATS[(idx + 1) % 4];
}

export function cardFullName(card: Card): string {
  return `${RANK_NAMES[card.rank]} de ${SUIT_NAMES[card.suit]}`;
}

export function getCardPoints(card: Card, trumpSuit: Suit | null): number {
  if (trumpSuit && card.suit === trumpSuit) {
    return TRUMP_POINTS[card.rank];
  }
  return NON_TRUMP_POINTS[card.rank];
}

export function getCardStrength(card: Card, trumpSuit: Suit | null): number {
  if (trumpSuit && card.suit === trumpSuit) {
    return TRUMP_ORDER.indexOf(card.rank);
  }
  return NON_TRUMP_ORDER.indexOf(card.rank);
}

/** 1 = strongest in suit (#1 Valet at trump, #1 As at non-trump), 8 = weakest */
export function getCardRankPosition(card: Card, trumpSuit: Suit | null): number {
  return 8 - getCardStrength(card, trumpSuit);
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}-${suit}`, suit, rank });
    }
  }
  return deck;
}

export function shuffleDeck<T>(deck: readonly T[]): T[] {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function sortHand(hand: Card[], trumpSuit: Suit | null): Card[] {
  const suitOrder: Suit[] = trumpSuit
    ? [trumpSuit, ...(['hearts', 'spades', 'diamonds', 'clubs'] as Suit[]).filter((s) => s !== trumpSuit)]
    : ['spades', 'hearts', 'clubs', 'diamonds'];

  return [...hand].sort((a, b) => {
    if (a.suit !== b.suit) {
      return suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit);
    }
    return getCardStrength(b, trumpSuit) - getCardStrength(a, trumpSuit);
  });
}

/** Determines who currently holds the trick */
export function getTrickWinner(trick: TrickPlay[], trumpSuit: Suit): TrickPlay {
  const ledSuit = trick[0].card.suit;
  let best = trick[0];

  for (let i = 1; i < trick.length; i++) {
    const candidate = trick[i];
    const bestIsTrump = best.card.suit === trumpSuit;
    const candIsTrump = candidate.card.suit === trumpSuit;

    if (candIsTrump && !bestIsTrump) {
      best = candidate;
    } else if (candIsTrump && bestIsTrump) {
      if (getCardStrength(candidate.card, trumpSuit) > getCardStrength(best.card, trumpSuit)) {
        best = candidate;
      }
    } else if (!candIsTrump && !bestIsTrump && candidate.card.suit === ledSuit) {
      if (getCardStrength(candidate.card, trumpSuit) > getCardStrength(best.card, trumpSuit)) {
        best = candidate;
      }
    }
  }
  return best;
}

export interface CardLegality {
  playable: boolean;
  ruleTag: 'Entame' | 'Fournir' | 'Monter' | 'Couper' | 'Surcouper' | 'Sous-couper' | 'Partenaire maître' | 'Défausse' | 'Interdit';
  reason: string;
}

/**
 * Evaluates every card in `hand` against official French Belote rules,
 * returning exact playability and a clear French pedagogical explanation.
 */
export function evaluateHandLegality(
  hand: Card[],
  trick: TrickPlay[],
  trumpSuit: Suit,
  seat: Seat
): Record<string, CardLegality> {
  const result: Record<string, CardLegality> = {};

  if (trick.length === 0) {
    for (const c of hand) {
      result[c.id] = {
        playable: true,
        ruleTag: 'Entame',
        reason: 'Vous entamez le pli : vous pouvez lancer la carte de votre choix.',
      };
    }
    return result;
  }

  const ledSuit = trick[0].card.suit;
  const currentMasterPlay = getTrickWinner(trick, trumpSuit);
  const partnerIsMaster = getTeam(currentMasterPlay.seat) === getTeam(seat);

  const cardsInLedSuit = hand.filter((c) => c.suit === ledSuit);
  const trumpsInHand = hand.filter((c) => c.suit === trumpSuit);
  const trumpsInTrick = trick.filter((p) => p.card.suit === trumpSuit);

  const highestTrumpInTrick =
    trumpsInTrick.length > 0
      ? trumpsInTrick.reduce((best, cur) =>
          getCardStrength(cur.card, trumpSuit) > getCardStrength(best.card, trumpSuit) ? cur : best
        ).card
      : null;

  // CASE 1: Atout was led
  if (ledSuit === trumpSuit) {
    if (trumpsInHand.length === 0) {
      for (const c of hand) {
        result[c.id] = {
          playable: true,
          ruleTag: 'Défausse',
          reason: "Vous n'avez plus d'atout : vous pouvez vous défausser de n'importe quelle carte.",
        };
      }
      return result;
    }

    const higherTrumps = highestTrumpInTrick
      ? trumpsInHand.filter((c) => getCardStrength(c, trumpSuit) > getCardStrength(highestTrumpInTrick, trumpSuit))
      : trumpsInHand;

    for (const c of hand) {
      if (c.suit !== trumpSuit) {
        result[c.id] = {
          playable: false,
          ruleTag: 'Interdit',
          reason: `Interdit : l'atout (${SUIT_NAMES[trumpSuit]}) est demandé et vous en avez en main.`,
        };
      } else if (higherTrumps.length > 0 && highestTrumpInTrick) {
        const isHigher = getCardStrength(c, trumpSuit) > getCardStrength(highestTrumpInTrick, trumpSuit);
        if (isHigher) {
          result[c.id] = {
            playable: true,
            ruleTag: 'Monter',
            reason: `Autorisé : à l'atout, il est obligatoire de monter au-dessus du ${cardFullName(highestTrumpInTrick)}.`,
          };
        } else {
          result[c.id] = {
            playable: false,
            ruleTag: 'Interdit',
            reason: `Interdit : à l'atout, vous devez monter au-dessus du ${cardFullName(highestTrumpInTrick)} car vous avez plus fort.`,
          };
        }
      } else {
        result[c.id] = {
          playable: true,
          ruleTag: 'Fournir',
          reason: `Autorisé : vous fournissez de l'atout (vous n'avez pas plus fort que le ${highestTrumpInTrick ? cardFullName(highestTrumpInTrick) : 'pli'}).`,
        };
      }
    }
    return result;
  }

  // CASE 2: Non-trump suit was led, and player has that suit
  if (cardsInLedSuit.length > 0) {
    for (const c of hand) {
      if (c.suit === ledSuit) {
        result[c.id] = {
          playable: true,
          ruleTag: 'Fournir',
          reason: `Autorisé : vous fournissez du ${SUIT_NAMES[ledSuit]}. Hors atout, vous n'êtes pas obligé de monter.`,
        };
      } else {
        result[c.id] = {
          playable: false,
          ruleTag: 'Interdit',
          reason: `Interdit : vous devez fournir la couleur demandée (${SUIT_NAMES[ledSuit]}) tant que vous en avez.`,
        };
      }
    }
    return result;
  }

  // CASE 3: Non-trump suit was led, and player is VOID in ledSuit
  if (partnerIsMaster) {
    // Partner holds the trick! No obligation to cut; if player chooses to play trump when a trump is already on table, must overtrump if able
    const higherTrumps =
      highestTrumpInTrick && trumpsInHand.length > 0
        ? trumpsInHand.filter((c) => getCardStrength(c, trumpSuit) > getCardStrength(highestTrumpInTrick, trumpSuit))
        : [];

    for (const c of hand) {
      if (c.suit === trumpSuit && highestTrumpInTrick && higherTrumps.length > 0) {
        const isHigher = getCardStrength(c, trumpSuit) > getCardStrength(highestTrumpInTrick, trumpSuit);
        result[c.id] = isHigher
          ? {
              playable: true,
              ruleTag: 'Partenaire maître',
              reason: 'Autorisé : votre partenaire tient le pli, mais vous pouvez surcouper si vous le souhaitez.',
            }
          : {
              playable: false,
              ruleTag: 'Interdit',
              reason: `Interdit : si vous choisissez de jouer atout alors qu'on a déjà coupé, vous devez monter. Sinon, défaussez une autre couleur !`,
            };
      } else {
        result[c.id] = {
          playable: true,
          ruleTag: 'Partenaire maître',
          reason: `Votre partenaire (${SEAT_INFO[currentMasterPlay.seat].name}) est maître du pli : vous n'êtes pas obligé de couper !`,
        };
      }
    }
    return result;
  }

  // Opponent is currently master of the trick, and player has no ledSuit
  if (trumpsInHand.length === 0) {
    for (const c of hand) {
      result[c.id] = {
        playable: true,
        ruleTag: 'Défausse',
        reason: `Vous n'avez ni ${SUIT_NAMES[ledSuit]} ni atout : défaussez votre carte la moins utile.`,
      };
    }
    return result;
  }

  // Opponent is master AND player has trumps -> MUST play trump!
  if (!highestTrumpInTrick) {
    for (const c of hand) {
      if (c.suit === trumpSuit) {
        result[c.id] = {
          playable: true,
          ruleTag: 'Couper',
          reason: `Obligatoire : l'adversaire tient le pli et vous n'avez pas de ${SUIT_NAMES[ledSuit]}, vous devez couper à l'atout.`,
        };
      } else {
        result[c.id] = {
          playable: false,
          ruleTag: 'Interdit',
          reason: `Interdit : l'adversaire est maître et vous n'avez pas de ${SUIT_NAMES[ledSuit]}, vous êtes obligé de couper à l'atout.`,
        };
      }
    }
    return result;
  }

  // Opponent is master with a trump already in the trick
  const overTrumps = trumpsInHand.filter(
    (c) => getCardStrength(c, trumpSuit) > getCardStrength(highestTrumpInTrick, trumpSuit)
  );

  for (const c of hand) {
    if (c.suit !== trumpSuit) {
      result[c.id] = {
        playable: false,
        ruleTag: 'Interdit',
        reason: `Interdit : l'adversaire tient le pli, vous êtes obligé de jouer de l'atout (${overTrumps.length > 0 ? 'surcouper' : 'sous-couper'}).`,
      };
    } else if (overTrumps.length > 0) {
      const isHigher = getCardStrength(c, trumpSuit) > getCardStrength(highestTrumpInTrick, trumpSuit);
      result[c.id] = isHigher
        ? {
            playable: true,
            ruleTag: 'Surcouper',
            reason: `Obligatoire : vous devez surcouper au-dessus du ${cardFullName(highestTrumpInTrick)}.`,
          }
        : {
            playable: false,
            ruleTag: 'Interdit',
            reason: `Interdit : vous avez un atout supérieur au ${cardFullName(highestTrumpInTrick)}, vous devez surcouper.`,
          };
    } else {
      result[c.id] = {
        playable: true,
        ruleTag: 'Sous-couper',
        reason: `Obligatoire : vous ne pouvez pas dépasser le ${cardFullName(highestTrumpInTrick)}, mais vous devez quand même fournir un atout.`,
      };
    }
  }
  return result;
}

export function getPlayableCards(hand: Card[], trick: TrickPlay[], trumpSuit: Suit, seat: Seat): Card[] {
  const legality = evaluateHandLegality(hand, trick, trumpSuit, seat);
  return hand.filter((c) => legality[c.id]?.playable);
}

/** Hand evaluation score for taking `candidateSuit` as trump */
export function evaluateSuitForBid(hand: Card[], turnedCard: Card, round: 1 | 2, candidateSuit: Suit): {
  score: number;
  hasJack: boolean;
  hasNine: boolean;
  trumpCount: number;
  sideAces: number;
  hasBelote: boolean;
} {
  const effectiveHand = round === 1 && turnedCard.suit === candidateSuit ? [...hand, turnedCard] : [...hand];
  const trumps = effectiveHand.filter((c) => c.suit === candidateSuit);
  const hasJack = trumps.some((c) => c.rank === 'J');
  const hasNine = trumps.some((c) => c.rank === '9');
  const hasAceTrump = trumps.some((c) => c.rank === 'A');
  const hasBelote = trumps.some((c) => c.rank === 'K') && trumps.some((c) => c.rank === 'Q');
  const sideAces = effectiveHand.filter((c) => c.suit !== candidateSuit && c.rank === 'A').length;
  const sideTensWithAce = SUITS.filter(
    (s) =>
      s !== candidateSuit &&
      effectiveHand.some((c) => c.suit === s && c.rank === 'A') &&
      effectiveHand.some((c) => c.suit === s && c.rank === '10')
  ).length;

  let score = 0;
  if (hasJack) score += 32;
  if (hasNine) score += hasJack ? 24 : 16;
  if (hasAceTrump) score += 10;
  score += trumps.length * 9;
  if (hasBelote) score += 16;
  score += sideAces * 11;
  score += sideTensWithAce * 7;

  return {
    score,
    hasJack,
    hasNine,
    trumpCount: trumps.length,
    sideAces,
    hasBelote,
  };
}

export interface CoachBidAdvice {
  recommendTake: boolean;
  recommendedSuit: Suit | null;
  headline: string;
  explanation: string;
  strengthLabel: 'Main très forte' | 'Bonne prise' | 'Main trop risquée';
}

export function getCoachBidAdvice(hand: Card[], turnedCard: Card, round: 1 | 2): CoachBidAdvice {
  const THRESHOLD = 66;

  if (round === 1) {
    const suit = turnedCard.suit;
    const evalRes = evaluateSuitForBid(hand, turnedCard, 1, suit);
    if (evalRes.score >= THRESHOLD) {
      const reasons: string[] = [];
      if (evalRes.hasJack && evalRes.hasNine) reasons.push('le duo maître Valet + 9 (34 pts imprenables)');
      else if (evalRes.hasJack) reasons.push("le Valet d'atout (#1 absolu, 20 pts)");
      else if (evalRes.hasNine) reasons.push(`le 9 d'atout soutenu par ${evalRes.trumpCount} atouts`);
      if (evalRes.hasBelote) reasons.push('la Belote-Rebelote (+20 pts garantis)');
      if (evalRes.sideAces > 0) reasons.push(`${evalRes.sideAces} As extérieur${evalRes.sideAces > 1 ? 's' : ''}`);

      return {
        recommendTake: true,
        recommendedSuit: suit,
        headline: `Prenez à ${SUIT_NAMES[suit]} !`,
        explanation: `En ramassant le ${cardFullName(turnedCard)}, vous réunissez ${evalRes.trumpCount} atouts dont ${reasons.join(' et ')}. Vous avez d'excellentes chances de dépasser les 82 points.`,
        strengthLabel: evalRes.score >= 82 ? 'Main très forte' : 'Bonne prise',
      };
    }

    return {
      recommendTake: false,
      recommendedSuit: null,
      headline: 'Passez ce premier tour',
      explanation: `Même avec le ${cardFullName(turnedCard)}, vous n'auriez que ${evalRes.trumpCount} carte${evalRes.trumpCount > 1 ? 's' : ''} de ${SUIT_NAMES[suit]} sans combinaison dominante (Valet + 9 ou longueur solide). Laissez parler votre partenaire ou attendez le 2e tour.`,
      strengthLabel: 'Main trop risquée',
    };
  }

  // Round 2: inspect the 3 other suits
  const otherSuits = SUITS.filter((s) => s !== turnedCard.suit);
  let bestSuit: Suit = otherSuits[0];
  let bestEval = evaluateSuitForBid(hand, turnedCard, 2, bestSuit);

  for (const s of otherSuits.slice(1)) {
    const ev = evaluateSuitForBid(hand, turnedCard, 2, s);
    if (ev.score > bestEval.score) {
      bestEval = ev;
      bestSuit = s;
    }
  }

  if (bestEval.score >= THRESHOLD) {
    return {
      recommendTake: true,
      recommendedSuit: bestSuit,
      headline: `Annoncez ${SUIT_NAMES[bestSuit]} au 2e tour !`,
      explanation: `Vous possédez déjà ${bestEval.trumpCount} cartes de ${SUIT_NAMES[bestSuit]}${bestEval.hasJack ? ' avec le Valet maître' : ''}${bestEval.hasNine ? ' et le 9' : ''}. C'est une base solide pour atteindre le contrat de 82 points.`,
      strengthLabel: bestEval.score >= 82 ? 'Main très forte' : 'Bonne prise',
    };
  }

  return {
    recommendTake: false,
    recommendedSuit: null,
    headline: 'Passez également au 2e tour',
    explanation: `Aucune autre couleur ne réunit le Valet bien accompagné ou une longueur suffisante. À la Belote, prendre sans atouts maîtres risque la chute ("être dedans" : 162 pts pour l'adversaire).`,
    strengthLabel: 'Main trop risquée',
  };
}

export function chooseBotBid(seat: Seat, hand: Card[], turnedCard: Card, round: 1 | 2): BidAction {
  const advice = getCoachBidAdvice(hand, turnedCard, round);
  if (advice.recommendTake && advice.recommendedSuit) {
    return { seat, round, type: 'take', suit: advice.recommendedSuit };
  }
  return { seat, round, type: 'pass' };
}

export interface CoachPlayAdvice {
  recommendedCard: Card;
  headline: string;
  explanation: string;
}

/**
 * Selects the best tactical card for a player (used both by the Bots and by the Live Coach for South!)
 */
export function getCoachPlayAdvice(
  seat: Seat,
  hand: Card[],
  trick: TrickPlay[],
  trumpSuit: Suit,
  takerTeam: Team,
  completedTricks: CompletedTrick[]
): CoachPlayAdvice {
  const playable = getPlayableCards(hand, trick, trumpSuit, seat);
  if (playable.length === 1) {
    const only = playable[0];
    return {
      recommendedCard: only,
      headline: `Coup forcé : ${cardFullName(only)}`,
      explanation: `C'est votre seule carte autorisée par les règles sur ce pli.`,
    };
  }

  const myTeam = getTeam(seat);
  const playedCards = [
    ...completedTricks.flatMap((t) => t.plays.map((p) => p.card)),
    ...trick.map((p) => p.card),
  ];

  const isHighestRemainingInSuit = (card: Card): boolean => {
    const order = card.suit === trumpSuit ? TRUMP_ORDER : NON_TRUMP_ORDER;
    const myIdx = order.indexOf(card.rank);
    const higherRanks = order.slice(myIdx + 1);
    return higherRanks.every(
      (r) =>
        playedCards.some((pc) => pc.suit === card.suit && pc.rank === r) ||
        hand.some((hc) => hc.suit === card.suit && hc.rank === r)
    );
  };

  // 1. LEADING THE TRICK (Entame)
  if (trick.length === 0) {
    const myTrumps = playable.filter((c) => c.suit === trumpSuit);
    const nonTrumps = playable.filter((c) => c.suit !== trumpSuit);
    const trumpsAlreadyPlayed = playedCards.filter((c) => c.suit === trumpSuit).length;
    const opponentsMayHaveTrumps = trumpsAlreadyPlayed + myTrumps.length < 8;

    // If our team took, draw trumps ("faire tomber les atouts") with master trump!
    if (myTeam === takerTeam && myTrumps.length > 0 && opponentsMayHaveTrumps) {
      const masterTrump = myTrumps.find((c) => isHighestRemainingInSuit(c));
      if (masterTrump) {
        return {
          recommendedCard: masterTrump,
          headline: `Tirez l'atout maître (${cardFullName(masterTrump)})`,
          explanation: `Votre équipe a pris : jouer votre atout maître force les adversaires à donner leurs atouts ("faire tomber les atouts") pour sécuriser vos As et 10 ensuite.`,
        };
      }
    }

    // Play a master side Ace (or highest remaining non-trump)
    const masterNonTrump = nonTrumps
      .filter((c) => isHighestRemainingInSuit(c))
      .sort((a, b) => getCardPoints(b, trumpSuit) - getCardPoints(a, trumpSuit))[0];

    if (masterNonTrump) {
      return {
        recommendedCard: masterNonTrump,
        headline: `Encaissez votre carte maîtresse (${cardFullName(masterNonTrump)})`,
        explanation: `Le ${cardFullName(masterNonTrump)} est la plus forte carte restante dans cette couleur : encaissez ses ${getCardPoints(masterNonTrump, trumpSuit)} points tout de suite.`,
      };
    }

    // Otherwise lead a small card from a non-trump suit (avoid gifting a bare 10!)
    if (nonTrumps.length > 0) {
      const safeLead = [...nonTrumps].sort((a, b) => {
        const ptsDiff = getCardPoints(a, trumpSuit) - getCardPoints(b, trumpSuit);
        if (ptsDiff !== 0) return ptsDiff;
        return getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit);
      })[0];
      return {
        recommendedCard: safeLead,
        headline: `Entamez prudemment (${cardFullName(safeLead)})`,
        explanation: `Lancez une petite carte sans points pour sonder la couleur et garder vos cartes fortes pour plus tard (évitez d'entamer d'un 10 non protégé par l'As !).`,
      };
    }

    const lowestTrump = [...myTrumps].sort((a, b) => getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit))[0];
    return {
      recommendedCard: lowestTrump,
      headline: `Jouez votre petit atout (${cardFullName(lowestTrump)})`,
      explanation: `Il ne vous reste que de l'atout : jouez le plus économique pour conserver votre plus fort en réserve.`,
    };
  }

  // 2. FOLLOWING IN AN EXISTING TRICK
  const ledSuit = trick[0].card.suit;
  const currentWinner = getTrickWinner(trick, trumpSuit);
  const partnerWinning = getTeam(currentWinner.seat) === myTeam;
  const isLastToPlay = trick.length === 3;

  // Test which playable cards would win the trick right now
  const winningCandidates = playable.filter((c) => {
    const simulated = [...trick, { seat, card: c }];
    return getTrickWinner(simulated, trumpSuit).seat === seat;
  });

  // 2A. Following led suit
  if (playable[0].suit === ledSuit) {
    if (winningCandidates.length > 0) {
      // Win cleanly if last to play or with a master card
      const masterWinner = winningCandidates.find((c) => isHighestRemainingInSuit(c));
      if (isLastToPlay && !partnerWinning) {
        // Last to play: win with highest-point winning card!
        const bestWinner = [...winningCandidates].sort(
          (a, b) => getCardPoints(b, trumpSuit) - getCardPoints(a, trumpSuit)
        )[0];
        return {
          recommendedCard: bestWinner,
          headline: `Remportez le pli (${cardFullName(bestWinner)})`,
          explanation: `Vous êtes le dernier à parler sur ce pli : prenez-le directement en sécurisant un maximum de points.`,
        };
      }
      if (masterWinner && !partnerWinning) {
        return {
          recommendedCard: masterWinner,
          headline: `Prenez la main avec le ${cardFullName(masterWinner)}`,
          explanation: `Cette carte est maîtresse dans la couleur : reprenez le pli à l'adversaire sans risque d'être dépassé à la couleur.`,
        };
      }
    }

    // If partner is comfortably winning (last to play, or partner played master card), load points ("charger")!
    if (partnerWinning && (isLastToPlay || isHighestRemainingInSuit(currentWinner.card))) {
      const richestSameSuit = [...playable].sort((a, b) => {
        // Don't overtake partner unnecessarily with Ace if we can slip a 10 underneath!
        const ptsA = getCardPoints(a, trumpSuit);
        const ptsB = getCardPoints(b, trumpSuit);
        return ptsB - ptsA;
      })[0];
      if (getCardPoints(richestSameSuit, trumpSuit) >= 10) {
        return {
          recommendedCard: richestSameSuit,
          headline: `Chargez pour votre partenaire (${cardFullName(richestSameSuit)})`,
          explanation: `Votre partenaire tient sûrement ce pli : donnez-lui votre ${cardFullName(richestSameSuit)} (+${getCardPoints(richestSameSuit, trumpSuit)} pts) pour mettre ces points à l'abri !`,
        };
      }
    }

    // Otherwise play our lowest-point card in suit
    const cheapest = [...playable].sort((a, b) => {
      const diff = getCardPoints(a, trumpSuit) - getCardPoints(b, trumpSuit);
      return diff !== 0 ? diff : getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit);
    })[0];
    return {
      recommendedCard: cheapest,
      headline: `Économisez vos points (${cardFullName(cheapest)})`,
      explanation: `Vous ne pouvez pas assurer le pli : fournissez votre plus petite carte (${getCardPoints(cheapest, trumpSuit)} pt) pour ne pas offrir de points aux adversaires.`,
    };
  }

  // 2B. Void in ledSuit, Partner is master -> Charge points or discard trash!
  if (partnerWinning) {
    const nonTrumps = playable.filter((c) => c.suit !== trumpSuit);
    const pool = nonTrumps.length > 0 ? nonTrumps : playable;

    if (isLastToPlay || isHighestRemainingInSuit(currentWinner.card)) {
      // Charge a 10 or non-master high point card!
      const tenToCharge = pool.find((c) => c.rank === '10');
      if (tenToCharge) {
        return {
          recommendedCard: tenToCharge,
          headline: `Chargez un 10 sur le pli du partenaire !`,
          explanation: `${SEAT_INFO[currentWinner.seat].name} remporte le pli : profitez-en pour vous débarrasser du ${cardFullName(tenToCharge)} (+10 pts dans votre camp !).`,
        };
      }
    }

    // Discard lowest useless non-trump card
    const lowestDiscard = [...pool].sort((a, b) => {
      const diff = getCardPoints(a, trumpSuit) - getCardPoints(b, trumpSuit);
      return diff !== 0 ? diff : getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit);
    })[0];

    return {
      recommendedCard: lowestDiscard,
      headline: `Ne coupez pas votre partenaire (${cardFullName(lowestDiscard)})`,
      explanation: `Votre partenaire est maître : gardez précieusement vos atouts et défaussez le ${cardFullName(lowestDiscard)}.`,
    };
  }

  // 2C. Void in ledSuit, Opponent is master -> Cutting with trump or discarding
  const playableTrumps = playable.filter((c) => c.suit === trumpSuit);
  if (playableTrumps.length > 0) {
    const trickPoints = trick.reduce((sum, p) => sum + getCardPoints(p.card, trumpSuit), 0);
    // Usually cut with the most economical winning trump, unless last to play or securing points
    const winningTrumps = winningCandidates.filter((c) => c.suit === trumpSuit);
    if (winningTrumps.length > 0) {
      const economicalCut = [...winningTrumps].sort(
        (a, b) => getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit)
      )[0];
      return {
        recommendedCard: economicalCut,
        headline: `Coupez avec le ${cardFullName(economicalCut)}`,
        explanation: `L'adversaire menait le pli (${trickPoints} pts sur le tapis) : coupez économiquement avec le ${cardFullName(economicalCut)} pour voler le pli tout en gardant vos gros atouts.`,
      };
    }

    // Forced undertrump
    const cheapestTrump = [...playableTrumps].sort(
      (a, b) => getCardPoints(a, trumpSuit) - getCardPoints(b, trumpSuit)
    )[0];
    return {
      recommendedCard: cheapestTrump,
      headline: `Sous-coupe forcée (${cardFullName(cheapestTrump)})`,
      explanation: `La règle oblige à fournir de l'atout même sans pouvoir surcouper : sacrifiez votre plus petit atout.`,
    };
  }

  // Forced discard when opponents win
  const cheapestDiscard = [...playable].sort((a, b) => {
    const diff = getCardPoints(a, trumpSuit) - getCardPoints(b, trumpSuit);
    return diff !== 0 ? diff : getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit);
  })[0];

  return {
    recommendedCard: cheapestDiscard,
    headline: `Défaussez sans donner de points (${cardFullName(cheapestDiscard)})`,
    explanation: `Ce pli va aux adversaires : donnez-leur une carte à ${getCardPoints(cheapestDiscard, trumpSuit)} point.`,
  };
}

/** Computes official Belote Classique round scoring (162 pts + Dix de Der + Belote-Rebelote + Dedans / Capot / Litige) */
export function scoreCompletedRound(
  roundNumber: number,
  taker: Seat,
  trumpSuit: Suit,
  completedTricks: CompletedTrick[],
  beloteTeam: Team | null
): RoundSummary {
  const takerTeam = getTeam(taker);
  const tricksUs = completedTricks.filter((t) => getTeam(t.winner) === 'us');
  const tricksThem = completedTricks.filter((t) => getTeam(t.winner) === 'them');

  const cardsPointsUs = tricksUs.reduce((s, t) => s + t.points, 0);
  const cardsPointsThem = tricksThem.reduce((s, t) => s + t.points, 0);

  const lastTrick = completedTricks[completedTricks.length - 1];
  const dixDeDer: Team = getTeam(lastTrick.winner);

  const rawUs = cardsPointsUs + (dixDeDer === 'us' ? 10 : 0);
  const rawThem = cardsPointsThem + (dixDeDer === 'them' ? 10 : 0);

  const capotTeam: Team | null = tricksUs.length === 8 ? 'us' : tricksThem.length === 8 ? 'them' : null;

  const beloteUs = beloteTeam === 'us' ? 20 : 0;
  const beloteThem = beloteTeam === 'them' ? 20 : 0;

  const totalUsForContract = rawUs + beloteUs;
  const totalThemForContract = rawThem + beloteThem;

  const takerTotal = takerTeam === 'us' ? totalUsForContract : totalThemForContract;
  const defenderTotal = takerTeam === 'us' ? totalThemForContract : totalUsForContract;

  // Capot case (252 pts instead of 162!)
  if (capotTeam) {
    if (capotTeam === takerTeam) {
      const awardedUs = (capotTeam === 'us' ? 252 : 0) + beloteUs;
      const awardedThem = (capotTeam === 'them' ? 252 : 0) + beloteThem;
      return {
        roundNumber,
        taker,
        takerTeam,
        trumpSuit,
        rawUs,
        rawThem,
        dixDeDer,
        beloteTeam,
        capotTeam,
        status: 'contract_made',
        awardedUs,
        awardedThem,
        explanation: `Capot magnifique ! L'équipe qui a pris remporte les 8 plis et marque 252 points${beloteTeam ? ' (+20 pts de Belote-Rebelote)' : ''}.`,
      };
    } else {
      // Defender achieved capot against taker!
      const awardedUs = (capotTeam === 'us' ? 252 : 0) + beloteUs;
      const awardedThem = (capotTeam === 'them' ? 252 : 0) + beloteThem;
      return {
        roundNumber,
        taker,
        takerTeam,
        trumpSuit,
        rawUs,
        rawThem,
        dixDeDer,
        beloteTeam,
        capotTeam,
        status: 'dedans',
        awardedUs,
        awardedThem,
        explanation: `Contre-capot dévastateur ! Le preneur ne fait aucun pli : la défense encaisse 252 points${beloteTeam ? ' (la Belote-Rebelote de 20 pts reste acquise)' : ''}.`,
      };
    }
  }

  // Standard Contract Made
  if (takerTotal > defenderTotal) {
    const awardedUs = rawUs + beloteUs;
    const awardedThem = rawThem + beloteThem;
    return {
      roundNumber,
      taker,
      takerTeam,
      trumpSuit,
      rawUs,
      rawThem,
      dixDeDer,
      beloteTeam,
      capotTeam: null,
      status: 'contract_made',
      awardedUs,
      awardedThem,
      explanation: `Contrat rempli ! Le camp preneur (${takerTeam === 'us' ? 'Vous & Camille' : 'Lucas & Chloé'}) totalise ${takerTotal} pts contre ${defenderTotal} pts : chaque équipe marque ses points.`,
    };
  }

  // Litige (exact tie: 81-81, or 91-91 with Belote)
  if (takerTotal === defenderTotal) {
    const awardedUs = takerTeam === 'us' ? beloteUs : rawUs + beloteUs;
    const awardedThem = takerTeam === 'them' ? beloteThem : rawThem + beloteThem;
    return {
      roundNumber,
      taker,
      takerTeam,
      trumpSuit,
      rawUs,
      rawThem,
      dixDeDer,
      beloteTeam,
      capotTeam: null,
      status: 'litige',
      awardedUs,
      awardedThem,
      explanation: `Litige (${takerTotal} à ${defenderTotal}) ! Égalité parfaite : la défense marque ses points immédiatement, tandis que le preneur ne valide pas ses points de plis.`,
    };
  }

  // Dedans! Taker failed contract -> Defenders take all 162 raw points, Belote (+20) stays with whoever held it
  const awardedUs = (takerTeam === 'us' ? 0 : 162) + beloteUs;
  const awardedThem = (takerTeam === 'them' ? 0 : 162) + beloteThem;

  return {
    roundNumber,
    taker,
    takerTeam,
    trumpSuit,
    rawUs,
    rawThem,
    dixDeDer,
    beloteTeam,
    capotTeam: null,
    status: 'dedans',
    awardedUs,
    awardedThem,
    explanation: `Dedans ! Le camp preneur (${takerTeam === 'us' ? 'Vous & Camille' : 'Lucas & Chloé'}) n'atteint que ${takerTotal} pts (il fallait dépasser ${defenderTotal} pts). La défense remporte la totalité des 162 points${beloteTeam ? ' (la Belote-Rebelote de 20 pts est toujours conservée)' : ''} !`,
  };
}
