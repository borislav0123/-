import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Bell,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/content';
import { getQuizRank } from '../utils/rank';

interface AnswerRecord {
  questionId: string;
  chosen: 'open' | 'swipe';
  correct: boolean;
}

export function QuizGameSection() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [selectedAction, setSelectedAction] = useState<'open' | 'swipe' | null>(null);
  const [isFinished, setIsFinished] = useState(false);

  const currentQuestion = QUIZ_QUESTIONS[currentIndex];
  const score = answers.filter((a) => a.correct).length;

  const handleAnswer = (action: 'open' | 'swipe') => {
    if (selectedAction !== null || isFinished) return;
    const isCorrect = action === currentQuestion.correctAction;
    setSelectedAction(action);
    setAnswers((prev) => [
      ...prev,
      { questionId: currentQuestion.id, chosen: action, correct: isCorrect },
    ]);
  };

  const handleNext = () => {
    if (currentIndex < QUIZ_QUESTIONS.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAction(null);
    } else {
      setIsFinished(true);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setAnswers([]);
    setSelectedAction(null);
    setIsFinished(false);
  };

  const isCurrentCorrect =
    selectedAction !== null && selectedAction === currentQuestion.correctAction;

  const accuracyPercent = Math.round((score / QUIZ_QUESTIONS.length) * 100);
  const rankInfo = getQuizRank(score);

  return (
    <section aria-label="Игра: Отвори или Свайпни?" className="mx-auto max-w-2xl">
      <div className="rounded-2xl bg-[#121216] p-6 ring-1 ring-white/[0.08] sm:p-8">
        {!isFinished ? (
          <div>
            {/* Top Progress Row */}
            <div className="flex items-center justify-between gap-4">
              <span
                data-testid="quiz-progress-label"
                className="font-mono text-sm font-medium tabular-nums text-[#A1A1AA]"
              >
                Въпрос {currentIndex + 1} от {QUIZ_QUESTIONS.length}
              </span>
              <span
                data-testid="quiz-live-score"
                className="font-mono text-sm font-semibold tabular-nums text-[#F4F4F5]"
              >
                Резултат: {score} / {answers.length}
              </span>
            </div>

            {/* Clean Neutral Brand Progress Bar (#3B82F6) */}
            <div
              className="mt-3 grid grid-cols-6 gap-2"
              role="progressbar"
              aria-valuenow={currentIndex + 1}
              aria-valuemin={1}
              aria-valuemax={QUIZ_QUESTIONS.length}
              aria-label="Напредък в играта"
            >
              {QUIZ_QUESTIONS.map((q, idx) => {
                const isCompleted = idx < answers.length;
                const isCurrent = idx === currentIndex;
                const barColor = isCompleted
                  ? 'bg-[#3B82F6]'
                  : isCurrent
                    ? 'bg-[#3B82F6]/65'
                    : 'bg-white/[0.08]';
                return (
                  <div
                    key={q.id}
                    className={`h-1.5 rounded-full transition-colors duration-200 ${barColor}`}
                  />
                );
              })}
            </div>

            {/* Neutral Smartphone-Style Notification Card (#18181B) */}
            <div className="mt-7 rounded-2xl bg-[#18181B] p-6 ring-1 ring-white/[0.08]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-[#D4D4D8]">
                    <Bell className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#F4F4F5]">
                      {currentQuestion.appName}
                    </p>
                    <p className="text-xs text-[#A1A1AA]">{currentQuestion.appCategory}</p>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#A1A1AA]">
                  {currentQuestion.timeAgo}
                </span>
              </div>

              <div className="mt-5">
                <h2 className="text-lg font-bold text-[#F4F4F5] sm:text-xl">
                  {currentQuestion.title}
                </h2>
                <p className="mt-2.5 text-base leading-relaxed text-[#D4D4D8]">
                  {currentQuestion.message}
                </p>
              </div>
            </div>

            {/* Two Clear Choice Cards (Neutral before click, subtle emerald/rose icons & hover borders) */}
            <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={selectedAction !== null}
                onClick={() => handleAnswer('open')}
                className={`flex min-h-14 items-center justify-center gap-2.5 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
                  selectedAction === 'open'
                    ? isCurrentCorrect
                      ? 'border-[#10B981]/50 bg-[#10B981]/12 text-[#34D399]'
                      : 'border-[#F43F5E]/50 bg-[#F43F5E]/12 text-[#FB7185]'
                    : selectedAction !== null
                      ? 'cursor-not-allowed border-white/[0.06] bg-[#18181B]/40 text-zinc-500'
                      : 'border-[#27272A] bg-[#18181B] text-[#F4F4F5] hover:border-emerald-500/60 hover:bg-[#1E1E24]'
                }`}
              >
                <CheckCircle2
                  className={`h-4.5 w-4.5 shrink-0 ${
                    selectedAction === 'open'
                      ? isCurrentCorrect
                        ? 'text-[#10B981]'
                        : 'text-[#F43F5E]'
                      : selectedAction !== null
                        ? 'text-zinc-600'
                        : 'text-[#10B981]'
                  }`}
                  aria-hidden="true"
                />
                <span className="flex flex-col leading-tight">
                  <span className="text-sm font-semibold sm:text-base">Отвори</span>
                  <span
                    className={`text-[11px] font-normal ${
                      selectedAction === 'open' ? 'opacity-85' : 'text-[#A1A1AA]'
                    }`}
                  >
                    Реално важно
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={selectedAction !== null}
                onClick={() => handleAnswer('swipe')}
                className={`flex min-h-14 items-center justify-center gap-2.5 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
                  selectedAction === 'swipe'
                    ? isCurrentCorrect
                      ? 'border-[#10B981]/50 bg-[#10B981]/12 text-[#34D399]'
                      : 'border-[#F43F5E]/50 bg-[#F43F5E]/12 text-[#FB7185]'
                    : selectedAction !== null
                      ? 'cursor-not-allowed border-white/[0.06] bg-[#18181B]/40 text-zinc-500'
                      : 'border-[#27272A] bg-[#18181B] text-[#F4F4F5] hover:border-rose-500/60 hover:bg-[#1E1E24]'
                }`}
              >
                <XCircle
                  className={`h-4.5 w-4.5 shrink-0 ${
                    selectedAction === 'swipe'
                      ? isCurrentCorrect
                        ? 'text-[#10B981]'
                        : 'text-[#F43F5E]'
                      : selectedAction !== null
                        ? 'text-zinc-600'
                        : 'text-[#F43F5E]'
                  }`}
                  aria-hidden="true"
                />
                <span className="flex flex-col leading-tight">
                  <span className="text-sm font-semibold sm:text-base">Свайпни</span>
                  <span
                    className={`text-[11px] font-normal ${
                      selectedAction === 'swipe' ? 'opacity-85' : 'text-[#A1A1AA]'
                    }`}
                  >
                    Капан
                  </span>
                </span>
              </button>
            </div>

            {/* Semantic Feedback Block (Emerald for correct, Rose for wrong) */}
            {selectedAction !== null && (
              <div
                data-testid="quiz-feedback"
                className={`mt-6 rounded-xl border p-5 ${
                  isCurrentCorrect
                    ? 'border-[#10B981]/35 bg-[#10B981]/12'
                    : 'border-[#F43F5E]/35 bg-[#F43F5E]/12'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div
                      className={`flex items-center gap-2 text-sm font-bold ${
                        isCurrentCorrect ? 'text-[#34D399]' : 'text-[#FB7185]'
                      }`}
                    >
                      {isCurrentCorrect ? (
                        <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#10B981]" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4.5 w-4.5 shrink-0 text-[#F43F5E]" aria-hidden="true" />
                      )}
                      <span>
                        {isCurrentCorrect ? 'Вярно!' : 'Капан!'} · {currentQuestion.tacticLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#E4E4E7]">
                      {currentQuestion.explanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                  >
                    <span>
                      {currentIndex < QUIZ_QUESTIONS.length - 1 ? 'Следващо' : 'Виж резултата'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Clean Final Screen */
          <div data-testid="quiz-results" className="py-4 text-center">
            <p className="font-mono text-sm text-[#A1A1AA]">Финален резултат</p>

            <p
              className="mt-3 font-mono text-5xl font-bold tabular-nums"
              style={{ color: rankInfo.accentColor }}
            >
              {score} / {QUIZ_QUESTIONS.length}
            </p>
            <p className="mt-1 font-mono text-sm tabular-nums text-[#A1A1AA]">
              {accuracyPercent}% точност
            </p>

            <h2
              data-testid="quiz-rank-title"
              className="mt-6 text-2xl font-bold text-[#F4F4F5]"
            >
              {rankInfo.title}
            </h2>

            <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-[#A1A1AA]">
              {rankInfo.summary}
            </p>

            <div className="mt-8">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#3B82F6] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#2563EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Играй отново</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
