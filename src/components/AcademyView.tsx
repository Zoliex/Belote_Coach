import React, { useState } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  Clock,
  Sparkles,
  Play,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import {
  Card,
  Suit,
  SUITS,
  SUIT_NAMES,
  TRUMP_ORDER,
  NON_TRUMP_ORDER,
  cardFullName,
} from '../engine/belote';
import { PlayingCard } from './PlayingCard';
import { SuitIcon } from './SuitIcon';

interface AcademyViewProps {
  completedLessons: number[];
  onCompleteLesson: (lessonId: number) => void;
  onStartGuidedGame: () => void;
  onOpenMentalDrills?: () => void;
}

interface LessonMeta {
  id: number;
  title: string;
  duration: string;
  summary: string;
}

const LESSONS: LessonMeta[] = [
  {
    id: 1,
    title: 'La Table, les Équipes & les 32 Cartes',
    duration: '10 min',
    summary: 'Comprendre le jeu en duo (2 contre 2), les 8 plis et la barre des 82 points.',
  },
  {
    id: 2,
    title: "La Bascule de l'Atout (Valet & 9)",
    duration: '12 min',
    summary: "Pourquoi le Valet et le 9 écrasent l'As à l'atout, et le piège du 10 hors atout.",
  },
  {
    id: 3,
    title: 'Prendre ou Passer en 2 Tours',
    duration: '13 min',
    summary: 'Évaluer ses 5 cartes face à la retourne sans finir « dedans ».',
  },
  {
    id: 4,
    title: 'Poser une Carte : Fournir, Couper, Monter',
    duration: '15 min',
    summary: 'Pratiquer les 3 situations clés sur de vrais plis guidés.',
  },
  {
    id: 5,
    title: 'Compter les Points, Belote & Dix de Der',
    duration: '10 min',
    summary: 'Vérifier un contrat de 162 points, la Belote-Rebelote (+20) et lancer sa 1re partie.',
  },
];

