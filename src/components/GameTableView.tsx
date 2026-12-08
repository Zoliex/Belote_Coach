import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  GraduationCap,
  History,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  StepForward,
  Trophy,
  Undo2,
} from 'lucide-react';
import {
  BidAction,
  Card,
  CompletedTrick,
  RoundSummary,
  SEATS,
  SEAT_INFO,
  SUITS,
  SUIT_NAMES,
  Seat,
  Suit,
  Team,
  TrickPlay,
  cardFullName,
  chooseBotBid,
  createDeck,
  evaluateHandLegality,
  getCardPoints,
  getCoachBidAdvice,
  getCoachPlayAdvice,
  getTeam,
  getTrickWinner,
  nextSeat,
  scoreCompletedRound,
  shuffleDeck,
  sortHand,
} from '../engine/belote';
import { PlayingCard } from './PlayingCard';
import { SuitIcon } from './SuitIcon';

export type CoachingLevel = 'guided' | 'intermediate' | 'real';
export type BotSpeed = 'normal' | 'slow' | 'step';
export type CardDimMode = 'always' | 'hover' | 'none';
export type CoachDisplayMode = 'hover' | 'always' | 'none';

type Phase = 'bidding' | 'playing' | 'trick_pause' | 'round_end' | 'all_passed';

interface GameSnapshot {
  phase: Phase;
  dealer: Seat;
  currentTurn: Seat;
  deckRemaining: Card[];
  turnedCard: Card | null;
  hands: Record<Seat, Card[]>;
  biddingRound: 1 | 2;
  bidsInCurrentRound: number;
  bidHistory: BidAction[];
  lastSpeech: Partial<Record<Seat, string>>;
  trumpSuit: Suit | null;
  taker: Seat | null;
  beloteHolder: Seat | null;
  beloteAnnouncedCount: number;
  currentTrick: TrickPlay[];
  completedTricks: CompletedTrick[];
}

function dealInitialFive(dealer: Seat): {
  hands: Record<Seat, Card[]>;
  turnedCard: Card;
  deckRemaining: Card[];
  firstSpeaker: Seat;
} {
  const deck = shuffleDeck(createDeck());
  const firstSpeaker = nextSeat(dealer);
  const order: Seat[] = [
    firstSpeaker,
    nextSeat(firstSpeaker),
    nextSeat(nextSeat(firstSpeaker)),
    dealer,
  ];

  const hands: Record<Seat, Card[]> = {
    south: [],
    west: [],
    north: [],
    east: [],
  };

  let idx = 0;
  // Traditional 3 + 2 deal
  for (const s of order) {
    hands[s].push(...deck.slice(idx, idx + 3));
    idx += 3;
  }
  for (const s of order) {
    hands[s].push(...deck.slice(idx, idx + 2));
    idx += 2;
  }

  for (const s of SEATS) {
    hands[s] = sortHand(hands[s], null);
  }

  const turnedCard = deck[idx];
  const deckRemaining = deck.slice(idx + 1); // 11 cards left (2 for taker + 3*3 for others)

  return { hands, turnedCard, deckRemaining, firstSpeaker };
}

