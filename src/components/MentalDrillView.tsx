import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  Brain,
  Calculator,
  CheckCircle2,
  Flame,
  Layers,
  RotateCcw,
  Swords,
  Timer,
  Zap,
} from 'lucide-react';
import {
  Card,
  NON_TRUMP_ORDER,
  RANKS,
  RANK_NAMES,
  SUITS,
  SUIT_NAMES,
  Suit,
  TRUMP_ORDER,
  TrickPlay,
  cardFullName,
  createDeck,
  getCardPoints,
  getCardStrength,
  getTrickWinner,
  shuffleDeck,
} from '../engine/belote';
import { PlayingCard } from './PlayingCard';
import { SuitIcon } from './SuitIcon';

type DrillMode = 'sort' | 'points' | 'duel' | 'sum';

interface DrillStats {
  bestStreakSort: number;
  bestTimeSortMs: number | null;
  bestStreakPoints: number;
  bestScore60s: number;
  bestStreakDuel: number;
  bestStreakSum: number;
}

const STATS_KEY = 'belote_mental_drill_stats_v1';
const ALL_POINT_VALUES = [0, 2, 3, 4, 10, 11, 14, 20];

function loadStats(): DrillStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    bestStreakSort: 0,
    bestTimeSortMs: null,
    bestStreakPoints: 0,
    bestScore60s: 0,
    bestStreakDuel: 0,
    bestStreakSum: 0,
  };
}

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Gives a sharp mnemonic explanation whenever the user makes an error */
function explainPointValue(card: Card, trumpSuit: Suit): string {
  const isTrump = card.suit === trumpSuit;
  const pts = getCardPoints(card, trumpSuit);

  if (card.rank === 'J') {
    return isTrump
      ? `C'est le Valet d'ATOUT (${SUIT_NAMES[trumpSuit]}) : le roi absolu du jeu vaut 20 points !`
      : `Piège du Valet : hors atout (${SUIT_NAMES[trumpSuit]} est l'atout), un Valet ordinaire ne vaut que 2 points.`;
  }
  if (card.rank === '9') {
    return isTrump
      ? `C'est le 9 d'ATOUT (${SUIT_NAMES[trumpSuit]}) : le "Quatorze" vaut 14 points (2e carte la plus forte) !`
      : `Piège du 9 : hors atout, le 9 ne vaut 0 point ! Il ne vaut 14 points qu'à l'atout.`;
  }
  if (card.rank === 'A') {
    return `Repère fixe : l'As vaut TOUJOURS 11 points (à l'atout comme hors atout).`;
  }
  if (card.rank === '10') {
    return `Repère fixe : le 10 vaut TOUJOURS 10 points (et bat Roi/Dame/Valet hors atout !).`;
  }
  if (card.rank === 'K') {
    return `Repère fixe : le Roi ("Barbu") vaut TOUJOURS 4 points.`;
  }
  if (card.rank === 'Q') {
    return `Repère fixe : la Dame vaut TOUJOURS 3 points.`;
  }
  return `Les petites cartes (7 et 8) valent TOUJOURS ${pts} point, même à l'atout.`;
}

function explainSortMistake(
  clicked: Card,
  expected: Card,
  isTrumpRound: boolean,
  trumpSuit: Suit
): string {
  if (isTrumpRound) {
    if (expected.rank === 'J' || expected.rank === '9') {
      return `À l'ATOUT (${SUIT_NAMES[trumpSuit]}), l'ordre commence par Valet (20) puis 9 (14) avant l'As (11) et le 10 (10) ! Il fallait choisir le ${cardFullName(expected)}.`;
    }
    if (expected.rank === '10' && (clicked.rank === 'K' || clicked.rank === 'Q')) {
      return `Même à l'atout, le 10 (10 pts) passe toujours devant le Roi (4 pts) et la Dame (3 pts) !`;
    }
    return `À l'atout : Valet > 9 > As > 10 > Roi > Dame > 8 > 7. La plus forte restante est le ${cardFullName(expected)}.`;
  }

  if (expected.rank === '10' && ['K', 'Q', 'J'].includes(clicked.rank)) {
    return `Réflexe clé hors atout : le 10 (10 pts) est n°2 juste derrière l'As ! Il bat le Roi, la Dame et le Valet.`;
  }
  if (clicked.rank === 'J' && ['A', '10', 'K', 'Q'].includes(expected.rank)) {
    return `Attention : cette couleur N'EST PAS l'atout (${SUIT_NAMES[trumpSuit]} est l'atout). Hors atout, le Valet retombe derrière la Dame !`;
  }
  if (clicked.rank === '9') {
    return `Hors atout, le 9 (0 pt) est tout en bas derrière le Valet : il fallait prendre le ${cardFullName(expected)}.`;
  }
  return `Hors atout : As > 10 > Roi > Dame > Valet > 9 > 8 > 7. La plus forte restante est le ${cardFullName(expected)}.`;
}