export const AcademyView: React.FC<AcademyViewProps> = ({
  completedLessons,
  onCompleteLesson,
  onStartGuidedGame,
  onOpenMentalDrills,
}) => {
  const [activeLesson, setActiveLesson] = useState<number>(1);
  const [explorerTrump, setExplorerTrump] = useState<Suit>('hearts');

  // Lesson 2 quiz state
  const [duelAnswers, setDuelAnswers] = useState<Record<number, string>>({});

  // Lesson 3 bid simulator state
  const [bidAnswers, setBidAnswers] = useState<Record<number, string>>({});

  // Lesson 4 trick puzzle state
  const [puzzleAnswers, setPuzzleAnswers] = useState<Record<number, string>>({});

  // Lesson 5 score check state
  const [scoreQuizAnswer, setScoreQuizAnswer] = useState<string | null>(null);

  const goNextLesson = (currentId: number) => {
    onCompleteLesson(currentId);
    if (currentId < 5) {
      setActiveLesson(currentId + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onStartGuidedGame();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid lg:grid-cols-[290px_1fr] gap-6 items-start">
      {/* Left Curriculum Navigation */}
      <aside className="rounded-2xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 space-y-4 lg:sticky lg:top-20">
        <div className="flex items-center justify-between pb-3 border-b border-[#EAE1CE]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1D1915]">
              Parcours 60 Minutes
            </h2>
            <p className="text-xs text-[#52483E] tabular-nums">
              {completedLessons.length} sur 5 étapes validées
            </p>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFE7D6] text-[#52483E] text-xs font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>1h</span>
          </div>
        </div>

        <nav className="space-y-1.5" aria-label="Étapes du cours">
          {LESSONS.map((lesson) => {
            const isDone = completedLessons.includes(lesson.id);
            const isActive = activeLesson === lesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setActiveLesson(lesson.id)}
                className={`w-full text-left rounded-xl p-3 border transition-colors cursor-pointer flex items-start gap-3 ${
                  isActive
                    ? 'bg-[#163F2C] text-[#FFFDF8] border-[#163F2C]'
                    : 'bg-[#FAF6ED] hover:bg-[#EFE7D6] text-[#1D1915] border-[#E4DAC6]'
                }`}
              >
                <div
                  className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 tabular-nums ${
                    isDone
                      ? isActive
                        ? 'bg-[#D9A441] text-[#1D1915]'
                        : 'bg-[#163F2C] text-[#FFFDF8]'
                      : isActive
                      ? 'bg-[#FFFDF8]/20 text-[#FFFDF8]'
                      : 'bg-[#E3D9C5] text-[#52483E]'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : lesson.id}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold leading-snug">
                    {lesson.title}
                  </div>
                  <div
                    className={`text-xs mt-0.5 ${
                      isActive ? 'text-[#DCEAE2]' : 'text-[#665A4D]'
                    }`}
                  >
                    {lesson.duration}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="pt-2 border-t border-[#EAE1CE]">
          <button
            type="button"
            onClick={onStartGuidedGame}
            className="w-full py-2.5 px-4 rounded-xl bg-[#B07D2B] hover:bg-[#966820] text-[#FFFDF8] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4" />
            Passer directement à la table
          </button>
        </div>
      </aside>

      {/* Main Interactive Lesson Area */}
      <main className="rounded-2xl border border-[#D8CCB6] bg-[#FFFDF8] p-6 sm:p-8 space-y-8">
        {/* LESSON 1 */}
        {activeLesson === 1 && (
          <div className="space-y-6">
            <div className="border-b border-[#EAE1CE] pb-4">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D1915]">
                La Table, les Équipes & le Paquet de 32 Cartes
              </h1>
              <p className="mt-2 text-[#52483E] max-w-2xl leading-relaxed">
                La Belote classique se joue à <strong>4 joueurs répartis en 2 équipes fixes</strong>. Votre partenaire est assis juste en face de vous : vos cartes sont séparées, mais vos plis et vos points s'additionnent dans la même cagnotte !
              </p>
            </div>

            {/* Visual Table Map */}
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div className="felt-table rounded-2xl p-6 text-[#FFFDF8] relative min-h-[250px] flex flex-col justify-between items-center border border-[#D9A441]/40">
                <div className="px-3 py-1.5 rounded-full bg-[#FFFDF8]/15 border border-[#D9A441]/60 text-xs font-semibold">
                  Nord — Camille (Votre Partenaire)
                </div>

                <div className="w-full flex items-center justify-between gap-2 my-4">
                  <div className="px-3 py-1.5 rounded-full bg-[#0A1F15]/70 border border-[#FFFDF8]/20 text-xs">
                    Ouest — Lucas
                  </div>
                  <div className="text-center px-3 py-2 rounded-xl bg-[#0A1F15]/60 border border-[#D9A441]/40">
                    <div className="text-xs text-[#F3D285] font-semibold">1 Pli = 4 cartes</div>
                    <div className="text-[11px] text-[#DCEAE2]">8 plis par manche</div>
                  </div>
                  <div className="px-3 py-1.5 rounded-full bg-[#0A1F15]/70 border border-[#FFFDF8]/20 text-xs">
                    Est — Chloé
                  </div>
                </div>

                <div className="px-4 py-1.5 rounded-full bg-[#D9A441] text-[#1D1915] text-xs font-bold">
                  Sud — Vous (Équipe « Nous » avec Camille)
                </div>
              </div>

              <div className="space-y-4 text-sm text-[#3F372E] leading-relaxed">
                <div className="rounded-xl border border-[#E4DAC6] bg-[#FAF6ED] p-4">
                  <h3 className="font-bold text-[#1D1915] mb-1">
                    Un paquet raccourci de 32 cartes
                  </h3>
                  <p>
                    On retire les 2, 3, 4, 5 et 6. Dans chacune des 4 couleurs (Pique, Cœur, Carreau, Trèfle), il ne reste que <strong>8 cartes</strong> : <strong>7, 8, 9, 10, Valet, Dame, Roi, As</strong>.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E4DAC6] bg-[#FAF6ED] p-4">
                  <h3 className="font-bold text-[#1D1915] mb-1">
                    Déroulement d'une manche en 3 temps
                  </h3>
                  <ol className="space-y-1.5 list-decimal list-inside">
                    <li>
                      <strong>La Prise :</strong> on distribue 5 cartes à chacun + 1 carte visible au centre. Un joueur choisit la couleur d'<strong>Atout</strong>, puis chacun reçoit le reste (8 cartes en main).
                    </li>
                    <li>
                      <strong>Les 8 Plis :</strong> chacun pose 1 carte à son tour. La plus forte remporte les 4 cartes du pli.
                    </li>
                    <li>
                      <strong>Les 82 Points :</strong> il y a <strong>162 points</strong> dans une manche. L'équipe qui a pris l'Atout doit réunir au moins <strong>82 points</strong> pour réussir son contrat !
                    </li>
                  </ol>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-[#EAE1CE]">
              <button
                type="button"
                onClick={() => goNextLesson(1)}
                className="px-5 py-3 rounded-xl bg-[#163F2C] hover:bg-[#1E523A] text-[#FFFDF8] font-semibold text-sm flex items-center gap-2 cursor-pointer"
              >
                Valider et découvrir le secret de l'Atout
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* LESSON 2: ATOUT VS NON-ATOUT + DUEL QUIZ */}
        {activeLesson === 2 && (
          <div className="space-y-6">
            <div className="border-b border-[#EAE1CE] pb-4">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D1915]">
                La Bascule de l'Atout : le Valet et le 9 deviennent Rois
              </h1>
              <p className="mt-2 text-[#52483E] max-w-2xl leading-relaxed">
                C'est la règle qui surprend tous les débutants : <strong>l'ordre et les points d'une carte changent si sa couleur est l'Atout</strong>. Cliquez sur une couleur ci-dessous pour voir les cartes se réorganiser en direct.
              </p>
            </div>

            {/* Interactive Trump Suit Switcher */}
            <div className="rounded-2xl border border-[#D8CCB6] bg-[#FAF6ED] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-bold text-[#1D1915]">
                  Choisissez la couleur d'Atout pour tester :
                </span>
                <div className="flex flex-wrap gap-2">
                  {SUITS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setExplorerTrump(s)}
                      className={`px-3.5 py-2 rounded-xl border text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                        explorerTrump === s
                          ? 'bg-[#FFFDF8] border-[#B07D2B] ring-2 ring-[#D9A441]/50 text-[#1D1915]'
                          : 'bg-[#FFFDF8]/60 border-[#D8CCB6] text-[#52483E] hover:bg-[#FFFDF8]'
                      }`}
                    >
                      <SuitIcon suit={s} size={16} />
                      <span>{SUIT_NAMES[s]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Visual Card Lineup for Trump */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#7A5110]">
                  <span>
                    À L'ATOUT ({SUIT_NAMES[explorerTrump].toUpperCase()}) — Du n°1 (le plus fort) au n°8 :
                  </span>
                  <span>Total = 62 points</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[...TRUMP_ORDER].reverse().map((rank) => (
                    <PlayingCard
                      key={`trump-${rank}`}
                      card={{ id: `${rank}-${explorerTrump}`, suit: explorerTrump, rank }}
                      trumpSuit={explorerTrump}
                      showHelperBadges
                      size="md"
                    />
                  ))}
                </div>
              </div>

              {/* Live Visual Card Lineup for Non-Trump */}
              {(() => {
                const normalSuit: Suit = explorerTrump === 'spades' ? 'clubs' : 'spades';
                return (
                  <div className="space-y-2 pt-3 border-t border-[#E4DAC6]">
                    <div className="flex items-center justify-between text-xs font-bold text-[#3F372E]">
                      <span>
                        COULEUR NORMALE (EX. {SUIT_NAMES[normalSuit].toUpperCase()}) — Attention : le 10 bat le Roi, la Dame et le Valet !
                      </span>
                      <span>Total = 30 points</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[...NON_TRUMP_ORDER].reverse().map((rank) => (
                        <PlayingCard
                          key={`norm-${rank}`}
                          card={{ id: `${rank}-${normalSuit}`, suit: normalSuit, rank }}
                          trumpSuit={explorerTrump}
                          showHelperBadges
                          size="md"
                        />
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Quick 3-Duel Practice */}
            <div className="space-y-4">
              <h3 className="font-display text-lg font-bold text-[#1D1915]">
                Mini-entraînement : Qui remporte le pli ? (Atout = Cœur)
              </h3>

              <div className="grid md:grid-cols-3 gap-4">
                {[
                  {
                    id: 1,
                    question: "Cœur (Atout) demandé : Lucas joue l'As de Cœur, vous jouez le 9 de Cœur.",
                    options: [
                      { key: 'as', label: "L'As de Cœur" },
                      { key: '9', label: 'Le 9 de Cœur (14 pts)' },
                    ],
                    correct: '9',
                    explain: "Exact ! À l'atout, le Valet (n°1) et le 9 (n°2) battent l'As (n°3).",
                  },
                  {
                    id: 2,
                    question: 'Pique (hors atout) demandé : Lucas joue le Roi de Pique, vous jouez le 10 de Pique.',
                    options: [
                      { key: '10', label: 'Le 10 de Pique (10 pts)' },
                      { key: 'roi', label: 'Le Roi de Pique (4 pts)' },
                    ],
                    correct: '10',
                    explain: "Bravo ! À la Belote, le 10 est juste derrière l'As : il bat toujours le Roi, la Dame et le Valet.",
                  },
                  {
                    id: 3,
                    question: "Pique demandé : Lucas joue l'As de Pique, Chloé n'a plus de Pique et coupe du 7 de Cœur.",
                    options: [
                      { key: 'as', label: "L'As de Pique" },
                      { key: '7coeur', label: 'Le 7 de Cœur (Atout)' },
                    ],
                    correct: '7coeur',
                    explain: "Parfait ! Même le plus petit des atouts (le 7) bat l'As d'une autre couleur lorsqu'on coupe.",
                  },
                ].map((q) => {
                  const chosen = duelAnswers[q.id];
                  const isRight = chosen === q.correct;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4 flex flex-col justify-between gap-3 text-sm"
                    >
                      <p className="font-medium text-[#1D1915]">{q.question}</p>
                      <div className="space-y-1.5">
                        {q.options.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() =>
                              setDuelAnswers((prev) => ({ ...prev, [q.id]: opt.key }))
                            }
                            className={`w-full text-left px-3 py-2 rounded-lg border font-medium text-xs cursor-pointer ${
                              chosen === opt.key
                                ? opt.key === q.correct
                                  ? 'bg-[#163F2C] text-[#FFFDF8] border-[#163F2C]'
                                  : 'bg-[#B4232A] text-[#FFFDF8] border-[#B4232A]'
                                : 'bg-[#FFFDF8] hover:bg-[#EFE7D6] border-[#D8CCB6]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      {chosen && (
                        <p
                          className={`text-xs font-medium ${
                            isRight ? 'text-[#163F2C]' : 'text-[#B4232A]'
                          }`}
                        >
                          {isRight ? q.explain : 'Regardez le classement ci-dessus et réessayez !'}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EAE1CE]">
              {onOpenMentalDrills && (
                <button
                  type="button"
                  onClick={onOpenMentalDrills}
                  className="px-4 py-3 rounded-xl border border-[#C9963B] bg-[#FFFBF0] hover:bg-[#F5E8C8] text-[#7A5110] font-semibold text-sm cursor-pointer"
                >
                  S'entraîner au mini-jeu « Valeurs & Tri rapide »
                </button>
              )}
              <button
                type="button"
                onClick={() => goNextLesson(2)}
                className="px-5 py-3 rounded-xl bg-[#163F2C] hover:bg-[#1E523A] text-[#FFFDF8] font-semibold text-sm flex items-center gap-2 cursor-pointer ml-auto"
              >
                Valider et apprendre à Prendre ou Passer
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* LESSON 3: PRENDRE OU PASSER */}
        {activeLesson === 3 && (
          <div className="space-y-6">
            <div className="border-b border-[#EAE1CE] pb-4">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D1915]">
                Prendre ou Passer : Savoir Évaluer ses 5 Premières Cartes
              </h1>
              <p className="mt-2 text-[#52483E] max-w-2xl leading-relaxed">
                Au début d'une donne, personne n'a encore ses 8 cartes ! Vous recevez <strong>5 cartes</strong>, et une 6e carte est posée face visible au milieu : <strong>la Retourne</strong>.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4 space-y-2">
                <h3 className="font-bold text-[#1D1915]">
                  1er Tour : Accepter la couleur de la Retourne
                </h3>
                <p className="text-[#4E4439]">
                  Chacun parle à son tour. Si quelqu'un dit <strong>« Je prends »</strong>, la couleur de la Retourne devient l'Atout, il ramasse cette carte dans sa main (+ 2 cartes du paquet, et 3 pour les autres).
                </p>
              </div>
              <div className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4 space-y-2">
                <h3 className="font-bold text-[#1D1915]">
                  2e Tour : Choisir une autre couleur (ou redistribuer)
                </h3>
                <p className="text-[#4E4439]">
                  Si les 4 joueurs ont dit « Passe » au 1er tour, on refait un tour où l'on peut <strong>imposer l'une des 3 autres couleurs</strong> comme Atout (et ramasser quand même la Retourne !). Si tout le monde repasse, on redistribue.
                </p>
              </div>
            </div>

            {/* Golden Rules for Beginners */}
            <div className="rounded-xl border border-[#C9963B] bg-[#FFFBF0] p-4 text-sm space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#7A5110]">
                <Sparkles className="w-4 h-4" />
                <span>Le repère simple pour savoir quand Prendre :</span>
              </div>
              <ul className="space-y-1 text-[#4E4439]">
                <li>
                  • <strong>Feu vert immédiat :</strong> vous aurez au moins <strong>3 atouts dont le Valet et le 9</strong> (les deux cartes imprenables = 34 points garantis !).
                </li>
                <li>
                  • <strong>Bonne prise :</strong> vous aurez le <strong>Valet + 2 autres atouts + 1 As</strong> à côté, ou <strong>4 atouts avec le 9 + 1 As</strong>.
                </li>
                <li>
                  • <strong>Passez sans hésiter :</strong> si vous n'avez ni le Valet ni le 9 d'atout, ou seulement 2 petits atouts isolés. Prendre trop léger fait tomber « Dedans » (162 pts offerts à l'adversaire).
                </li>
              </ul>
            </div>

            {/* Interactive Bidding Exercise */}
            <div className="space-y-4">
              <h3 className="font-display text-lg font-bold text-[#1D1915]">
                À vous de juger ces 2 mains au 1er tour :
              </h3>

              {[
                {
                  id: 1,
                  retourne: { id: 'J-spades', suit: 'spades' as Suit, rank: 'J' as const },
                  hand: [
                    { id: '9-spades', suit: 'spades' as Suit, rank: '9' as const },
                    { id: 'K-spades', suit: 'spades' as Suit, rank: 'K' as const },
                    { id: 'A-hearts', suit: 'hearts' as Suit, rank: 'A' as const },
                    { id: '10-hearts', suit: 'hearts' as Suit, rank: '10' as const },
                    { id: '8-clubs', suit: 'clubs' as Suit, rank: '8' as const },
                  ],
                  correct: 'take',
                  feedback:
                    'Il faut PRENDRE absolument ! En ramassant le Valet de Pique retourné, vous formez Valet + 9 + Roi de Pique (38 pts d’atout maîtres) + As et 10 de Cœur (21 pts maîtres).',
                },
                {
                  id: 2,
                  retourne: { id: '8-diamonds', suit: 'diamonds' as Suit, rank: '8' as const },
                  hand: [
                    { id: 'Q-diamonds', suit: 'diamonds' as Suit, rank: 'Q' as const },
                    { id: '7-spades', suit: 'spades' as Suit, rank: '7' as const },
                    { id: '9-spades', suit: 'spades' as Suit, rank: '9' as const },
                    { id: 'J-clubs', suit: 'clubs' as Suit, rank: 'J' as const },
                    { id: 'K-hearts', suit: 'hearts' as Suit, rank: 'K' as const },
                  ],
                  correct: 'pass',
                  feedback:
                    'Il faut PASSER ! Avec la retourne, vous n’auriez que Dame et 8 de Carreau sans Valet, ni 9, ni aucun As. Prendre ici vous mettrait presque sûrement Dedans.',
                },
              ].map((caseItem) => {
                const chosen = bidAnswers[caseItem.id];
                const isCorrect = chosen === caseItem.correct;
                return (
                  <div
                    key={caseItem.id}
                    className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4 space-y-4"
                  >
                    <div className="flex flex-wrap items-center gap-6">
                      <div>
                        <div className="text-xs font-bold text-[#7A5110] mb-1.5">
                          Retourne au centre :
                        </div>
                        <PlayingCard
                          card={caseItem.retourne}
                          trumpSuit={caseItem.retourne.suit}
                          showHelperBadges
                          size="sm"
                        />
                      </div>

                      <div className="flex-1 min-w-[240px]">
                        <div className="text-xs font-bold text-[#1D1915] mb-1.5">
                          Vos 5 cartes en main :
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {caseItem.hand.map((c) => (
                            <PlayingCard
                              key={c.id}
                              card={c}
                              trumpSuit={caseItem.retourne.suit}
                              showHelperBadges
                              size="sm"
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setBidAnswers((p) => ({ ...p, [caseItem.id]: 'take' }))
                          }
                          className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            chosen === 'take'
                              ? caseItem.correct === 'take'
                                ? 'bg-[#163F2C] text-[#FFFDF8] border-[#163F2C]'
                                : 'bg-[#B4232A] text-[#FFFDF8] border-[#B4232A]'
                              : 'bg-[#FFFDF8] hover:bg-[#EFE7D6] border-[#D8CCB6]'
                          }`}
                        >
                          Je prends à {SUIT_NAMES[caseItem.retourne.suit]}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setBidAnswers((p) => ({ ...p, [caseItem.id]: 'pass' }))
                          }
                          className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            chosen === 'pass'
                              ? caseItem.correct === 'pass'
                                ? 'bg-[#163F2C] text-[#FFFDF8] border-[#163F2C]'
                                : 'bg-[#B4232A] text-[#FFFDF8] border-[#B4232A]'
                              : 'bg-[#FFFDF8] hover:bg-[#EFE7D6] border-[#D8CCB6]'
                          }`}
                        >
                          Je passe
                        </button>
                      </div>
                    </div>

                    {chosen && (
                      <div
                        className={`text-xs font-medium px-3 py-2 rounded-lg border ${
                          isCorrect
                            ? 'bg-[#EFF5F1] border-[#163F2C]/30 text-[#163F2C]'
                            : 'bg-[#FDF2F2] border-[#B4232A]/30 text-[#B4232A]'
                        }`}
                      >
                        {isCorrect ? 'Exact ! ' : 'Attention : '}
                        {caseItem.feedback}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-4 border-t border-[#EAE1CE]">
              <button
                type="button"
                onClick={() => goNextLesson(3)}
                className="px-5 py-3 rounded-xl bg-[#163F2C] hover:bg-[#1E523A] text-[#FFFDF8] font-semibold text-sm flex items-center gap-2 cursor-pointer"
              >
                Valider et pratiquer les règles de pose
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* LESSON 4: RULES OF PLAY + 2 INTERACTIVE TRICK PUZZLES */}
        {activeLesson === 4 && (
          <div className="space-y-6">
            <div className="border-b border-[#EAE1CE] pb-4">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D1915]">
                Poser une Carte : Fournir, Monter, Couper ou Charger
              </h1>
              <p className="mt-2 text-[#52483E] max-w-2xl leading-relaxed">
                Le premier joueur d'un pli choisit librement la couleur demandée. Les 3 joueurs suivants obéissent à <strong>une logique limpide en 3 cas</strong> :
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <div className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4">
                <div className="font-bold text-[#163F2C] mb-1">
                  Cas A — J'ai la couleur demandée
                </div>
                <p className="text-[#4E4439]">
                  Je fournis cette couleur. Hors atout, je peux jouer plus petit même si j'ai plus fort. <strong>À l'Atout uniquement, il est obligatoire de monter</strong> (battre l'atout déjà posé) si je le peux.
                </p>
              </div>
              <div className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4">
                <div className="font-bold text-[#163F2C] mb-1">
                  Cas B — Je n'en ai pas & Partenaire maître
                </div>
                <p className="text-[#4E4439]">
                  Si mon partenaire détient provisoirement la meilleure carte du pli, <strong>aucune obligation de couper !</strong> J'en profite pour lui <strong>charger</strong> un 10 (+10 pts) ou jeter une petite carte.
                </p>
              </div>
              <div className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4">
                <div className="font-bold text-[#B4232A] mb-1">
                  Cas C — Je n'en ai pas & Adversaire maître
                </div>
                <p className="text-[#4E4439]">
                  Si l'adversaire mène le pli et que j'ai de l'atout, <strong>obligation de couper</strong> (et de <strong>surcouper</strong> si un adversaire a déjà coupé et que j'ai un atout supérieur).
                </p>
              </div>
            </div>

            {/* 2 Interactive Trick Drills */}
            <div className="space-y-5">
              <h3 className="font-display text-lg font-bold text-[#1D1915]">
                Cliquez sur la meilleure carte autorisée dans votre main :
              </h3>

              {[
                {
                  id: 1,
                  title: "Situation 1 — L'atout est Cœur. Lucas (adversaire) entame du 10 de Cœur (atout).",
                  tableCards: [
                    { label: 'Lucas', card: { id: '10-hearts', suit: 'hearts' as Suit, rank: '10' as const } },
                  ],
                  trump: 'hearts' as Suit,
                  hand: [
                    { id: '7-hearts', suit: 'hearts' as Suit, rank: '7' as const },
                    { id: '9-hearts', suit: 'hearts' as Suit, rank: '9' as const },
                    { id: 'A-spades', suit: 'spades' as Suit, rank: 'A' as const },
                  ],
                  correctId: '9-hearts',
                  wrongReasons: {
                    '7-hearts':
                      "Interdit ! À l'atout, vous êtes obligé de MONTER au-dessus du 10 de Cœur puisque vous possédez le 9 de Cœur (n°2 d'atout).",
                    'A-spades':
                      'Interdit ! Le Cœur est demandé et vous avez encore du Cœur en main : vous devez fournir.',
                  } as Record<string, string>,
                  rightReason:
                    "Parfait ! À l'atout, il est obligatoire de monter : votre 9 de Cœur (14 pts) dépasse le 10 de Cœur (10 pts).",
                },
                {
                  id: 2,
                  title:
                    "Situation 2 — L'atout est Pique. Lucas joue Roi de Carreau, Camille (votre partenaire) prend la tête avec l'As de Carreau, Chloé joue 7 de Carreau. Vous n'avez plus de Carreau !",
                  tableCards: [
                    { label: 'Lucas', card: { id: 'K-diamonds', suit: 'diamonds' as Suit, rank: 'K' as const } },
                    { label: 'Camille (Partenaire)', card: { id: 'A-diamonds', suit: 'diamonds' as Suit, rank: 'A' as const } },
                    { label: 'Chloé', card: { id: '7-diamonds', suit: 'diamonds' as Suit, rank: '7' as const } },
                  ],
                  trump: 'spades' as Suit,
                  hand: [
                    { id: '9-spades', suit: 'spades' as Suit, rank: '9' as const },
                    { id: '10-clubs', suit: 'clubs' as Suit, rank: '10' as const },
                    { id: '7-hearts', suit: 'hearts' as Suit, rank: '7' as const },
                  ],
                  correctId: '10-clubs',
                  wrongReasons: {
                    '9-spades':
                      "C'est légal, mais quel gâchis ! Camille gagne déjà le pli avec son As de Carreau : ne gaspillez pas votre 9 d'atout sur votre propre partenaire !",
                    '7-hearts':
                      "C'est légal (0 pt), mais vous pouvez faire beaucoup mieux : puisque vous êtes le dernier à jouer et que Camille gagne le pli, « chargez » votre 10 de Trèfle (+10 pts) !",
                  } as Record<string, string>,
                  rightReason:
                    'Coup de maître ! Votre partenaire Camille est maîtresse et personne ne parle après vous : vous « chargez » votre 10 de Trèfle pour mettre +10 points gratuits dans votre camp tout en gardant votre 9 d’atout !',
                },
              ].map((drill) => {
                const picked = puzzleAnswers[drill.id];
                const isRight = picked === drill.correctId;
                return (
                  <div
                    key={drill.id}
                    className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-5 space-y-4"
                  >
                    <div className="text-sm font-bold text-[#1D1915]">{drill.title}</div>

                    <div className="flex flex-wrap items-center gap-6">
                      <div className="felt-table rounded-xl px-4 py-3 flex items-center gap-3">
                        {drill.tableCards.map((tc) => (
                          <div key={tc.card.id} className="text-center">
                            <div className="text-[10px] text-[#DCEAE2] mb-1">{tc.label}</div>
                            <PlayingCard
                              card={tc.card}
                              trumpSuit={drill.trump}
                              size="sm"
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <div className="text-xs font-bold text-[#52483E] mb-2">
                          Cliquez sur votre carte à poser :
                        </div>
                        <div className="flex gap-2.5">
                          {drill.hand.map((c) => (
                            <PlayingCard
                              key={c.id}
                              card={c}
                              trumpSuit={drill.trump}
                              showHelperBadges
                              playable
                              selected={picked === c.id}
                              onClick={() =>
                                setPuzzleAnswers((p) => ({ ...p, [drill.id]: c.id }))
                              }
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {picked && (
                      <div
                        className={`text-xs font-medium px-3.5 py-2.5 rounded-lg border ${
                          isRight
                            ? 'bg-[#EFF5F1] border-[#163F2C]/30 text-[#163F2C]'
                            : 'bg-[#FFF5E5] border-[#B07D2B]/40 text-[#7A5110]'
                        }`}
                      >
                        {isRight ? drill.rightReason : drill.wrongReasons[picked]}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-4 border-t border-[#EAE1CE]">
              <button
                type="button"
                onClick={() => goNextLesson(4)}
                className="px-5 py-3 rounded-xl bg-[#163F2C] hover:bg-[#1E523A] text-[#FFFDF8] font-semibold text-sm flex items-center gap-2 cursor-pointer"
              >
                Dernière étape : Compter les 162 points
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* LESSON 5: SCORING, BELOTE-REBELOTE, DEDANS & LAUNCH */}
        {activeLesson === 5 && (
          <div className="space-y-6">
            <div className="border-b border-[#EAE1CE] pb-4">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1D1915]">
                Compter les Points, Belote-Rebelote & Dix de Der
              </h1>
              <p className="mt-2 text-[#52483E] max-w-2xl leading-relaxed">
                À la fin des 8 plis, chaque équipe retourne ses plis gagnés et additionne les points de ses cartes. Voici comment on tranche une manche en 10 secondes :
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm tabular-nums">
              <div className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4">
                <div className="text-2xl font-display font-bold text-[#163F2C]">162 pts</div>
                <div className="font-bold text-[#1D1915] mt-1">Total de chaque donne</div>
                <p className="text-xs text-[#52483E] mt-1">
                  62 pts d'atout + (3 × 30 pts) dans les autres couleurs + <strong>10 pts pour le dernier pli (« Dix de Der »)</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-[#C9963B] bg-[#FFFBF0] p-4">
                <div className="text-2xl font-display font-bold text-[#7A5110]">82 pts</div>
                <div className="font-bold text-[#1D1915] mt-1">Seuil du Contrat</div>
                <p className="text-xs text-[#52483E] mt-1">
                  L'équipe qui a pris doit faire plus de la moitié (82 contre 80). À 81-81, il y a <strong>Litige</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4">
                <div className="text-2xl font-display font-bold text-[#163F2C]">+20 pts</div>
                <div className="font-bold text-[#1D1915] mt-1">Belote & Rebelote</div>
                <p className="text-xs text-[#52483E] mt-1">
                  Un même joueur possède <strong>Roi + Dame d'Atout</strong>. Il annonce « Belote » puis « Rebelote » en les jouant. Toujours acquis !
                </p>
              </div>

              <div className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-4">
                <div className="text-2xl font-display font-bold text-[#B4232A]">Dedans !</div>
                <div className="font-bold text-[#1D1915] mt-1">Chute du preneur</div>
                <p className="text-xs text-[#52483E] mt-1">
                  Si le preneur n'atteint pas son contrat, il marque <strong>0 pt</strong> (hors Belote) et la défense rafle les <strong>162 pts</strong> !
                </p>
              </div>
            </div>

            {/* Final Quick Check */}
            <div className="rounded-xl border border-[#D8CCB6] bg-[#FAF6ED] p-5 space-y-3 text-sm">
              <div className="flex items-center gap-2 font-bold text-[#1D1915]">
                <HelpCircle className="w-4 h-4 text-[#163F2C]" />
                <span>
                  Vérification finale : Vous avez pris à Trèfle. À la fin des 8 plis, votre équipe totalise 76 points (Dix de Der inclus), sans Belote-Rebelote. Combien marquez-vous ?
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: '76', label: 'Nous marquons 76 pts et eux 86 pts' },
                  { key: '0', label: '0 pt pour nous (Dedans !) et 162 pts pour les adversaires' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setScoreQuizAnswer(opt.key)}
                    className={`px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      scoreQuizAnswer === opt.key
                        ? opt.key === '0'
                          ? 'bg-[#163F2C] text-[#FFFDF8] border-[#163F2C]'
                          : 'bg-[#B4232A] text-[#FFFDF8] border-[#B4232A]'
                        : 'bg-[#FFFDF8] hover:bg-[#EFE7D6] border-[#D8CCB6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {scoreQuizAnswer && (
                <p
                  className={`text-xs font-medium ${
                    scoreQuizAnswer === '0' ? 'text-[#163F2C]' : 'text-[#B4232A]'
                  }`}
                >
                  {scoreQuizAnswer === '0'
                    ? 'Exactement ! Avec 76 points (< 82), votre équipe est « Dedans » : les adversaires encaissent la totalité des 162 points. Vous connaissez maintenant toutes les règles de la Belote !'
                    : 'Non : quand le camp qui a pris fait moins de 82 points, il tombe « Dedans » et ne marque aucun point de pli !'}
                </p>
              )}
            </div>

            <div className="rounded-2xl felt-table p-6 text-[#FFFDF8] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-bold">
                  Prêt pour votre première partie guidée ?
                </h3>
                <p className="text-sm text-[#DCEAE2] mt-1 max-w-xl">
                  Sur la table d'entraînement, le <strong>Coach en direct</strong> vous explique chaque enchère, illumine vos cartes légales, affiche leurs points et vous permet même d'annuler un pli pour tester une autre stratégie.
                </p>
              </div>
              <button
                type="button"
                onClick={() => goNextLesson(5)}
                className="shrink-0 px-6 py-3.5 rounded-xl bg-[#D9A441] hover:bg-[#E5B454] text-[#1D1915] font-bold text-sm flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <Play className="w-4 h-4" />
                Jouer avec le Coach contre 3 bots
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