export const GameTableView: React.FC = () => {
  // Settings
  const [coachingLevel, setCoachingLevel] = useState<CoachingLevel>('guided');
  const [cardDimMode, setCardDimMode] = useState<CardDimMode>(() => {
    try {
      const saved = localStorage.getItem('belote_card_dim_mode_v1');
      if (saved === 'always' || saved === 'hover' || saved === 'none') return saved;
    } catch {
      // ignore
    }
    return 'hover';
  });
  const [coachDisplayMode, setCoachDisplayMode] = useState<CoachDisplayMode>(() => {
    try {
      const saved = localStorage.getItem('belote_coach_display_mode_v1');
      if (saved === 'hover' || saved === 'always' || saved === 'none') return saved;
    } catch {
      // ignore
    }
    return 'hover';
  });
  const [isHoveringCoach, setIsHoveringCoach] = useState<boolean>(false);
  const [isHoveringCenter, setIsHoveringCenter] = useState<boolean>(false);
  const [botSpeed, setBotSpeed] = useState<BotSpeed>('normal');
  const [revealBotCards, setRevealBotCards] = useState<boolean>(false);
  const [targetScore, setTargetScore] = useState<501 | 1001>(501);
  const [onDemandHintVisible, setOnDemandHintVisible] = useState<boolean>(false);

  // Match scores
  const [matchScoreUs, setMatchScoreUs] = useState<number>(0);
  const [matchScoreThem, setMatchScoreThem] = useState<number>(0);
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [roundHistory, setRoundHistory] = useState<RoundSummary[]>([]);

  // Active deal state
  const [phase, setPhase] = useState<Phase>('bidding');
  const [dealer, setDealer] = useState<Seat>('east');
  const [currentTurn, setCurrentTurn] = useState<Seat>('south');
  const [deckRemaining, setDeckRemaining] = useState<Card[]>([]);
  const [turnedCard, setTurnedCard] = useState<Card | null>(null);
  const [hands, setHands] = useState<Record<Seat, Card[]>>({
    south: [],
    west: [],
    north: [],
    east: [],
  });

  const [biddingRound, setBiddingRound] = useState<1 | 2>(1);
  const [bidsInCurrentRound, setBidsInCurrentRound] = useState<number>(0);
  const [bidHistory, setBidHistory] = useState<BidAction[]>([]);
  const [lastSpeech, setLastSpeech] = useState<Partial<Record<Seat, string>>>({});

  const [trumpSuit, setTrumpSuit] = useState<Suit | null>(null);
  const [taker, setTaker] = useState<Seat | null>(null);
  const [beloteHolder, setBeloteHolder] = useState<Seat | null>(null);
  const [beloteAnnouncedCount, setBeloteAnnouncedCount] = useState<number>(0);

  const [currentTrick, setCurrentTrick] = useState<TrickPlay[]>([]);
  const [completedTricks, setCompletedTricks] = useState<CompletedTrick[]>([]);
  const [roundSummary, setRoundSummary] = useState<RoundSummary | null>(null);

  // Undo stack (saved right before South acts) + hover/rule feedback
  const [undoStack, setUndoStack] = useState<GameSnapshot[]>([]);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [illegalFeedback, setIllegalFeedback] = useState<string | null>(null);
  const [shakenCardId, setShakenCardId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('belote_card_dim_mode_v1', cardDimMode);
    } catch {
      // ignore
    }
  }, [cardDimMode]);

  useEffect(() => {
    try {
      localStorage.setItem('belote_coach_display_mode_v1', coachDisplayMode);
    } catch {
      // ignore
    }
  }, [coachDisplayMode]);

  // Start a new deal
  const startDeal = (nextDealerSeat: Seat, nextRoundNum: number) => {
    const { hands: h, turnedCard: tc, deckRemaining: rem, firstSpeaker } = dealInitialFive(nextDealerSeat);
    setDealer(nextDealerSeat);
    setRoundNumber(nextRoundNum);
    setHands(h);
    setTurnedCard(tc);
    setDeckRemaining(rem);
    setCurrentTurn(firstSpeaker);
    setPhase('bidding');
    setBiddingRound(1);
    setBidsInCurrentRound(0);
    setBidHistory([]);
    setLastSpeech({});
    setTrumpSuit(null);
    setTaker(null);
    setBeloteHolder(null);
    setBeloteAnnouncedCount(0);
    setCurrentTrick([]);
    setCompletedTricks([]);
    setRoundSummary(null);
    setUndoStack([]);
    setIllegalFeedback(null);
    setOnDemandHintVisible(false);
  };

  useEffect(() => {
    startDeal('east', 1);
  }, []);

  const resetFullMatch = () => {
    setMatchScoreUs(0);
    setMatchScoreThem(0);
    setRoundHistory([]);
    startDeal('east', 1);
  };

  const captureSnapshot = (): GameSnapshot => ({
    phase,
    dealer,
    currentTurn,
    deckRemaining: [...deckRemaining],
    turnedCard,
    hands: {
      south: [...hands.south],
      west: [...hands.west],
      north: [...hands.north],
      east: [...hands.east],
    },
    biddingRound,
    bidsInCurrentRound,
    bidHistory: [...bidHistory],
    lastSpeech: { ...lastSpeech },
    trumpSuit,
    taker,
    beloteHolder,
    beloteAnnouncedCount,
    currentTrick: [...currentTrick],
    completedTricks: [...completedTricks],
  });

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const snap = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setPhase(snap.phase);
    setDealer(snap.dealer);
    setCurrentTurn(snap.currentTurn);
    setDeckRemaining(snap.deckRemaining);
    setTurnedCard(snap.turnedCard);
    setHands(snap.hands);
    setBiddingRound(snap.biddingRound);
    setBidsInCurrentRound(snap.bidsInCurrentRound);
    setBidHistory(snap.bidHistory);
    setLastSpeech(snap.lastSpeech);
    setTrumpSuit(snap.trumpSuit);
    setTaker(snap.taker);
    setBeloteHolder(snap.beloteHolder);
    setBeloteAnnouncedCount(snap.beloteAnnouncedCount);
    setCurrentTrick(snap.currentTrick);
    setCompletedTricks(snap.completedTricks);
    setRoundSummary(null);
    setIllegalFeedback(null);
  };

  // Apply a bid action (either South or a Bot)
  const applyBid = (action: BidAction, isHuman: boolean) => {
    if (!turnedCard) return;
    if (isHuman) {
      setUndoStack((prev) => [...prev, captureSnapshot()]);
      setOnDemandHintVisible(false);
    }

    setBidHistory((prev) => [...prev, action]);

    if (action.type === 'take' && action.suit) {
      const chosenTrump = action.suit;
      const takerSeat = action.seat;

      // Distribute remaining 11 cards: taker gets turnedCard + 2 cards; others get 3 cards each
      const firstAfterDealer = nextSeat(dealer);
      const dealOrder: Seat[] = [
        firstAfterDealer,
        nextSeat(firstAfterDealer),
        nextSeat(nextSeat(firstAfterDealer)),
        dealer,
      ];

      const updatedHands: Record<Seat, Card[]> = {
        south: [...hands.south],
        west: [...hands.west],
        north: [...hands.north],
        east: [...hands.east],
      };

      updatedHands[takerSeat].push(turnedCard);
      let idx = 0;
      for (const s of dealOrder) {
        const count = s === takerSeat ? 2 : 3;
        updatedHands[s].push(...deckRemaining.slice(idx, idx + count));
        idx += count;
      }

      // Detect Belote-Rebelote holder (King + Queen of chosenTrump in the same 8-card hand)
      let holder: Seat | null = null;
      for (const s of SEATS) {
        updatedHands[s] = sortHand(updatedHands[s], chosenTrump);
        const hasK = updatedHands[s].some((c) => c.suit === chosenTrump && c.rank === 'K');
        const hasQ = updatedHands[s].some((c) => c.suit === chosenTrump && c.rank === 'Q');
        if (hasK && hasQ) {
          holder = s;
        }
      }

      setHands(updatedHands);
      setTrumpSuit(chosenTrump);
      setTaker(takerSeat);
      setBeloteHolder(holder);
      setBeloteAnnouncedCount(0);
      setTurnedCard(null);
      setDeckRemaining([]);
      setLastSpeech({
        [takerSeat]: `Je prends à ${SUIT_NAMES[chosenTrump]} !`,
      });
      setPhase('playing');
      setCurrentTurn(nextSeat(dealer));
      return;
    }

    // Pass
    const newCount = bidsInCurrentRound + 1;
    setLastSpeech((prev) => ({ ...prev, [action.seat]: 'Passe' }));

    if (newCount < 4) {
      setBidsInCurrentRound(newCount);
      setCurrentTurn(nextSeat(action.seat));
    } else if (biddingRound === 1) {
      // Move to round 2
      setBiddingRound(2);
      setBidsInCurrentRound(0);
      setCurrentTurn(nextSeat(dealer));
    } else {
      // All 4 passed in round 2 -> reshuffle
      setPhase('all_passed');
    }
  };

  // Apply playing a card
  const applyCardPlay = (seat: Seat, card: Card, isHuman: boolean) => {
    if (!trumpSuit) return;
    if (isHuman) {
      setUndoStack((prev) => [...prev, captureSnapshot()]);
      setIllegalFeedback(null);
      setOnDemandHintVisible(false);
    }

    let beloteCall: 'Belote !' | 'Rebelote !' | undefined;
    let nextBeloteCount = beloteAnnouncedCount;
    if (
      beloteHolder === seat &&
      card.suit === trumpSuit &&
      (card.rank === 'K' || card.rank === 'Q')
    ) {
      beloteCall = beloteAnnouncedCount === 0 ? 'Belote !' : 'Rebelote !';
      nextBeloteCount = beloteAnnouncedCount + 1;
      setBeloteAnnouncedCount(nextBeloteCount);
    }

    const updatedHand = hands[seat].filter((c) => c.id !== card.id);
    const updatedHands = { ...hands, [seat]: updatedHand };
    const updatedTrick: TrickPlay[] = [...currentTrick, { seat, card, beloteCall }];

    setHands(updatedHands);
    setCurrentTrick(updatedTrick);

    if (beloteCall) {
      setLastSpeech((prev) => ({ ...prev, [seat]: beloteCall }));
    } else if (currentTrick.length === 0) {
      // Clear previous trick chatter on new lead
      setLastSpeech({});
    }

    if (updatedTrick.length < 4) {
      setCurrentTurn(nextSeat(seat));
    } else {
      // Trick has 4 cards: pause briefly so user clearly sees all 4 cards and who wins!
      setPhase('trick_pause');
    }
  };

  // Resolve completed 4-card trick after trick_pause
  const resolveFinishedTrick = () => {
    if (!trumpSuit || !taker || currentTrick.length !== 4) return;
    const winningPlay = getTrickWinner(currentTrick, trumpSuit);
    const trickPts = currentTrick.reduce((sum, p) => sum + getCardPoints(p.card, trumpSuit), 0);

    const finished: CompletedTrick = {
      number: completedTricks.length + 1,
      plays: currentTrick,
      winner: winningPlay.seat,
      points: trickPts,
    };

    const allCompleted = [...completedTricks, finished];
    setCompletedTricks(allCompleted);
    setCurrentTrick([]);

    if (allCompleted.length === 8) {
      const beloteTeam: Team | null = beloteHolder ? getTeam(beloteHolder) : null;
      const summary = scoreCompletedRound(
        roundNumber,
        taker,
        trumpSuit,
        allCompleted,
        beloteTeam
      );
      setRoundSummary(summary);
      setRoundHistory((prev) => [...prev, summary]);
      setMatchScoreUs((prev) => prev + summary.awardedUs);
      setMatchScoreThem((prev) => prev + summary.awardedThem);
      setPhase('round_end');
    } else {
      setCurrentTurn(winningPlay.seat);
      setPhase('playing');
    }
  };

  // Step forward manually when botSpeed === 'step'
  const executeNextAutomatedAction = () => {
    if (phase === 'all_passed') {
      startDeal(nextSeat(dealer), roundNumber);
      return;
    }
    if (phase === 'trick_pause') {
      resolveFinishedTrick();
      return;
    }
    if (phase === 'bidding' && currentTurn !== 'south' && turnedCard) {
      const botDecision = chooseBotBid(
        currentTurn,
        hands[currentTurn],
        turnedCard,
        biddingRound
      );
      applyBid(botDecision, false);
      return;
    }
    if (phase === 'playing' && currentTurn !== 'south' && trumpSuit && taker) {
      const botAdvice = getCoachPlayAdvice(
        currentTurn,
        hands[currentTurn],
        currentTrick,
        trumpSuit,
        getTeam(taker),
        completedTricks
      );
      applyCardPlay(currentTurn, botAdvice.recommendedCard, false);
    }
  };

  // Automatic bot & trick_pause timer (unless botSpeed === 'step')
  useEffect(() => {
    if (botSpeed === 'step') return;

    if (phase === 'all_passed') {
      const timer = setTimeout(() => {
        startDeal(nextSeat(dealer), roundNumber);
      }, 1500);
      return () => clearTimeout(timer);
    }

    if (phase === 'trick_pause') {
      const delay = botSpeed === 'slow' ? 2100 : 1350;
      const timer = setTimeout(() => {
        resolveFinishedTrick();
      }, delay);
      return () => clearTimeout(timer);
    }

    if (phase === 'bidding' && currentTurn !== 'south' && turnedCard) {
      const delay = botSpeed === 'slow' ? 1200 : 700;
      const timer = setTimeout(() => {
        const botDecision = chooseBotBid(
          currentTurn,
          hands[currentTurn],
          turnedCard,
          biddingRound
        );
        applyBid(botDecision, false);
      }, delay);
      return () => clearTimeout(timer);
    }

    if (phase === 'playing' && currentTurn !== 'south' && trumpSuit && taker) {
      const delay = botSpeed === 'slow' ? 1250 : 720;
      const timer = setTimeout(() => {
        const botAdvice = getCoachPlayAdvice(
          currentTurn,
          hands[currentTurn],
          currentTrick,
          trumpSuit,
          getTeam(taker),
          completedTricks
        );
        applyCardPlay(currentTurn, botAdvice.recommendedCard, false);
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [
    phase,
    currentTurn,
    biddingRound,
    bidsInCurrentRound,
    currentTrick.length,
    botSpeed,
    turnedCard,
    trumpSuit,
    taker,
  ]);

  // Pedagogical evaluations for South
  const southLegality = useMemo(() => {
    if (phase !== 'playing' || !trumpSuit) return {};
    return evaluateHandLegality(hands.south, currentTrick, trumpSuit, 'south');
  }, [phase, trumpSuit, hands.south, currentTrick]);

  const bidCoachAdvice = useMemo(() => {
    if (phase !== 'bidding' || currentTurn !== 'south' || !turnedCard) return null;
    return getCoachBidAdvice(hands.south, turnedCard, biddingRound);
  }, [phase, currentTurn, turnedCard, hands.south, biddingRound]);

  const playCoachAdvice = useMemo(() => {
    if (
      phase !== 'playing' ||
      currentTurn !== 'south' ||
      !trumpSuit ||
      !taker ||
      hands.south.length === 0
    ) {
      return null;
    }
    return getCoachPlayAdvice(
      'south',
      hands.south,
      currentTrick,
      trumpSuit,
      getTeam(taker),
      completedTricks
    );
  }, [phase, currentTurn, trumpSuit, taker, hands.south, currentTrick, completedTricks]);

  const effectiveCoachMode: CoachDisplayMode =
    coachingLevel === 'real' ? 'none' : coachDisplayMode;

  const showCoachBox =
    effectiveCoachMode === 'always'
      ? true
      : effectiveCoachMode === 'hover'
      ? isHoveringCoach || onDemandHintVisible
      : false;

  const showCardBadges = coachingLevel === 'guided';

  // Live deal points so far
  const livePointsUs = completedTricks
    .filter((t) => getTeam(t.winner) === 'us')
    .reduce((s, t) => s + t.points, 0);
  const livePointsThem = completedTricks
    .filter((t) => getTeam(t.winner) === 'them')
    .reduce((s, t) => s + t.points, 0);

  const currentTrickMaster =
    trumpSuit && currentTrick.length > 0 ? getTrickWinner(currentTrick, trumpSuit) : null;

  const revealTrickMaster =
    phase === 'trick_pause' || (coachingLevel !== 'real' && isHoveringCenter);

  const lastCompletedTrick =
    completedTricks.length > 0 ? completedTricks[completedTricks.length - 1] : null;

  const matchWinner: Team | null =
    matchScoreUs >= targetScore || matchScoreThem >= targetScore
      ? matchScoreUs >= matchScoreThem
        ? 'us'
        : 'them'
      : null;

  const needsManualStep =
    botSpeed === 'step' &&
    (phase === 'trick_pause' ||
      phase === 'all_passed' ||
      ((phase === 'bidding' || phase === 'playing') && currentTurn !== 'south'));

  const hoveredLegality = hoveredCardId ? southLegality[hoveredCardId] : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-4">
      {/* Top Control & Coaching Mode Bar */}
      <div className="rounded-2xl border border-[#D8CCB6] bg-[#FFFDF8] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Coaching level pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#52483E] flex items-center gap-1.5 mr-1">
            <GraduationCap className="w-4 h-4 text-[#163F2C]" />
            Niveau d'aide :
          </span>
          {(
            [
              { id: 'guided', label: 'Débutant Guidé' },
              { id: 'intermediate', label: 'Intermédiaire' },
              { id: 'real', label: 'Conditions Réelles' },
            ] as { id: CoachingLevel; label: string }[]
          ).map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => {
                setCoachingLevel(lvl.id);
                setOnDemandHintVisible(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                coachingLevel === lvl.id
                  ? 'bg-[#163F2C] text-[#FFFDF8] border-[#163F2C]'
                  : 'bg-[#FAF6ED] text-[#3F372E] border-[#E3D9C5] hover:bg-[#EFE7D6]'
              }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>

        {/* Right utility controls: Card Dimming, Undo, Open Cards, Bot Speed */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center rounded-lg border border-[#D8CCB6] bg-[#FAF6ED] p-0.5 text-xs"
            title="Choisissez comment indiquer les cartes interdites dans votre main"
          >
            <span className="px-2 text-[#52483E] font-semibold">Grisage :</span>
            {(
              [
                { id: 'always', label: 'Auto' },
                { id: 'hover', label: 'Au survol' },
                { id: 'none', label: 'Aucun' },
              ] as { id: CardDimMode; label: string }[]
            ).map((dm) => (
              <button
                key={dm.id}
                type="button"
                onClick={() => {
                  setCardDimMode(dm.id);
                  setIllegalFeedback(null);
                }}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                  cardDimMode === dm.id
                    ? 'bg-[#163F2C] text-[#FFFDF8] shadow-xs font-semibold'
                    : 'text-[#52483E] hover:text-[#1D1915]'
                }`}
              >
                {dm.label}
              </button>
            ))}
          </div>

          <div
            className="flex items-center rounded-lg border border-[#D8CCB6] bg-[#FAF6ED] p-0.5 text-xs"
            title="Choisissez quand afficher le conseil stratégique du Coach"
          >
            <span className="px-2 text-[#52483E] font-semibold">Conseil :</span>
            {(
              [
                { id: 'hover', label: 'Au survol' },
                { id: 'always', label: 'Auto' },
                { id: 'none', label: 'Aucun' },
              ] as { id: CoachDisplayMode; label: string }[]
            ).map((cm) => (
              <button
                key={cm.id}
                type="button"
                onClick={() => {
                  setCoachDisplayMode(cm.id);
                  setOnDemandHintVisible(false);
                }}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                  coachDisplayMode === cm.id
                    ? 'bg-[#163F2C] text-[#FFFDF8] shadow-xs font-semibold'
                    : 'text-[#52483E] hover:text-[#1D1915]'
                }`}
              >
                {cm.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0 || phase === 'round_end'}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#D8CCB6] bg-[#FAF6ED] hover:bg-[#EFE7D6] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
            title="Revenir à votre décision précédente pour tester un autre choix"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Rejouer mon coup
          </button>

          <button
            type="button"
            onClick={() => setRevealBotCards((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
              revealBotCards
                ? 'bg-[#FFF4DB] border-[#C9963B] text-[#7A5110]'
                : 'bg-[#FAF6ED] border-[#D8CCB6] text-[#3F372E] hover:bg-[#EFE7D6]'
            }`}
            title="Afficher les cartes des 3 bots pour observer leur logique"
          >
            {revealBotCards ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {revealBotCards ? 'Masquer jeu des bots' : 'Voir jeu des bots'}
          </button>

          <div className="flex items-center rounded-lg border border-[#D8CCB6] bg-[#FAF6ED] p-0.5 text-xs">
            {(
              [
                { id: 'normal', label: 'Fluide' },
                { id: 'slow', label: 'Posé' },
                { id: 'step', label: 'Pas à pas' },
              ] as { id: BotSpeed; label: string }[]
            ).map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => setBotSpeed(sp.id)}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  botSpeed === sp.id
                    ? 'bg-[#FFFDF8] text-[#1D1915] shadow-xs font-semibold'
                    : 'text-[#52483E]'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Layout: Felt Table + Pedagogical Side Rail */}
      <div className="grid lg:grid-cols-[1fr_340px] gap-5 items-start">
        {/* FELT GAME TABLE */}
        <div className="felt-table rounded-3xl p-3.5 sm:p-5 text-[#FFFDF8] border border-[#D9A441]/35 min-h-[500px] flex flex-col justify-between relative overflow-hidden">
          {/* Table Top Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#FFFDF8]/12 text-xs">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-[#0A1F15]/70 border border-[#FFFDF8]/15 font-semibold tabular-nums">
                Manche n°{roundNumber}
              </span>
              {trumpSuit && taker ? (
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFDF8] text-[#1D1915] font-bold shadow-sm">
                  <span>Atout :</span>
                  <SuitIcon suit={trumpSuit} size={15} />
                  <span>{SUIT_NAMES[trumpSuit]}</span>
                  <span className="text-[#665A4D] font-medium">
                    (pris par {SEAT_INFO[taker].name})
                  </span>
                </div>
              ) : (
                <span className="px-3 py-1 rounded-full bg-[#D9A441]/20 border border-[#D9A441]/50 text-[#F8DF95] font-semibold">
                  Enchères — {biddingRound === 1 ? '1er tour (couleur retournée)' : '2e tour (autre couleur)'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 tabular-nums">
              <span className="text-[#DCEAE2]">
                Pli {Math.min(completedTricks.length + 1, 8)} / 8
              </span>
              {coachingLevel !== 'real' && phase !== 'bidding' && (
                <span className="px-2.5 py-1 rounded-full bg-[#0A1F15]/70 border border-[#FFFDF8]/15 font-semibold">
                  Plis manche : Nous {livePointsUs} — Eux {livePointsThem}
                </span>
              )}
            </div>
          </div>

          {/* NORTH (Partner Camille) */}
          <div className="flex flex-col items-center my-2">
            <div
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-2 transition-all ${
                currentTurn === 'north' && (phase === 'bidding' || phase === 'playing')
                  ? 'bg-[#D9A441] text-[#1D1915] border-[#FFFDF8] shadow-md'
                  : 'bg-[#0C2419]/80 text-[#EFE7D6] border-[#FFFDF8]/20'
              }`}
            >
              <span>Camille — Votre Partenaire</span>
              {dealer === 'north' && (
                <span className="px-1.5 py-0.2 rounded bg-[#FFFDF8]/20 text-[10px]">Donneur</span>
              )}
              {taker === 'north' && (
                <span className="px-1.5 py-0.2 rounded bg-[#B07D2B] text-[#FFFDF8] text-[10px]">
                  Preneur
                </span>
              )}
            </div>
            {lastSpeech.north && (
              <div className="mt-1 px-2.5 py-0.5 rounded-full bg-[#FFFDF8] text-[#1D1915] text-xs font-bold shadow">
                {lastSpeech.north}
              </div>
            )}
            <div className="flex justify-center -space-x-6 mt-1.5">
              {hands.north.map((c) => (
                <PlayingCard
                  key={c.id}
                  card={c}
                  trumpSuit={trumpSuit}
                  faceDown={!revealBotCards}
                  size="sm"
                />
              ))}
            </div>
          </div>

          {/* MIDDLE ROW: WEST + CENTER ARENA + EAST */}
          <div className="grid grid-cols-[96px_1fr_96px] sm:grid-cols-[135px_1fr_135px] items-center gap-2 my-1.5">
            {/* WEST (Opponent Lucas) */}
            <div className="flex flex-col items-center text-center">
              <div
                className={`px-3 py-1.5 rounded-2xl border text-xs font-semibold transition-all ${
                  currentTurn === 'west' && (phase === 'bidding' || phase === 'playing')
                    ? 'bg-[#D9A441] text-[#1D1915] border-[#FFFDF8] shadow-md'
                    : 'bg-[#0C2419]/80 text-[#EFE7D6] border-[#FFFDF8]/20'
                }`}
              >
                <div>Lucas</div>
                <div className="text-[10px] opacity-80">Adversaire</div>
                {taker === 'west' && (
                  <div className="mt-0.5 px-1.5 py-0.2 rounded bg-[#B4232A] text-[#FFFDF8] text-[10px]">
                    Preneur
                  </div>
                )}
              </div>
              {lastSpeech.west && (
                <div className="mt-1 px-2.5 py-0.5 rounded-full bg-[#FFFDF8] text-[#1D1915] text-xs font-bold shadow">
                  {lastSpeech.west}
                </div>
              )}
              <div
                className={`mt-2 flex justify-center ${
                  revealBotCards ? 'flex-wrap -space-x-5 max-w-[130px]' : '-space-x-9'
                }`}
              >
                {hands.west.map((c) => (
                  <PlayingCard
                    key={c.id}
                    card={c}
                    trumpSuit={trumpSuit}
                    faceDown={!revealBotCards}
                    size="sm"
                  />
                ))}
              </div>
            </div>

            {/* CENTER TABLE ARENA (Bidding Retourne OR 4-Card Trick) */}
            <div
              onMouseEnter={() => setIsHoveringCenter(true)}
              onMouseLeave={() => setIsHoveringCenter(false)}
              className="min-h-[195px] rounded-2xl border border-[#FFFDF8]/12 bg-[#0D271B]/45 p-3 flex flex-col items-center justify-center relative"
            >
              {/* Manual Step Button if in step-by-step mode */}
              {needsManualStep && (
                <button
                  type="button"
                  onClick={executeNextAutomatedAction}
                  className="mb-3 px-4 py-2 rounded-xl bg-[#D9A441] hover:bg-[#E7B655] text-[#1D1915] font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <StepForward className="w-4 h-4" />
                  {phase === 'trick_pause'
                    ? 'Ramasser le pli'
                    : `Faire jouer ${SEAT_INFO[currentTurn].name}`}
                </button>
              )}

              {/* PHASE: ALL PASSED */}
              {phase === 'all_passed' && (
                <div className="text-center space-y-1">
                  <div className="font-display text-lg font-bold text-[#F8DF95]">
                    Les 4 joueurs ont passé aux 2 tours
                  </div>
                  <p className="text-xs text-[#DCEAE2]">
                    Redistribution automatique avec le donneur suivant...
                  </p>
                </div>
              )}

              {/* PHASE: BIDDING (La Retourne + South Bid Controls) */}
              {phase === 'bidding' && turnedCard && (
                <div className="flex flex-col items-center gap-3 w-full">
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="text-[11px] font-semibold text-[#F8DF95] mb-1">
                        La Retourne
                      </div>
                      <PlayingCard
                        card={turnedCard}
                        trumpSuit={biddingRound === 1 ? turnedCard.suit : null}
                        showBadgesOnHoverOnly={showCardBadges && biddingRound === 1}
                        size="md"
                      />
                    </div>

                    {currentTurn === 'south' ? (
                      <div className="space-y-2 max-w-xs">
                        <div className="text-xs font-bold text-[#FFFDF8]">
                          {biddingRound === 1
                            ? `1er Tour : Prenez-vous l'atout ${SUIT_NAMES[turnedCard.suit]} ?`
                            : '2e Tour : Choisissez une autre couleur d’atout ou passez'}
                        </div>

                        {biddingRound === 1 ? (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                applyBid(
                                  {
                                    seat: 'south',
                                    round: 1,
                                    type: 'take',
                                    suit: turnedCard.suit,
                                  },
                                  true
                                )
                              }
                              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer shadow ${
                                showCoachBox && bidCoachAdvice?.recommendTake
                                  ? 'bg-[#D9A441] text-[#1D1915] ring-2 ring-[#FFFDF8]'
                                  : 'bg-[#FFFDF8] hover:bg-[#EFE7D6] text-[#1D1915]'
                              }`}
                            >
                              <SuitIcon suit={turnedCard.suit} size={15} />
                              Prendre à {SUIT_NAMES[turnedCard.suit]}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                applyBid({ seat: 'south', round: 1, type: 'pass' }, true)
                              }
                              className={`px-4 py-2.5 rounded-xl font-bold text-xs cursor-pointer border ${
                                showCoachBox && bidCoachAdvice && !bidCoachAdvice.recommendTake
                                  ? 'bg-[#D9A441] text-[#1D1915] border-[#FFFDF8]'
                                  : 'bg-[#0C2419] hover:bg-[#163F2C] text-[#FFFDF8] border-[#FFFDF8]/30'
                              }`}
                            >
                              Passer
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex flex-wrap gap-1.5">
                              {SUITS.filter((s) => s !== turnedCard.suit).map((s) => {
                                const isRec =
                                  showCoachBox &&
                                  bidCoachAdvice?.recommendTake &&
                                  bidCoachAdvice.recommendedSuit === s;
                                return (
                                  <button
                                    key={s}
                                    type="button"
                                    onClick={() =>
                                      applyBid(
                                        { seat: 'south', round: 2, type: 'take', suit: s },
                                        true
                                      )
                                    }
                                    className={`px-3 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
                                      isRec
                                        ? 'bg-[#D9A441] text-[#1D1915] ring-2 ring-[#FFFDF8]'
                                        : 'bg-[#FFFDF8] hover:bg-[#EFE7D6] text-[#1D1915]'
                                    }`}
                                  >
                                    <SuitIcon suit={s} size={14} />
                                    {SUIT_NAMES[s]}
                                  </button>
                                );
                              })}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                applyBid({ seat: 'south', round: 2, type: 'pass' }, true)
                              }
                              className={`px-4 py-2 rounded-xl font-bold text-xs cursor-pointer border ${
                                showCoachBox && bidCoachAdvice && !bidCoachAdvice.recommendTake
                                  ? 'bg-[#D9A441] text-[#1D1915] border-[#FFFDF8]'
                                  : 'bg-[#0C2419] hover:bg-[#163F2C] text-[#FFFDF8] border-[#FFFDF8]/30'
                              }`}
                            >
                              Passer le 2e tour
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-[#DCEAE2]">
                        {SEAT_INFO[currentTurn].name} réfléchit à la prise...
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PHASE: PLAYING OR TRICK_PAUSE (4-Card Cross Layout) */}
              {(phase === 'playing' || phase === 'trick_pause') && trumpSuit && (
                <div className="w-full flex flex-col items-center justify-center">
                  {currentTrick.length === 0 ? (
                    <div className="text-xs text-[#DCEAE2] text-center py-8">
                      {currentTurn === 'south'
                        ? 'À vous d’entamer ce pli : choisissez une carte dans votre main.'
                        : `${SEAT_INFO[currentTurn].name} entame le pli...`}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 grid-rows-3 items-center justify-items-center gap-1.5 w-full max-w-[300px]">
                      {/* Row 1: North */}
                      <div />
                      <div>
                        {currentTrick.find((p) => p.seat === 'north') ? (
                          <div className="animate-card-drop relative">
                            <PlayingCard
                              card={currentTrick.find((p) => p.seat === 'north')!.card}
                              trumpSuit={trumpSuit}
                              showBadgesOnHoverOnly={showCardBadges}
                              selected={revealTrickMaster && currentTrickMaster?.seat === 'north'}
                              size="sm"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-20 rounded-lg border border-dashed border-[#FFFDF8]/15" />
                        )}
                      </div>
                      <div />

                      {/* Row 2: West + Center Info + East */}
                      <div>
                        {currentTrick.find((p) => p.seat === 'west') ? (
                          <div className="animate-card-drop relative">
                            <PlayingCard
                              card={currentTrick.find((p) => p.seat === 'west')!.card}
                              trumpSuit={trumpSuit}
                              showBadgesOnHoverOnly={showCardBadges}
                              selected={revealTrickMaster && currentTrickMaster?.seat === 'west'}
                              size="sm"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-20 rounded-lg border border-dashed border-[#FFFDF8]/15" />
                        )}
                      </div>

                      <div className="text-center px-2.5 py-1.5 rounded-xl bg-[#091C13]/85 border border-[#D9A441]/35 text-[11px] select-none">
                        <div className="text-[#F8DF95] font-bold">
                          Couleur : {SUIT_NAMES[currentTrick[0].card.suit]}
                        </div>
                        {currentTrickMaster && revealTrickMaster ? (
                          <div className="text-[#DCEAE2] mt-0.5">
                            Maître : <strong>{SEAT_INFO[currentTrickMaster.seat].name}</strong>
                          </div>
                        ) : coachingLevel !== 'real' ? (
                          <div className="text-[#DCEAE2]/55 text-[10px] mt-0.5">
                            Survolez pour voir le maître
                          </div>
                        ) : null}
                        {phase === 'trick_pause' && currentTrickMaster && (
                          <div className="mt-1 text-[#D9A441] font-bold">
                            Pli pour {SEAT_INFO[currentTrickMaster.seat].name} !
                          </div>
                        )}
                      </div>

                      <div>
                        {currentTrick.find((p) => p.seat === 'east') ? (
                          <div className="animate-card-drop relative">
                            <PlayingCard
                              card={currentTrick.find((p) => p.seat === 'east')!.card}
                              trumpSuit={trumpSuit}
                              showBadgesOnHoverOnly={showCardBadges}
                              selected={revealTrickMaster && currentTrickMaster?.seat === 'east'}
                              size="sm"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-20 rounded-lg border border-dashed border-[#FFFDF8]/15" />
                        )}
                      </div>

                      {/* Row 3: South */}
                      <div />
                      <div>
                        {currentTrick.find((p) => p.seat === 'south') ? (
                          <div className="animate-card-drop relative">
                            <PlayingCard
                              card={currentTrick.find((p) => p.seat === 'south')!.card}
                              trumpSuit={trumpSuit}
                              showBadgesOnHoverOnly={showCardBadges}
                              selected={revealTrickMaster && currentTrickMaster?.seat === 'south'}
                              size="sm"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-20 rounded-lg border border-dashed border-[#FFFDF8]/15" />
                        )}
                      </div>
                      <div />
                    </div>
                  )}
                </div>
              )}

              {/* PHASE: ROUND END SUMMARY OVERLAY */}
              {phase === 'round_end' && roundSummary && (
                <div className="w-full bg-[#FAF6ED] text-[#1D1915] rounded-2xl p-5 border border-[#D8CCB6] shadow-xl space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DAC6] pb-3">
                    <div>
                      <h3 className="font-display text-xl font-bold">
                        {roundSummary.status === 'contract_made'
                          ? 'Contrat Réussi !'
                          : roundSummary.status === 'dedans'
                          ? 'Dedans (Chute du preneur) !'
                          : 'Litige (Égalité parfaite) !'}
                      </h3>
                      <p className="text-xs text-[#52483E]">
                        Prise par <strong>{SEAT_INFO[roundSummary.taker].name}</strong> à l'atout{' '}
                        <strong>{SUIT_NAMES[roundSummary.trumpSuit]}</strong>
                      </p>
                    </div>
                    <div className="px-3 py-1 rounded-full bg-[#EFE7D6] text-xs font-bold tabular-nums">
                      Manche n°{roundSummary.roundNumber} terminée
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#3F372E] leading-relaxed bg-[#FFFDF8] p-3 rounded-xl border border-[#E4DAC6]">
                    {roundSummary.explanation}
                  </p>

                  <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                    <div className="rounded-xl border border-[#163F2C]/30 bg-[#EFF5F1] p-3 space-y-1">
                      <div className="font-bold text-[#163F2C]">Nous (Vous & Camille)</div>
                      <div>
                        Plis + Dix de Der : <strong>{roundSummary.rawUs} pts</strong>
                        {roundSummary.dixDeDer === 'us' ? ' (dont +10 Der)' : ''}
                      </div>
                      {roundSummary.beloteTeam === 'us' && (
                        <div>Belote-Rebelote : <strong>+20 pts</strong></div>
                      )}
                      <div className="pt-1 border-t border-[#163F2C]/20 text-sm font-bold text-[#163F2C]">
                        Points marqués : +{roundSummary.awardedUs} pts
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#D8CCB6] bg-[#FFFDF8] p-3 space-y-1">
                      <div className="font-bold text-[#1D1915]">Eux (Lucas & Chloé)</div>
                      <div>
                        Plis + Dix de Der : <strong>{roundSummary.rawThem} pts</strong>
                        {roundSummary.dixDeDer === 'them' ? ' (dont +10 Der)' : ''}
                      </div>
                      {roundSummary.beloteTeam === 'them' && (
                        <div>Belote-Rebelote : <strong>+20 pts</strong></div>
                      )}
                      <div className="pt-1 border-t border-[#E4DAC6] text-sm font-bold text-[#1D1915]">
                        Points marqués : +{roundSummary.awardedThem} pts
                      </div>
                    </div>
                  </div>

                  {matchWinner ? (
                    <div className="rounded-xl bg-[#163F2C] text-[#FFFDF8] p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Trophy className="w-6 h-6 text-[#D9A441]" />
                        <div>
                          <div className="font-display font-bold text-base">
                            {matchWinner === 'us'
                              ? 'Bravo ! Votre équipe remporte la partie !'
                              : 'Lucas et Chloé remportent cette partie.'}
                          </div>
                          <div className="text-xs text-[#DCEAE2] tabular-nums">
                            Score final : Nous {matchScoreUs} — Eux {matchScoreThem} (objectif {targetScore} pts)
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={resetFullMatch}
                        className="px-4 py-2.5 rounded-xl bg-[#D9A441] text-[#1D1915] font-bold text-xs cursor-pointer"
                      >
                        Nouvelle partie complète
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => startDeal(nextSeat(dealer), roundNumber + 1)}
                        className="px-5 py-2.5 rounded-xl bg-[#163F2C] hover:bg-[#1E523A] text-[#FFFDF8] font-bold text-xs flex items-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        Distribuer la manche suivante
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* EAST (Opponent Chloé) */}
            <div className="flex flex-col items-center text-center">
              <div
                className={`px-3 py-1.5 rounded-2xl border text-xs font-semibold transition-all ${
                  currentTurn === 'east' && (phase === 'bidding' || phase === 'playing')
                    ? 'bg-[#D9A441] text-[#1D1915] border-[#FFFDF8] shadow-md'
                    : 'bg-[#0C2419]/80 text-[#EFE7D6] border-[#FFFDF8]/20'
                }`}
              >
                <div>Chloé</div>
                <div className="text-[10px] opacity-80">Adversaire</div>
                {taker === 'east' && (
                  <div className="mt-0.5 px-1.5 py-0.2 rounded bg-[#B4232A] text-[#FFFDF8] text-[10px]">
                    Preneur
                  </div>
                )}
              </div>
              {lastSpeech.east && (
                <div className="mt-1 px-2.5 py-0.5 rounded-full bg-[#FFFDF8] text-[#1D1915] text-xs font-bold shadow">
                  {lastSpeech.east}
                </div>
              )}
              <div
                className={`mt-2 flex justify-center ${
                  revealBotCards ? 'flex-wrap -space-x-5 max-w-[130px]' : '-space-x-9'
                }`}
              >
                {hands.east.map((c) => (
                  <PlayingCard
                    key={c.id}
                    card={c}
                    trumpSuit={trumpSuit}
                    faceDown={!revealBotCards}
                    size="sm"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* SOUTH (Human Player "Vous") */}
          <div className="pt-3 border-t border-[#FFFDF8]/12 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className={`px-3.5 py-1 rounded-full text-xs font-bold border ${
                    currentTurn === 'south' && (phase === 'bidding' || phase === 'playing')
                      ? 'bg-[#D9A441] text-[#1D1915] border-[#FFFDF8]'
                      : 'bg-[#0C2419]/80 text-[#EFE7D6] border-[#FFFDF8]/20'
                  }`}
                >
                  {currentTurn === 'south' && (phase === 'bidding' || phase === 'playing')
                    ? 'À votre tour de jouer !'
                    : 'Votre main (Sud)'}
                </div>
                {taker === 'south' && (
                  <span className="px-2 py-0.5 rounded-full bg-[#B07D2B] text-[#FFFDF8] text-[11px] font-bold">
                    Vous avez pris
                  </span>
                )}
                {beloteHolder === 'south' && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8]/20 text-[#F8DF95] text-[11px] font-semibold">
                    Belote-Rebelote en main (+20 pts)
                  </span>
                )}
                {lastSpeech.south && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FFFDF8] text-[#1D1915] text-xs font-bold">
                    {lastSpeech.south}
                  </span>
                )}
              </div>

              {/* Dynamic Rule Explanation Banner on Hover or Illegal Attempt */}
              {(() => {
                const showHoverHint =
                  cardDimMode !== 'none' && coachingLevel !== 'real' && hoveredLegality;
                const activeMessage = illegalFeedback || (showHoverHint ? hoveredLegality?.reason : null);
                const isErrorBanner =
                  Boolean(illegalFeedback) || (Boolean(showHoverHint) && !hoveredLegality?.playable);

                if (!activeMessage) return null;
                return (
                  <div
                    className={`text-xs px-3 py-1 rounded-lg font-medium ${
                      isErrorBanner
                        ? 'bg-[#B4232A] text-[#FFFDF8]'
                        : 'bg-[#0C2419]/90 text-[#F8DF95] border border-[#D9A441]/40'
                    }`}
                  >
                    {activeMessage}
                  </div>
                );
              })()}
            </div>

            {/* Player's Cards */}
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3 pt-1 pb-1">
              {hands.south.map((card) => {
                const isYourPlayTurn = phase === 'playing' && currentTurn === 'south';
                const leg = southLegality[card.id];
                const isPlayable = isYourPlayTurn && Boolean(leg?.playable);
                const isBlocked = Boolean(isYourPlayTurn && leg && !leg.playable);

                const effectiveDimMode: CardDimMode =
                  coachingLevel === 'real' && cardDimMode === 'always' ? 'none' : cardDimMode;

                const cardVisuallyPlayable =
                  effectiveDimMode === 'none' ? isYourPlayTurn : isPlayable;
                const cardAlwaysDisabled =
                  effectiveDimMode === 'always' ? isBlocked : false;
                const cardDimOnHoverOnly =
                  effectiveDimMode === 'hover' ? isBlocked : false;

                const isRecommended =
                  isYourPlayTurn &&
                  showCoachBox &&
                  effectiveDimMode !== 'none' &&
                  playCoachAdvice?.recommendedCard.id === card.id;

                const effectivePreviewTrump =
                  trumpSuit ||
                  (phase === 'bidding' && biddingRound === 1 && turnedCard
                    ? turnedCard.suit
                    : null);

                return (
                  <div
                    key={card.id}
                    onMouseEnter={() => {
                      setHoveredCardId(card.id);
                      if (effectiveDimMode !== 'none') {
                        setIllegalFeedback(null);
                      }
                    }}
                    onMouseLeave={() => setHoveredCardId(null)}
                  >
                    <PlayingCard
                      card={card}
                      trumpSuit={effectivePreviewTrump}
                      showBadgesOnHoverOnly={showCardBadges}
                      playable={cardVisuallyPlayable}
                      disabled={cardAlwaysDisabled}
                      dimOnHoverOnly={cardDimOnHoverOnly}
                      shake={shakenCardId === card.id}
                      recommended={isRecommended}
                      reasonTooltip={effectiveDimMode === 'none' ? undefined : leg?.reason}
                      size="md"
                      onClick={
                        isYourPlayTurn
                          ? () => {
                              if (leg?.playable) {
                                applyCardPlay('south', card, true);
                              } else if (leg) {
                                setIllegalFeedback(leg.reason);
                                setShakenCardId(card.id);
                                setTimeout(() => {
                                  setShakenCardId((cur) => (cur === card.id ? null : cur));
                                }, 360);
                              }
                            }
                          : undefined
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT PEDAGOGICAL RAIL: COACH + MATCH SCORE + LAST TRICK */}
        <aside className="space-y-4">
          {/* 1. LIVE COACH CARD (Hover-revealable by default for maximum autonomy) */}
          <div
            onMouseEnter={() => setIsHoveringCoach(true)}
            onMouseLeave={() => setIsHoveringCoach(false)}
            className={`rounded-2xl border p-4 space-y-3 shadow-xs transition-colors ${
              effectiveCoachMode === 'hover' &&
              currentTurn === 'south' &&
              (phase === 'bidding' || phase === 'playing')
                ? isHoveringCoach
                  ? 'border-[#B07D2B] bg-[#FFFBF0] ring-2 ring-[#D9A441]/35'
                  : 'border-[#D8CCB6] bg-[#FAF6ED] cursor-help'
                : 'border-[#C9963B] bg-[#FFFBF0]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-base text-[#1D1915]">
                <Lightbulb className="w-5 h-5 text-[#B07D2B]" />
                <span>Coach Belote</span>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F5E6C4] text-[#7A5110]">
                {effectiveCoachMode === 'none'
                  ? 'Masqué'
                  : effectiveCoachMode === 'hover'
                  ? 'Au survol'
                  : 'Auto'}
              </span>
            </div>

            {effectiveCoachMode === 'none' ? (
              <p className="text-xs text-[#52483E] leading-relaxed">
                Conseils désactivés pour jouer en totale autonomie. Passez <strong>Conseil</strong> sur <em>Au survol</em> en haut si vous voulez pouvoir consulter un indice.
              </p>
            ) : currentTurn !== 'south' || (phase !== 'bidding' && phase !== 'playing') ? (
              <p className="text-xs text-[#52483E] leading-relaxed">
                Observez les cartes jouées par votre partenaire <strong>Camille</strong> et vos adversaires.
              </p>
            ) : !showCoachBox ? (
              <div className="rounded-xl border border-dashed border-[#C9963B]/70 bg-[#FFFDF8]/80 px-3.5 py-3 text-xs text-[#52483E] flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#B07D2B] shrink-0" />
                <span>
                  Décidez d'abord par vous-même — <strong>survolez cet encadré</strong> pour révéler le conseil et illuminer la carte recommandée.
                </span>
              </div>
            ) : phase === 'bidding' && bidCoachAdvice ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-[#163F2C]">
                    {bidCoachAdvice.headline}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#EFE7D6] text-[#52483E] font-semibold">
                    {bidCoachAdvice.strengthLabel}
                  </span>
                </div>
                <p className="text-[#3F372E] leading-relaxed">
                  {bidCoachAdvice.explanation}
                </p>
              </div>
            ) : phase === 'playing' && playCoachAdvice ? (
              <div className="space-y-2 text-xs">
                <div className="font-bold text-sm text-[#163F2C]">
                  {playCoachAdvice.headline}
                </div>
                <p className="text-[#3F372E] leading-relaxed">
                  {playCoachAdvice.explanation}
                </p>
              </div>
            ) : null}
          </div>

          {/* 2. MATCH SCOREBOARD */}
          <div className="rounded-2xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#1D1915]">
                Carnet de Score
              </h3>
              <div className="flex items-center gap-1 text-xs">
                <span className="text-[#665A4D]">Objectif :</span>
                {([501, 1001] as const).map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    onClick={() => setTargetScore(pts)}
                    className={`px-2 py-0.5 rounded font-semibold tabular-nums cursor-pointer ${
                      targetScore === pts
                        ? 'bg-[#163F2C] text-[#FFFDF8]'
                        : 'bg-[#EFE7D6] text-[#52483E]'
                    }`}
                  >
                    {pts}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className="rounded-xl bg-[#EFF5F1] border border-[#163F2C]/25 p-3">
                <div className="text-xs font-semibold text-[#163F2C]">
                  Nous (Vous & Camille)
                </div>
                <div className="text-2xl font-display font-bold text-[#163F2C] mt-0.5">
                  {matchScoreUs}
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#163F2C]/15 mt-2 overflow-hidden">
                  <div
                    className="h-full bg-[#163F2C] transition-all"
                    style={{
                      width: `${Math.min(100, (matchScoreUs / targetScore) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#FAF6ED] border border-[#D8CCB6] p-3">
                <div className="text-xs font-semibold text-[#52483E]">
                  Eux (Lucas & Chloé)
                </div>
                <div className="text-2xl font-display font-bold text-[#1D1915] mt-0.5">
                  {matchScoreThem}
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#1D1915]/15 mt-2 overflow-hidden">
                  <div
                    className="h-full bg-[#B4232A] transition-all"
                    style={{
                      width: `${Math.min(100, (matchScoreThem / targetScore) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {roundHistory.length > 0 && (
              <div className="pt-2 border-t border-[#EAE1CE] max-h-28 overflow-y-auto space-y-1 text-xs tabular-nums">
                {roundHistory.map((rh) => (
                  <div
                    key={rh.roundNumber}
                    className="flex items-center justify-between text-[#52483E]"
                  >
                    <span className="flex items-center gap-1">
                      <span>M{rh.roundNumber}</span>
                      <SuitIcon suit={rh.trumpSuit} size={12} />
                      <span>({SEAT_INFO[rh.taker].name})</span>
                    </span>
                    <span className="font-semibold text-[#1D1915]">
                      +{rh.awardedUs} / +{rh.awardedThem}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-[#EAE1CE] flex justify-between items-center">
              <button
                type="button"
                onClick={() => startDeal(nextSeat(dealer), roundNumber)}
                className="text-xs font-semibold text-[#52483E] hover:text-[#1D1915] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Redistribuer cette donne
              </button>
              <button
                type="button"
                onClick={resetFullMatch}
                className="text-xs font-semibold text-[#B4232A] hover:underline cursor-pointer"
              >
                Remettre à zéro
              </button>
            </div>
          </div>

          {/* 3. LAST COMPLETED TRICK VIEWER */}
          <div className="rounded-2xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#1D1915]">
                <History className="w-4 h-4 text-[#52483E]" />
                <span>Dernier Pli Ramassé</span>
              </div>
              {lastCompletedTrick && (
                <span className="text-xs font-semibold text-[#163F2C] tabular-nums">
                  {SEAT_INFO[lastCompletedTrick.winner].name} (+{lastCompletedTrick.points} pts)
                </span>
              )}
            </div>

            {!lastCompletedTrick ? (
              <p className="text-xs text-[#665A4D]">
                Aucun pli terminé dans cette manche pour le moment.
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {lastCompletedTrick.plays.map((p) => (
                  <div key={p.card.id} className="flex flex-col items-center">
                    <span className="text-[10px] font-semibold text-[#52483E] mb-1 truncate max-w-full">
                      {SEAT_INFO[p.seat].name}
                    </span>
                    <PlayingCard
                      card={p.card}
                      trumpSuit={trumpSuit}
                      selected={p.seat === lastCompletedTrick.winner}
                      size="sm"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
