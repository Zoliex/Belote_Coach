import React, { useEffect, useState } from 'react';
import { BookOpen, Brain, GraduationCap, Play } from 'lucide-react';
import { AcademyView } from './components/AcademyView';
import { GameTableView } from './components/GameTableView';
import { MentalDrillView } from './components/MentalDrillView';
import { CheatSheetModal } from './components/CheatSheetModal';
import { SuitIcon } from './components/SuitIcon';

type ActiveTab = 'academy' | 'drills' | 'table';

const STORAGE_KEY = 'belote_atelier_completed_lessons_v1';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('academy');
  const [cheatSheetOpen, setCheatSheetOpen] = useState<boolean>(false);
  const [completedLessons, setCompletedLessons] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedLessons));
    } catch {
      // ignore storage errors
    }
  }, [completedLessons]);

  const handleCompleteLesson = (lessonId: number) => {
    setCompletedLessons((prev) =>
      prev.includes(lessonId) ? prev : [...prev, lessonId]
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F2E7] text-[#1D1915]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#FAF6ED]/95 backdrop-blur-xs border-b border-[#DFD4BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo / Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#163F2C] border border-[#D9A441]/50 flex items-center justify-center shadow-xs">
              <div className="grid grid-cols-2 gap-0.5">
                <SuitIcon suit="hearts" size={11} className="text-[#F26B70]" />
                <SuitIcon suit="spades" size={11} className="text-[#FFFDF8]" />
                <SuitIcon suit="clubs" size={11} className="text-[#FFFDF8]" />
                <SuitIcon suit="diamonds" size={11} className="text-[#F8DF95]" />
              </div>
            </div>
            <div>
              <span className="font-display font-bold text-lg text-[#1D1915] leading-none block">
                L'Atelier de la Belote
              </span>
              <span className="text-[11px] text-[#665A4D] hidden sm:block">
                Apprendre la Belote classique en 1 heure & s'entraîner
              </span>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Navigation principale">
            <button
              type="button"
              onClick={() => setActiveTab('academy')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                activeTab === 'academy'
                  ? 'bg-[#163F2C] text-[#FFFDF8]'
                  : 'bg-[#EFE7D6] hover:bg-[#E4D9C2] text-[#3F372E]'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Apprendre (1h)</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] tabular-nums ${
                  activeTab === 'academy'
                    ? 'bg-[#D9A441] text-[#1D1915] font-bold'
                    : 'bg-[#FFFDF8] text-[#52483E]'
                }`}
              >
                {completedLessons.length}/5
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('drills')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                activeTab === 'drills'
                  ? 'bg-[#163F2C] text-[#FFFDF8]'
                  : 'bg-[#EFE7D6] hover:bg-[#E4D9C2] text-[#3F372E]'
              }`}
            >
              <Brain className="w-4 h-4" />
              <span>Valeurs & Tri</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('table')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                activeTab === 'table'
                  ? 'bg-[#163F2C] text-[#FFFDF8]'
                  : 'bg-[#EFE7D6] hover:bg-[#E4D9C2] text-[#3F372E]'
              }`}
            >
              <Play className="w-4 h-4" />
              <span>Jouer vs 3 Bots</span>
            </button>

            <button
              type="button"
              onClick={() => setCheatSheetOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-[#C9963B] bg-[#FFFBF0] hover:bg-[#F5E8C8] text-[#7A5110] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span className="hidden md:inline">Aide-Mémoire</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1">
        {activeTab === 'academy' ? (
          <AcademyView
            completedLessons={completedLessons}
            onCompleteLesson={handleCompleteLesson}
            onStartGuidedGame={() => setActiveTab('table')}
            onOpenMentalDrills={() => setActiveTab('drills')}
          />
        ) : activeTab === 'drills' ? (
          <MentalDrillView />
        ) : (
          <GameTableView />
        )}
      </div>

      {/* Persistent Quick Reference Modal */}
      <CheatSheetModal
        open={cheatSheetOpen}
        onClose={() => setCheatSheetOpen(false)}
      />
    </div>
  );
};

export default App;
