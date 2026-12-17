import { useState } from 'react';
import { Eye, ScanSearch, Gamepad2, BookOpen } from 'lucide-react';
import { DetectorSection } from './components/DetectorSection';
import { QuizGameSection } from './components/QuizGameSection';
import { FlashcardsSection } from './components/FlashcardsSection';

type TabId = 'detector' | 'game' | 'handbook';

const TABS: Array<{
  id: TabId;
  label: string;
  icon: typeof ScanSearch;
  introTitle: string;
  introDescription: string;
  narrow?: boolean;
}> = [
  {
    id: 'detector',
    label: 'Детектор',
    icon: ScanSearch,
    introTitle: 'Автоматичен анализ на съобщения и линкове',
    introDescription:
      'Постави текста на получено известие или SMS, за да провериш за секунди дали крие фишинг, фалшив линк, FOMO или кликбейт. Системата сама разпознава вида на риска и дава ясна препоръка.',
  },
  {
    id: 'game',
    label: 'Игра',
    icon: Gamepad2,
    introTitle: 'Тренажор: Отвори или Свайпни?',
    introDescription:
      'Тествай колко бързо разпознаваш дигиталните капани в 6 реални студентски сценария. Избери кои нотификации са наистина важни и кои само крадат вниманието ти.',
    narrow: true,
  },
  {
    id: 'handbook',
    label: 'Справочник',
    icon: BookOpen,
    introTitle: 'Бърз гид за психологическите трикове',
    introDescription:
      'Запознай се с 6-те най-чести тактики, с които приложенията и измамниците те карат да кликаш на автопилот. Кликни върху всяка карта, за да я обърнеш и да видиш как да се защитиш.',
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('detector');
  const activeTabConfig = TABS.find((t) => t.id === activeTab) ?? TABS[0];
  const ActiveIntroIcon = activeTabConfig.icon;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#09090B] text-[#F4F4F5]">
      {/* Compact Centered Header + Segmented 3-Tab Navigation */}
      <header className="w-full pt-8 pb-6 sm:pt-11 sm:pb-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-6">
          <div className="flex items-center gap-2 text-sm font-medium text-[#A1A1AA]">
            <Eye className="h-4.5 w-4.5 text-[#3B82F6]" aria-hidden="true" />
            <span>Четящото око • Тренажор за Gen Z</span>
          </div>

          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-4xl">
            Четене на нотификации и push съобщения
          </h1>

          {/* Centered 3-button Segmented Control */}
          <nav
            aria-label="Избор на режим"
            className="mt-7 w-full max-w-md"
          >
            <div
              role="tablist"
              aria-label="Секции на приложението"
              className="grid grid-cols-3 gap-1 rounded-xl bg-[#121216] p-1 ring-1 ring-white/[0.08]"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
                      isActive
                        ? 'bg-[#3B82F6] text-white shadow-sm shadow-[#3B82F6]/20'
                        : 'bg-transparent text-[#A1A1AA] hover:bg-white/[0.04] hover:text-[#F4F4F5]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </header>

      {/* Active Tab Content */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-16 sm:px-6">
        <div
          key={activeTab}
          id={`panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="animate-tab-enter"
        >
          {/* Compact Contextual Intro Block (Info Blue #38BDF8 accent) */}
          <div
            data-testid={`tab-intro-${activeTab}`}
            className={`mb-5 flex items-start gap-3.5 rounded-xl border border-[#38BDF8]/20 bg-[#38BDF8]/[0.05] px-4 py-3.5 sm:px-5 sm:py-4 ${
              activeTabConfig.narrow ? 'mx-auto max-w-2xl' : ''
            }`}
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#38BDF8]/12 text-[#38BDF8] ring-1 ring-[#38BDF8]/25">
              <ActiveIntroIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#F4F4F5] sm:text-base">
                {activeTabConfig.introTitle}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#A1A1AA]">
                {activeTabConfig.introDescription}
              </p>
            </div>
          </div>

          {activeTab === 'detector' && <DetectorSection />}
          {activeTab === 'game' && <QuizGameSection />}
          {activeTab === 'handbook' && <FlashcardsSection />}
        </div>
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="border-t border-white/[0.08] py-6">
        <div className="mx-auto max-w-4xl px-4 text-center text-xs text-[#A1A1AA] sm:px-6">
          Четящото око • Четене на нотификации и push съобщения
        </div>
      </footer>
    </div>
  );
}