export const MentalDrillView: React.FC = () => {
  const [mode, setMode] = useState<DrillMode>('sort');
  const [stats, setStats] = useState<DrillStats>(() => loadStats());

  useEffect(() => {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  // ============================================================================
  // MODE 1: TRI ÉCLAIR (Sort 5 cards from Strongest #1 to Weakest #5)
  // ============================================================================
  const [sortTrump, setSortTrump] = useState<Suit>('hearts');
  const [sortSuit, setSortSuit] = useState<Suit>('hearts');
  const [sortPool, setSortPool] = useState<Card[]>([]);
  const [sortPicked, setSortPicked] = useState<Card[]>([]);
  const [sortCount, setSortCount] = useState<5 | 8>(5);
  const [sortFilter, setSortFilter] = useState<'alternating' | 'trump_only' | 'normal_only'>('alternating');
  const [sortStreak, setSortStreak] = useState<number>(0);
  const [sortFeedback, setSortFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [sortStartMs, setSortStartMs] = useState<number>(Date.now());
  const [lastSortDurationMs, setLastSortDurationMs] = useState<number | null>(null);
  const sortRoundCounter = useRef<number>(0);

  const generateSortChallenge = useCallback(
    (cardCount: 5 | 8 = sortCount, filterMode = sortFilter) => {
      const nextTrump = randomItem(SUITS);
      sortRoundCounter.current += 1;

      let useTrumpSuit: boolean;
      if (filterMode === 'trump_only') useTrumpSuit = true;
      else if (filterMode === 'normal_only') useTrumpSuit = false;
      else useTrumpSuit = sortRoundCounter.current % 2 === 1;

      const targetSuit = useTrumpSuit
        ? nextTrump
        : randomItem(SUITS.filter((s) => s !== nextTrump));

      // Pick `cardCount` ranks (always biasing slightly toward tricky ranks J, 9, 10, A, K)
      const allSuitCards: Card[] = RANKS.map((r) => ({
        id: `${r}-${targetSuit}`,
        suit: targetSuit,
        rank: r,
      }));
      const pickedSubset = shuffleDeck(allSuitCards).slice(0, cardCount);

      // Ensure scrambled order isn't already sorted
      let scrambled = shuffleDeck(pickedSubset);
      const expectedOrder = [...pickedSubset].sort(
        (a, b) => getCardStrength(b, nextTrump) - getCardStrength(a, nextTrump)
      );
      if (scrambled.every((c, i) => c.id === expectedOrder[i].id)) {
        scrambled = [...scrambled].reverse();
      }

      setSortTrump(nextTrump);
      setSortSuit(targetSuit);
      setSortPool(scrambled);
      setSortPicked([]);
      setSortFeedback(null);
      setSortStartMs(Date.now());
    },
    [sortCount, sortFilter]
  );

  useEffect(() => {
    generateSortChallenge(sortCount, sortFilter);
  }, [sortCount, sortFilter]);

  const handleSortCardTap = (card: Card) => {
    const remaining = sortPool.filter((c) => !sortPicked.some((p) => p.id === card.id) || c.id === card.id);
    const unpicked = sortPool.filter((c) => !sortPicked.some((p) => p.id === c.id));
    if (!unpicked.some((c) => c.id === card.id)) return;

    const expectedStrongest = [...unpicked].sort(
      (a, b) => getCardStrength(b, sortTrump) - getCardStrength(a, sortTrump)
    )[0];

    const isTrumpRound = sortSuit === sortTrump;

    if (card.id !== expectedStrongest.id) {
      setSortStreak(0);
      setSortFeedback({
        ok: false,
        text: explainSortMistake(card, expectedStrongest, isTrumpRound, sortTrump),
      });
      return;
    }

    const nextPicked = [...sortPicked, card];
    setSortPicked(nextPicked);
    setSortFeedback(null);

    if (nextPicked.length === sortPool.length) {
      const elapsed = Date.now() - sortStartMs;
      setLastSortDurationMs(elapsed);
      const newStreak = sortStreak + 1;
      setSortStreak(newStreak);
      setStats((prev) => ({
        ...prev,
        bestStreakSort: Math.max(prev.bestStreakSort, newStreak),
        bestTimeSortMs:
          prev.bestTimeSortMs === null ? elapsed : Math.min(prev.bestTimeSortMs, elapsed),
      }));
      setSortFeedback({
        ok: true,
        text: `Tri parfait en ${(elapsed / 1000).toFixed(1)}s ! ${
          isTrumpRound
            ? 'Ordre Atout maîtrisé (V - 9 - A - 10 - R - D - 8 - 7).'
            : 'Ordre Hors-Atout maîtrisé (A - 10 - R - D - V - 9 - 8 - 7).'
        }`,
      });
    }
    void remaining;
  };

  // ============================================================================
  // MODE 2: VALEUR FLASH (Instant Card Point Value + Optional 60s Chrono)
  // ============================================================================
  const [flashTrump, setFlashTrump] = useState<Suit>('spades');
  const [flashCard, setFlashCard] = useState<Card>({ id: 'J-spades', suit: 'spades', rank: 'J' });
  const [flashStreak, setFlashStreak] = useState<number>(0);
  const [flashFeedback, setFlashFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [flashCardShownAt, setFlashCardShownAt] = useState<number>(Date.now());
  const [lastReactionMs, setLastReactionMs] = useState<number | null>(null);

  // 60-second sprint state
  const [sprintActive, setSprintActive] = useState<boolean>(false);
  const [sprintSecondsLeft, setSprintSecondsLeft] = useState<number>(60);
  const [sprintScore, setSprintScore] = useState<number>(0);

  const nextFlashCard = useCallback((prevCardId?: string) => {
    const nextTrump = randomItem(SUITS);
    // Weight tricky cards (J, 9, 10, A) higher so user drills the real mental traps!
    const weightedRanks: typeof RANKS[number][] = [
      'J', 'J', 'J',
      '9', '9', '9',
      '10', '10',
      'A', 'A',
      'K', 'Q', '8', '7',
    ];
    // 50% chance trump suit, 50% chance another suit!
    const isTrumpCard = Math.random() < 0.5;
    const suit = isTrumpCard
      ? nextTrump
      : randomItem(SUITS.filter((s) => s !== nextTrump));

    let rank = randomItem(weightedRanks);
    let candidate: Card = { id: `${rank}-${suit}`, suit, rank };
    if (candidate.id === prevCardId) {
      rank = randomItem(RANKS.filter((r) => r !== rank));
      candidate = { id: `${rank}-${suit}`, suit, rank };
    }

    setFlashTrump(nextTrump);
    setFlashCard(candidate);
    setFlashCardShownAt(Date.now());
  }, []);

  useEffect(() => {
    nextFlashCard();
  }, [nextFlashCard]);

  useEffect(() => {
    if (!sprintActive) return;
    if (sprintSecondsLeft <= 0) {
      setSprintActive(false);
      setStats((prev) => ({
        ...prev,
        bestScore60s: Math.max(prev.bestScore60s, sprintScore),
      }));
      return;
    }
    const t = setTimeout(() => setSprintSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [sprintActive, sprintSecondsLeft, sprintScore]);

  const start60sSprint = () => {
    setSprintScore(0);
    setSprintSecondsLeft(60);
    setFlashStreak(0);
    setFlashFeedback(null);
    setSprintActive(true);
    nextFlashCard(flashCard.id);
  };

  const handleFlashGuess = (guessedPoints: number) => {
    const actual = getCardPoints(flashCard, flashTrump);
    const reaction = Date.now() - flashCardShownAt;

    if (guessedPoints === actual) {
      const newStreak = flashStreak + 1;
      setFlashStreak(newStreak);
      setLastReactionMs(reaction);
      if (sprintActive) {
        setSprintScore((s) => s + 1);
      }
      setStats((prev) => ({
        ...prev,
        bestStreakPoints: Math.max(prev.bestStreakPoints, newStreak),
      }));
      setFlashFeedback({
        ok: true,
        text: `Exact (${actual} pt${actual > 1 ? 's' : ''}) en ${(reaction / 1000).toFixed(2)}s ! ${explainPointValue(
          flashCard,
          flashTrump
        )}`,
      });
      nextFlashCard(flashCard.id);
    } else {
      setFlashStreak(0);
      setFlashFeedback({
        ok: false,
        text: `Raté : le ${cardFullName(flashCard)} vaut ${actual} pt${actual > 1 ? 's' : ''} (et non ${guessedPoints}). ${explainPointValue(
          flashCard,
          flashTrump
        )}`,
      });
    }
  };

  // ============================================================================
  // MODE 3: DUEL RÉFLEXE (Click the card that wins the trick!)
  // ============================================================================
  const [duelTrump, setDuelTrump] = useState<Suit>('clubs');
  const [duelPlays, setDuelPlays] = useState<TrickPlay[]>([]);
  const [duelStreak, setDuelStreak] = useState<number>(0);
  const [duelFeedback, setDuelFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const generateDuel = useCallback(() => {
    const trump = randomItem(SUITS);
    const scenarioType = Math.floor(Math.random() * 4);
    const nonTrumpSuits = SUITS.filter((s) => s !== trump);
    const ledNormal = randomItem(nonTrumpSuits);

    let cards: Card[] = [];

    if (scenarioType === 0) {
      // Trap 1: Same trump suit battle (e.g. 9 vs A, J vs A, 10 vs K)
      const subset = shuffleDeck(['J', '9', 'A', '10', 'K', 'Q'] as const).slice(0, 3);
      cards = subset.map((r) => ({ id: `${r}-${trump}`, suit: trump, rank: r }));
    } else if (scenarioType === 1) {
      // Trap 2: Same normal suit battle (10 vs K/Q/J, J vs Q, 9 vs J)
      const subset = shuffleDeck(['A', '10', 'K', 'Q', 'J', '9'] as const).slice(0, 3);
      cards = subset.map((r) => ({ id: `${r}-${ledNormal}`, suit: ledNormal, rank: r }));
    } else if (scenarioType === 2) {
      // Trap 3: Normal suit led, someone cuts with a small trump!
      const highNormals = shuffleDeck(['A', '10', 'K'] as const).slice(0, 2);
      const cutRank = randomItem(['7', '8', 'Q', '9'] as const);
      cards = [
        { id: `${highNormals[0]}-${ledNormal}`, suit: ledNormal, rank: highNormals[0] },
        { id: `${cutRank}-${trump}`, suit: trump, rank: cutRank },
        { id: `${highNormals[1]}-${ledNormal}`, suit: ledNormal, rank: highNormals[1] },
      ];
    } else {
      // Trap 4: Normal suit led, someone discards an Ace or Valet of a THIRD non-trump suit (does NOT win!)
      const thirdSuit = nonTrumpSuits.find((s) => s !== ledNormal)!;
      const ledRanks = shuffleDeck(['8', '9', 'J', 'Q', 'K'] as const).slice(0, 2);
      const shinyDiscard = randomItem(['A', '10', 'J'] as const);
      cards = [
        { id: `${ledRanks[0]}-${ledNormal}`, suit: ledNormal, rank: ledRanks[0] },
        { id: `${shinyDiscard}-${thirdSuit}`, suit: thirdSuit, rank: shinyDiscard },
        { id: `${ledRanks[1]}-${ledNormal}`, suit: ledNormal, rank: ledRanks[1] },
      ];
    }

    const seats = ['west', 'north', 'east'] as const;
    const plays: TrickPlay[] = cards.map((card, i) => ({
      seat: seats[i],
      card,
    }));

    setDuelTrump(trump);
    setDuelPlays(plays);
    setDuelFeedback(null);
  }, []);

  useEffect(() => {
    generateDuel();
  }, [generateDuel]);

  const handleDuelPick = (pickedPlay: TrickPlay) => {
    const winner = getTrickWinner(duelPlays, duelTrump);
    const ledSuit = duelPlays[0].card.suit;

    if (pickedPlay.card.id === winner.card.id) {
      const ns = duelStreak + 1;
      setDuelStreak(ns);
      setStats((p) => ({ ...p, bestStreakDuel: Math.max(p.bestStreakDuel, ns) }));

      let why = '';
      if (winner.card.suit === duelTrump && ledSuit !== duelTrump) {
        why = `Le ${cardFullName(winner.card)} coupe à l'atout (${SUIT_NAMES[duelTrump]}) et bat même les grosses cartes de ${SUIT_NAMES[ledSuit]} !`;
      } else if (winner.card.suit === duelTrump) {
        why = `À l'atout (${SUIT_NAMES[duelTrump]}), le ${RANK_NAMES[winner.card.rank]} domine les autres cartes posées.`;
      } else {
        why = `En ${SUIT_NAMES[ledSuit]} (hors atout), le ${RANK_NAMES[winner.card.rank]} l'emporte (une défausse d'une autre couleur hors atout ne coupe jamais !).`;
      }

      setDuelFeedback({ ok: true, text: `Bien vu ! ${why}` });
      setTimeout(() => {
        generateDuel();
      }, 950);
    } else {
      setDuelStreak(0);
      let reason = `C'est le ${cardFullName(winner.card)} qui gagne ce pli ! `;
      if (pickedPlay.card.suit !== ledSuit && pickedPlay.card.suit !== duelTrump) {
        reason += `Piège classique : le ${cardFullName(pickedPlay.card)} n'est ni de la couleur demandée (${SUIT_NAMES[ledSuit]}) ni de l'atout (${SUIT_NAMES[duelTrump]}), c'est une simple défausse qui ne peut jamais gagner !`;
      } else if (winner.card.suit === duelTrump && pickedPlay.card.suit !== duelTrump) {
        reason += `Le pli a été coupé par le ${cardFullName(winner.card)} (Atout) !`;
      } else if (ledSuit === duelTrump) {
        reason += `À l'atout, l'ordre est Valet > 9 > As > 10 > Roi > Dame > 8 > 7.`;
      } else {
        reason += `Hors atout, l'ordre est As > 10 > Roi > Dame > Valet > 9 > 8 > 7.`;
      }
      setDuelFeedback({ ok: false, text: reason });
    }
  };

  // ============================================================================
  // MODE 4: ADDITION EXPRESS D'UN PLI (Count 4-card trick points in your head!)
  // ============================================================================
  const [sumTrump, setSumTrump] = useState<Suit>('diamonds');
  const [sumCards, setSumCards] = useState<Card[]>([]);
  const [sumChoices, setSumChoices] = useState<number[]>([]);
  const [sumStreak, setSumStreak] = useState<number>(0);
  const [sumFeedback, setSumFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const generateSumDrill = useCallback(() => {
    const trump = randomItem(SUITS);
    const fourCards = shuffleDeck(createDeck()).slice(0, 4);
    const correctTotal = fourCards.reduce((acc, c) => acc + getCardPoints(c, trump), 0);

    // Craft realistic distractor totals (e.g., confusing J=2 vs 20 -> +18/-18, or 9=0 vs 14 -> +14/-14)
    const offsets = shuffleDeck([-18, -14, -10, -4, -2, 2, 3, 4, 10, 14, 18]);
    const distractors = new Set<number>();
    for (const off of offsets) {
      const cand = correctTotal + off;
      if (cand >= 0 && cand <= 65 && cand !== correctTotal) {
        distractors.add(cand);
      }
      if (distractors.size === 3) break;
    }
    const choices = [...Array.from(distractors), correctTotal].sort((a, b) => a - b);

    setSumTrump(trump);
    setSumCards(fourCards);
    setSumChoices(choices);
    setSumFeedback(null);
  }, []);

  useEffect(() => {
    generateSumDrill();
  }, [generateSumDrill]);

  const handleSumGuess = (val: number) => {
    const correct = sumCards.reduce((acc, c) => acc + getCardPoints(c, sumTrump), 0);
    const breakdown = sumCards
      .map((c) => `${RANK_NAMES[c.rank]} (${getCardPoints(c, sumTrump)})`)
      .join(' + ');

    if (val === correct) {
      const ns = sumStreak + 1;
      setSumStreak(ns);
      setStats((p) => ({ ...p, bestStreakSum: Math.max(p.bestStreakSum, ns) }));
      setSumFeedback({
        ok: true,
        text: `Exact : ${breakdown} = ${correct} points !`,
      });
      setTimeout(() => generateSumDrill(), 950);
    } else {
      setSumStreak(0);
      setSumFeedback({
        ok: false,
        text: `Pas tout à fait : ${breakdown} = ${correct} points (l'atout est ${SUIT_NAMES[sumTrump]}).`,
      });
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Mode Selector Header */}
      <div className="rounded-2xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1D1915] flex items-center gap-2.5">
            <Brain className="w-6 h-6 text-[#163F2C]" />
            <span>Dojo Mental — Valeurs & Tri Rapide</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#52483E] mt-1">
            Quatre exercices rapides pour automatiser la bascule <strong>Atout / Hors-Atout</strong> et compter vos cartes d'un seul coup d'œil.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'sort', label: '1. Tri Éclair', icon: Layers },
              { id: 'points', label: '2. Valeur Flash', icon: Zap },
              { id: 'duel', label: '3. Qui Gagne ?', icon: Swords },
              { id: 'sum', label: '4. Calcul de Pli', icon: Calculator },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#163F2C] text-[#FFFDF8] border-[#163F2C]'
                    : 'bg-[#FAF6ED] hover:bg-[#EFE7D6] text-[#3F372E] border-[#DFD4BE]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================
          1. TRI ÉCLAIR (MENTAL SORTING TRAINER)
      ======================================================================== */}
      {mode === 'sort' && (
        <div className="grid lg:grid-cols-[1fr_300px] gap-5 items-start">
          <div className="felt-table rounded-3xl p-5 sm:p-6 text-[#FFFDF8] border border-[#D9A441]/35 space-y-5">
            {/* Top Context Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#FFFDF8]/15">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF8] text-[#1D1915] font-bold text-sm shadow">
                  <span>Atout actuel :</span>
                  <SuitIcon suit={sortTrump} size={18} />
                  <span>{SUIT_NAMES[sortTrump]}</span>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    sortSuit === sortTrump
                      ? 'bg-[#D9A441] text-[#1D1915] border-[#FFFDF8]'
                      : 'bg-[#0C2419]/85 text-[#DCEAE2] border-[#FFFDF8]/25'
                  }`}
                >
                  {sortSuit === sortTrump
                    ? 'ATTENTION : Cartes d’ATOUT (Valet & 9 devant !)'
                    : `Couleur NORMALE (${SUIT_NAMES[sortSuit]} — As & 10 devant)`}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs tabular-nums">
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A1F15]/75 border border-[#FFFDF8]/15 font-semibold">
                  <Flame className="w-3.5 h-3.5 text-[#D9A441]" />
                  Série : {sortStreak}
                </span>
                {lastSortDurationMs !== null && (
                  <span className="px-2.5 py-1 rounded-full bg-[#0A1F15]/75 border border-[#FFFDF8]/15 font-semibold text-[#F8DF95]">
                    Dernier tri : {(lastSortDurationMs / 1000).toFixed(1)}s
                  </span>
                )}
              </div>
            </div>

            {/* Instruction */}
            <div className="text-center space-y-1">
              <h2 className="font-display text-xl font-bold text-[#FFFDF8]">
                Cliquez sur les cartes de la PLUS FORTE (n°1) à la PLUS FAIBLE
              </h2>
              <p className="text-xs text-[#DCEAE2]">
                Imaginez que vous rangez votre main avant de jouer : trouvez d'abord la carte maîtresse !
              </p>
            </div>

            {/* Sorted Slots (Top Rail) */}
            <div className="rounded-2xl bg-[#091F15]/55 border border-[#FFFDF8]/12 p-4">
              <div className="text-xs font-semibold text-[#F8DF95] mb-2.5 flex items-center justify-between">
                <span>Votre main triée (de la plus forte à gauche à la plus faible à droite) :</span>
                <span className="tabular-nums">
                  {sortPicked.length} / {sortPool.length}
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-2 min-h-[118px] items-center">
                {sortPool.map((_, index) => {
                  const placed = sortPicked[index];
                  return placed ? (
                    <div key={placed.id} className="animate-card-drop">
                      <PlayingCard
                        card={placed}
                        trumpSuit={sortTrump}
                        showHelperBadges
                        size="md"
                      />
                    </div>
                  ) : (
                    <div
                      key={`slot-${index}`}
                      className="w-[78px] h-[114px] rounded-xl border border-dashed border-[#FFFDF8]/25 bg-[#FFFDF8]/5 flex flex-col items-center justify-center text-xs text-[#DCEAE2]/70 font-bold tabular-nums"
                    >
                      <span>#{index + 1}</span>
                      <span className="text-[10px] font-normal mt-0.5">
                        {index === 0 ? 'Plus forte' : index === sortPool.length - 1 ? 'Plus faible' : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Feedback Banner */}
            {sortFeedback && (
              <div
                className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
                  sortFeedback.ok
                    ? 'bg-[#FFFDF8] text-[#163F2C] border border-[#D9A441]'
                    : 'bg-[#B4232A] text-[#FFFDF8]'
                }`}
              >
                <span>{sortFeedback.text}</span>
                {sortPicked.length === sortPool.length && (
                  <button
                    type="button"
                    onClick={() => generateSortChallenge()}
                    className="shrink-0 px-4 py-2 rounded-lg bg-[#163F2C] text-[#FFFDF8] font-bold text-xs cursor-pointer"
                  >
                    Main suivante →
                  </button>
                )}
              </div>
            )}

            {/* Unsorted Cards to Click */}
            {sortPicked.length < sortPool.length && (
              <div className="space-y-2 pt-1">
                <div className="text-xs text-center text-[#DCEAE2] font-semibold">
                  Cartes en vrac — cliquez sur la plus forte restante :
                </div>
                <div className="flex flex-wrap justify-center gap-2.5">
                  {sortPool.map((card) => {
                    const alreadyPlaced = sortPicked.some((p) => p.id === card.id);
                    if (alreadyPlaced) return null;
                    return (
                      <PlayingCard
                        key={card.id}
                        card={card}
                        trumpSuit={null}
                        showHelperBadges={false}
                        playable
                        size="md"
                        onClick={() => handleSortCardTap(card)}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Settings & Mental Anchors */}
          <aside className="space-y-4">
            <div className="rounded-2xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 space-y-3">
              <h3 className="font-display font-bold text-base text-[#1D1915]">
                Réglages du Tri
              </h3>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#52483E]">Nombre de cartes :</span>
                <div className="grid grid-cols-2 gap-2">
                  {([5, 8] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setSortCount(cnt)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        sortCount === cnt
                          ? 'bg-[#163F2C] text-[#FFFDF8] border-[#163F2C]'
                          : 'bg-[#FAF6ED] text-[#3F372E] border-[#DFD4BE]'
                      }`}
                    >
                      {cnt === 5 ? '5 cartes (Rapide)' : '8 cartes (Couleur entière)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[#52483E]">Type de main :</span>
                <div className="space-y-1.5">
                  {(
                    [
                      { id: 'alternating', label: 'Alterner Atout & Hors-Atout (Recommandé)' },
                      { id: 'trump_only', label: 'Uniquement Atout (V - 9 - A - 10...)' },
                      { id: 'normal_only', label: 'Uniquement Hors-Atout (A - 10 - R...)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortFilter(opt.id)}
                      className={`w-full text-left py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                        sortFilter === opt.id
                          ? 'bg-[#FFFBF0] border-[#C9963B] text-[#7A5110]'
                          : 'bg-[#FAF6ED] border-[#E4DAC6] text-[#3F372E]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => generateSortChallenge()}
                className="w-full py-2 px-3 rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] hover:bg-[#EFE7D6] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Nouveau tirage
              </button>
            </div>

            {/* Records & Mental Trick */}
            <div className="rounded-2xl border border-[#C9963B] bg-[#FFFBF0] p-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[#1D1915]">
                <Award className="w-4 h-4 text-[#B07D2B]" />
                <span>Astuce pour trier en 1 seconde</span>
              </div>
              <p className="text-[#4E4439] leading-relaxed">
                Gardez toujours la colonne vertébrale <strong>As → 10 → Roi → Dame</strong> en tête : elle ne bouge <em>jamais</em> !
              </p>
              <p className="text-[#4E4439] leading-relaxed">
                La seule question à vous poser est : <strong>« Est-ce l'atout ? »</strong> Si oui, propulsez simplement le <strong>Valet et le 9 tout devant l'As</strong>. Sinon, laissez-les derrière la Dame !
              </p>
              <div className="pt-2 border-t border-[#E6D6B5] flex justify-between font-bold text-[#7A5110] tabular-nums">
                <span>Meilleure série : {stats.bestStreakSort}</span>
                <span>
                  Record :{' '}
                  {stats.bestTimeSortMs ? `${(stats.bestTimeSortMs / 1000).toFixed(1)}s` : '—'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ========================================================================
          2. VALEUR FLASH (INSTANT POINTS REFLEX + 60s CHRONO)
      ======================================================================== */}
      {mode === 'points' && (
        <div className="grid lg:grid-cols-[1fr_300px] gap-5 items-start">
          <div className="felt-table rounded-3xl p-6 text-[#FFFDF8] border border-[#D9A441]/35 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#FFFDF8]/15">
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFFDF8] text-[#1D1915] font-bold text-sm shadow">
                <span>Atout de la manche :</span>
                <SuitIcon suit={flashTrump} size={18} />
                <span>{SUIT_NAMES[flashTrump]}</span>
              </div>

              <div className="flex items-center gap-2 text-xs tabular-nums">
                {sprintActive ? (
                  <span className="px-3 py-1.5 rounded-full bg-[#D9A441] text-[#1D1915] font-bold flex items-center gap-1.5">
                    <Timer className="w-3.5 h-3.5" />
                    {sprintSecondsLeft}s — Score : {sprintScore}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={start60sSprint}
                    className="px-3 py-1.5 rounded-full bg-[#D9A441] hover:bg-[#E7B655] text-[#1D1915] font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    Défi Chrono 60s
                  </button>
                )}
                <span className="px-3 py-1.5 rounded-full bg-[#0A1F15]/75 border border-[#FFFDF8]/15 font-semibold">
                  Série : {flashStreak}
                </span>
              </div>
            </div>

            {/* Center Card Question */}
            <div className="flex flex-col items-center justify-center space-y-4 py-2">
              <div className="text-center">
                <div className="font-display text-xl font-bold">
                  Combien de points vaut cette carte ?
                </div>
                <div className="text-xs text-[#DCEAE2] mt-0.5">
                  Vérifiez d'abord si sa couleur ({SUIT_NAMES[flashCard.suit]}) est l'atout ({SUIT_NAMES[flashTrump]}) !
                </div>
              </div>

              <div className="my-1">
                <PlayingCard
                  card={flashCard}
                  trumpSuit={null}
                  showHelperBadges={false}
                  size="lg"
                />
              </div>

              {/* 8 Point Value Buttons */}
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 w-full max-w-2xl pt-2">
                {ALL_POINT_VALUES.map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    onClick={() => handleFlashGuess(pts)}
                    className="py-3 px-2 rounded-xl bg-[#FFFDF8] hover:bg-[#F8DF95] text-[#1D1915] font-bold text-sm tabular-nums shadow cursor-pointer transition-transform active:scale-95"
                  >
                    {pts} <span className="text-[11px] font-medium">pt{pts > 1 ? 's' : ''}</span>
                  </button>
                ))}
              </div>
            </div>

            {flashFeedback && (
              <div
                className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium ${
                  flashFeedback.ok
                    ? 'bg-[#0C2419]/90 text-[#F8DF95] border border-[#D9A441]/50'
                    : 'bg-[#B4232A] text-[#FFFDF8]'
                }`}
              >
                {flashFeedback.text}
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-[#C9963B] bg-[#FFFBF0] p-4 space-y-3 text-xs">
              <h3 className="font-display font-bold text-base text-[#1D1915]">
                Mémo Ultra-Court (6 cartes fixes, 2 qui changent !)
              </h3>
              <p className="text-[#4E4439] leading-relaxed">
                Inutile d'apprendre 32 cartes ! <strong>6 valeurs sur 8 ne changent JAMAIS</strong>, atout ou pas :
              </p>
              <ul className="space-y-1 text-[#1D1915] font-medium tabular-nums">
                <li>• <strong>As</strong> = toujours <strong>11 pts</strong></li>
                <li>• <strong>10</strong> = toujours <strong>10 pts</strong></li>
                <li>• <strong>Roi</strong> = toujours <strong>4 pts</strong></li>
                <li>• <strong>Dame</strong> = toujours <strong>3 pts</strong></li>
                <li>• <strong>8 et 7</strong> = toujours <strong>0 pt</strong></li>
              </ul>
              <div className="p-2.5 rounded-xl bg-[#FFFDF8] border border-[#E6D6B5] text-[#7A5110] font-semibold space-y-1">
                <div>Seuls le Valet et le 9 changent :</div>
                <div>• <strong>Valet</strong> : <strong>20 pts</strong> à l'atout / <strong>2 pts</strong> sinon</div>
                <div>• <strong>9</strong> : <strong>14 pts</strong> à l'atout / <strong>0 pt</strong> sinon</div>
              </div>

              <div className="pt-2 border-t border-[#E6D6B5] space-y-1 font-bold text-[#7A5110] tabular-nums">
                <div className="flex justify-between">
                  <span>Meilleure série :</span>
                  <span>{stats.bestStreakPoints}</span>
                </div>
                <div className="flex justify-between">
                  <span>Record Sprint 60s :</span>
                  <span>{stats.bestScore60s} bonnes réponses</span>
                </div>
                {lastReactionMs !== null && (
                  <div className="flex justify-between text-[#163F2C]">
                    <span>Dernier réflexe :</span>
                    <span>{(lastReactionMs / 1000).toFixed(2)}s</span>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ========================================================================
          3. DUEL RÉFLEXE (WHO WINS THIS 3-CARD TRICK?)
      ======================================================================== */}
      {mode === 'duel' && (
        <div className="felt-table rounded-3xl p-6 text-[#FFFDF8] border border-[#D9A441]/35 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#FFFDF8]/15">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFFDF8] text-[#1D1915] font-bold text-sm shadow">
                <span>Atout :</span>
                <SuitIcon suit={duelTrump} size={18} />
                <span>{SUIT_NAMES[duelTrump]}</span>
              </div>
              {duelPlays.length > 0 && (
                <div className="px-3.5 py-1.5 rounded-full bg-[#D9A441]/20 border border-[#D9A441]/60 text-[#F8DF95] text-xs font-bold">
                  1re carte jouée (couleur demandée) : {SUIT_NAMES[duelPlays[0].card.suit]}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="px-3 py-1.5 rounded-full bg-[#0A1F15]/75 border border-[#FFFDF8]/15 font-semibold">
                Série : {duelStreak} (Record : {stats.bestStreakDuel})
              </span>
            </div>
          </div>

          <div className="text-center space-y-1">
            <h2 className="font-display text-xl font-bold">
              Cliquez sur la carte qui REMPORTE ce pli !
            </h2>
            <p className="text-xs text-[#DCEAE2]">
              Attention aux coupes à l'atout et aux fausses grosses cartes défaussées hors couleur.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6 py-3">
            {duelPlays.map((p, idx) => (
              <div key={p.card.id} className="flex flex-col items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#0A1F15]/75 border border-[#FFFDF8]/15">
                  {idx === 0 ? '1. Entame (Couleur demandée)' : `${idx + 1}. Joueur suivant`}
                </span>
                <PlayingCard
                  card={p.card}
                  trumpSuit={null}
                  playable
                  size="lg"
                  onClick={() => handleDuelPick(p)}
                />
              </div>
            ))}
          </div>

          {duelFeedback && (
            <div
              className={`max-w-2xl mx-auto rounded-xl px-4 py-3 text-xs sm:text-sm font-medium text-center ${
                duelFeedback.ok
                  ? 'bg-[#FFFDF8] text-[#163F2C] border border-[#D9A441]'
                  : 'bg-[#B4232A] text-[#FFFDF8]'
              }`}
            >
              {duelFeedback.text}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================
          4. CALCUL DE PLI (ADD 4 CARDS IN YOUR HEAD)
      ======================================================================== */}
      {mode === 'sum' && (
        <div className="grid lg:grid-cols-[1fr_300px] gap-5 items-start">
          <div className="felt-table rounded-3xl p-6 text-[#FFFDF8] border border-[#D9A441]/35 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#FFFDF8]/15">
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFFDF8] text-[#1D1915] font-bold text-sm shadow">
                <span>Atout de la manche :</span>
                <SuitIcon suit={sumTrump} size={18} />
                <span>{SUIT_NAMES[sumTrump]}</span>
              </div>
              <span className="px-3 py-1.5 rounded-full bg-[#0A1F15]/75 border border-[#FFFDF8]/15 text-xs font-semibold tabular-nums">
                Série : {sumStreak} (Record : {stats.bestStreakSum})
              </span>
            </div>

            <div className="text-center space-y-1">
              <h2 className="font-display text-xl font-bold">
                Combien de points contient ce pli de 4 cartes ?
              </h2>
              <p className="text-xs text-[#DCEAE2]">
                Repérez d'abord s'il y a un Valet ou un 9 d'atout ({SUIT_NAMES[sumTrump]}), puis additionnez !
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-3 py-2">
              {sumCards.map((c) => (
                <PlayingCard key={c.id} card={c} trumpSuit={null} size="md" />
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg mx-auto">
              {sumChoices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => handleSumGuess(choice)}
                  className="py-3 px-4 rounded-xl bg-[#FFFDF8] hover:bg-[#F8DF95] text-[#1D1915] font-bold text-base tabular-nums shadow cursor-pointer"
                >
                  {choice} pts
                </button>
              ))}
            </div>

            {sumFeedback && (
              <div
                className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium text-center ${
                  sumFeedback.ok
                    ? 'bg-[#FFFDF8] text-[#163F2C] border border-[#D9A441]'
                    : 'bg-[#B4232A] text-[#FFFDF8]'
                }`}
              >
                {sumFeedback.text}
              </div>
            )}
          </div>

          <aside className="rounded-2xl border border-[#C9963B] bg-[#FFFBF0] p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-[#1D1915]">
              <CheckCircle2 className="w-4 h-4 text-[#163F2C]" />
              <span>Les mariages de calcul mental</span>
            </div>
            <p className="text-[#4E4439] leading-relaxed">
              Les joueurs habitués n'additionnent pas carte par carte, ils reconnaissent des paires toutes faites :
            </p>
            <ul className="space-y-1.5 text-[#1D1915] tabular-nums">
              <li>• <strong>Valet + 9 d'atout</strong> = <strong>34 pts</strong></li>
              <li>• <strong>As + 10</strong> = <strong>21 pts</strong></li>
              <li>• <strong>Roi + Dame</strong> (la Belote) = <strong>7 pts</strong></li>
              <li>• <strong>Roi + Valet normal</strong> = <strong>6 pts</strong></li>
              <li>• <strong>Dame + R + V normal</strong> = <strong>9 pts</strong></li>
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
};
