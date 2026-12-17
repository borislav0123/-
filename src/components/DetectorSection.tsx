import { useState, type KeyboardEvent } from 'react';
import {
  ScanSearch,
  ShieldAlert,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Target,
  Info,
  Link2,
  Phone,
} from 'lucide-react';
import {
  analyzeNotificationText,
  CATEGORY_META,
  type AnalysisResult,
  type TextHighlight,
} from '../utils/analyzer';

function getHighlightVisualMeta(hl: TextHighlight): {
  label: string;
  color: string;
  chipClasses: string;
} {
  if (hl.category === 'official_link') {
    return {
      label: 'Официален домейн',
      color: '#34D399',
      chipClasses:
        'bg-[#10B981]/12 text-[#6EE7B7] underline decoration-[#10B981]/75 decoration-2 underline-offset-4',
    };
  }
  if (hl.signalKey === 'shortened_link' || hl.signalKey === 'unknown_link') {
    return {
      label: 'Несигурен линк',
      color: '#FBBF24',
      chipClasses:
        'bg-[#F59E0B]/14 text-[#FDE68A] underline decoration-[#F59E0B]/80 decoration-2 underline-offset-4',
    };
  }
  const meta = CATEGORY_META[hl.category];
  if (meta.severityGroup === 'danger') {
    return {
      label: meta.shortTag,
      color: '#FB7185',
      chipClasses:
        'bg-[#F43F5E]/14 text-[#FDA4AF] underline decoration-[#F43F5E]/80 decoration-2 underline-offset-4',
    };
  }
  return {
    label: meta.shortTag,
    color: '#FBBF24',
    chipClasses:
      'bg-[#F59E0B]/14 text-[#FDE68A] underline decoration-[#F59E0B]/80 decoration-2 underline-offset-4',
  };
}

export function DetectorSection() {
  const [inputText, setInputText] = useState<string>('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [selectedHighlight, setSelectedHighlight] = useState<TextHighlight | null>(null);

  const hasText = inputText.trim().length > 0;

  const handleAnalyze = () => {
    if (!hasText) return;
    const analysis = analyzeNotificationText(inputText);
    setResult(analysis);
    setSelectedHighlight(analysis.highlights[0] ?? null);
  };

  const handleClear = () => {
    setInputText('');
    setResult(null);
    setSelectedHighlight(null);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && hasText) {
      e.preventDefault();
      handleAnalyze();
    }
  };

  const activeHighlight =
    result &&
    selectedHighlight &&
    result.highlights.some(
      (h) => h.start === selectedHighlight.start && h.end === selectedHighlight.end
    )
      ? selectedHighlight
      : result?.highlights[0] ?? null;

  const activeHighlightVisual = activeHighlight ? getHighlightVisualMeta(activeHighlight) : null;

  const riskColor = !result
    ? '#A1A1AA'
    : result.score >= 60
      ? '#F43F5E'
      : result.score >= 26
        ? '#F59E0B'
        : '#10B981';

  const riskTextColor = !result
    ? '#A1A1AA'
    : result.score >= 60
      ? '#FB7185'
      : result.score >= 26
        ? '#FBBF24'
        : '#34D399';

  const primaryMeta = result ? CATEGORY_META[result.primaryCategory] : null;

  const verdictStyle = !result
    ? null
    : result.verdict === 'delete'
      ? {
          color: '#FB7185',
          iconColor: '#F43F5E',
          bg: 'bg-[#F43F5E]/12',
          border: 'border-[#F43F5E]/35',
          Icon: ShieldAlert,
        }
      : result.verdict === 'defer'
        ? {
            color: '#FBBF24',
            iconColor: '#F59E0B',
            bg: 'bg-[#F59E0B]/12',
            border: 'border-[#F59E0B]/35',
            Icon: Clock,
          }
        : {
            color: '#34D399',
            iconColor: '#10B981',
            bg: 'bg-[#10B981]/12',
            border: 'border-[#10B981]/35',
            Icon: ShieldCheck,
          };

  const hasOfficialHighlight = Boolean(
    result?.highlights.some((h) => h.category === 'official_link')
  );
  const hasRiskyHighlights = Boolean(
    result?.highlights.some((h) => h.category !== 'official_link')
  );

  return (
    <section aria-label="Детектор на манипулации" className="space-y-6">
      {/* Clean Focused Input Block */}
      <div className="rounded-2xl bg-[#121216] p-6 ring-1 ring-white/[0.08] sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="detector-textarea"
            className="text-base font-semibold text-[#F4F4F5]"
          >
            Текст на съобщението
          </label>
          <span className="font-mono text-xs tabular-nums text-[#A1A1AA]">
            {inputText.length} знака
          </span>
        </div>

        <textarea
          id="detector-textarea"
          rows={5}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Постави или напиши текста на получената нотификация, SMS или push съобщение..."
          className="mt-3 w-full resize-y rounded-xl border border-[#27272A] bg-[#0D0D11] p-4 text-base leading-relaxed text-[#F4F4F5] placeholder:text-[#71717A] transition-colors focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]/40"
        />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!hasText}
            onClick={handleAnalyze}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
              hasText
                ? 'bg-[#3B82F6] text-white hover:bg-[#2563EB]'
                : 'cursor-not-allowed bg-[#3B82F6]/25 text-zinc-400'
            }`}
          >
            <ScanSearch className="h-4 w-4" aria-hidden="true" />
            <span>Анализирай съобщението</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={!inputText && !result}
            className={`min-h-11 rounded-xl border px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
              inputText || result
                ? 'border-[#2E2E36] bg-[#1F1F24] text-[#D4D4D8] hover:border-[#3F3F46] hover:text-[#F4F4F5]'
                : 'cursor-not-allowed border-[#27272A] bg-[#1F1F24]/40 text-zinc-600'
            }`}
          >
            Изчисти
          </button>
        </div>

        {/* Short helper line shown before analysis */}
        {!result && (
          <p
            data-testid="detector-idle-hint"
            className="mt-5 border-t border-white/[0.08] pt-4 text-sm leading-relaxed text-[#A1A1AA]"
          >
            Системата ще провери автоматично за фишинг, FOMO, кликбейт, фалшиви награди и
            емоционални манипулации.
          </p>
        )}
      </div>

      {/* Structured Report (shown only after clicking Анализирай съобщението) */}
      {result && primaryMeta && verdictStyle && (
        <div
          data-testid="detector-report"
          className="space-y-6 rounded-2xl bg-[#121216] p-6 ring-1 ring-white/[0.08] sm:p-8"
        >
          {/* BLOCK 1: Primary Diagnosis + Risk Index (0–100%) */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
            <div className="md:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    result.riskLevel === 'moderate' && result.primaryCategory === 'phishing'
                      ? 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#FBBF24]'
                      : `${primaryMeta.borderClass} ${primaryMeta.bgClass} ${primaryMeta.textClass}`
                  }`}
                >
                  {result.riskLevel === 'moderate' && result.primaryCategory === 'phishing'
                    ? 'Непотвърден линк'
                    : primaryMeta.shortTag}
                </span>
                {result.secondaryCategories.map((secId) => {
                  const secMeta = CATEGORY_META[secId];
                  return (
                    <span
                      key={secId}
                      className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-[#D4D4D8]"
                    >
                      + {secMeta.shortTag}
                    </span>
                  );
                })}
              </div>

              <h2
                data-testid="detector-diagnosis"
                className="mt-3 text-xl font-bold leading-snug text-[#F4F4F5] sm:text-2xl"
              >
                {result.diagnosisLabel}
              </h2>
            </div>

            {/* Risk Index Meter */}
            <div className="rounded-xl bg-[#0D0D11] p-4 ring-1 ring-white/[0.08] md:col-span-5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-medium text-[#A1A1AA]">Индекс на риск</span>
                <span
                  data-testid="detector-score"
                  className="font-mono text-2xl font-bold tabular-nums"
                  style={{ color: riskTextColor }}
                >
                  {result.score}%
                </span>
              </div>

              <div
                className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]"
                role="meter"
                aria-label="Индекс на риск"
                aria-valuenow={result.score}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full transition-all duration-300 ease-out"
                  style={{
                    width: `${Math.max(4, result.score)}%`,
                    backgroundColor: riskColor,
                  }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-[#A1A1AA]">
                <span className="font-mono">0%</span>
                <span className="font-medium" style={{ color: riskTextColor }}>
                  {result.riskLabel}
                </span>
                <span className="font-mono">100%</span>
              </div>
            </div>
          </div>

          {/* DEDICATED LINK ANALYSIS CARD (shown when at least 1 URL is present) */}
          {result.urlAnalyses.length > 0 && (
            <div
              data-testid="detector-url-card"
              className="border-t border-white/[0.08] pt-6"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F4F5]">
                <Link2 className="h-4 w-4 shrink-0 text-[#3B82F6]" aria-hidden="true" />
                <h3>Анализ на линка</h3>
              </div>

              <div className="mt-3 space-y-4">
                {result.urlAnalyses.map((url, idx) => {
                  const isOfficial = url.status === 'official';
                  const isSpoofed = url.status === 'spoofed';

                  const badgeClasses = isOfficial
                    ? 'border-[#10B981]/35 bg-[#10B981]/12 text-[#34D399]'
                    : isSpoofed
                      ? 'border-[#F43F5E]/35 bg-[#F43F5E]/12 text-[#FB7185]'
                      : 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#FBBF24]';

                  const badgeText = isOfficial
                    ? 'Официален домейн'
                    : isSpoofed
                      ? 'Фалшив / Имитиращ линк'
                      : 'Несигурен / Непотвърден линк';

                  return (
                    <div
                      key={`${url.hostname}-${idx}`}
                      className="space-y-3 rounded-xl bg-[#0D0D11] p-4 ring-1 ring-white/[0.08]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <code className="break-all font-mono text-sm font-medium text-[#F4F4F5]">
                          {url.rawUrl}
                        </code>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${badgeClasses}`}
                        >
                          {badgeText}
                        </span>
                      </div>

                      {/* Official Domain Mandatory Disclaimer (Info Blue #38BDF8) */}
                      {isOfficial && (
                        <div
                          data-testid="official-domain-disclaimer"
                          className="flex items-start gap-2.5 rounded-lg border border-[#38BDF8]/35 bg-[#38BDF8]/10 p-3.5 text-sm leading-relaxed text-[#E4E4E7]"
                        >
                          <ShieldCheck
                            className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#38BDF8]"
                            aria-hidden="true"
                          />
                          <p>
                            Разпознат официален домейн (
                            <span className="font-mono font-semibold text-white">
                              {url.officialMatch?.domain ?? url.hostname}
                            </span>
                            ). Въпреки това провери ръчно изписването на линка и адреса в браузъра,
                            преди да въвеждаш лични данни или пароли.
                          </p>
                        </div>
                      )}

                      {/* Spoofed / Impersonating Domain Details */}
                      {isSpoofed && (
                        <div className="space-y-1.5 text-sm text-[#E4E4E7]">
                          {url.impersonatedBrand && (
                            <p className="font-semibold text-[#FB7185]">
                              Опит за копиране на:{' '}
                              <span className="font-mono">{url.impersonatedBrand.domain}</span> (
                              {url.impersonatedBrand.brandName})
                            </p>
                          )}
                          <p className="leading-relaxed text-[#D4D4D8]">{url.explanation}</p>
                        </div>
                      )}

                      {/* Uncertain / Shortened Link Mandatory Phone Advice (Amber #F59E0B) */}
                      {!isOfficial && !isSpoofed && (
                        <div className="space-y-3">
                          <p className="text-sm leading-relaxed text-[#D4D4D8]">{url.explanation}</p>
                          <div
                            data-testid="uncertain-phone-advice"
                            className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3.5 text-sm leading-relaxed text-[#E4E4E7]"
                          >
                            <Phone
                              className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#F59E0B]"
                              aria-hidden="true"
                            />
                            <p>
                              Не може да се потвърди със сигурност дали съобщението е истинско. Не
                              кликай на линка — за точна информация се свържи директно с оператор
                              по официалния телефонен номер на фирмата (намери номера самостоятелно
                              през Google или официалния им сайт, а не от това съобщение).
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BLOCK 2: What is the specific problem? (Dynamic reasons list) */}
          <div className="border-t border-white/[0.08] pt-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F4F5]">
              <AlertTriangle
                className="h-4 w-4 shrink-0"
                style={{ color: riskColor }}
                aria-hidden="true"
              />
              <h3>Какъв е конкретният проблем?</h3>
            </div>

            <ul
              data-testid="detector-reasons"
              className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#D4D4D8] sm:text-base"
            >
              {result.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: riskColor }}
                  />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* BLOCK 3: Highlighted Text Breakdown */}
          <div className="border-t border-white/[0.08] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#F4F4F5]">Разбор на текста</h3>
              <span className="font-mono text-xs tabular-nums text-[#A1A1AA]">
                {hasRiskyHighlights
                  ? `Открити рискови елементи: ${
                      result.highlights.filter((h) => h.category !== 'official_link').length
                    }`
                  : 'Без рискови думи'}
              </span>
            </div>

            <div
              data-testid="detector-highlighted-text"
              className="mt-3 rounded-xl bg-[#0D0D11] p-5 text-base leading-8 text-[#E4E4E7] ring-1 ring-white/[0.08]"
            >
              {result.segments.map((seg, idx) => {
                if (!seg.highlight) {
                  return <span key={idx}>{seg.text}</span>;
                }
                const visual = getHighlightVisualMeta(seg.highlight);
                const isFocused =
                  activeHighlight?.start === seg.highlight.start &&
                  activeHighlight?.end === seg.highlight.end;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedHighlight(seg.highlight!)}
                    onMouseEnter={() => setSelectedHighlight(seg.highlight!)}
                    title={`${visual.label}: ${seg.highlight.reason}`}
                    className={`mx-0.5 inline rounded-md px-1.5 py-0.5 font-semibold transition-all ${visual.chipClasses} ${
                      isFocused ? 'ring-1 ring-[#F4F4F5]/70' : 'hover:brightness-110'
                    }`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </div>

            {activeHighlight && activeHighlightVisual ? (
              <p className="mt-3 text-sm leading-relaxed text-[#D4D4D8]">
                <span className="font-mono font-semibold text-[#F4F4F5]">
                  „{activeHighlight.text}“
                </span>{' '}
                <span className="text-[#A1A1AA]">—</span>{' '}
                <span className="font-semibold" style={{ color: activeHighlightVisual.color }}>
                  {activeHighlightVisual.label}:
                </span>{' '}
                {activeHighlight.reason}
              </p>
            ) : (
              <p className="mt-3 flex items-center gap-2 text-sm text-[#A1A1AA]">
                <Info className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                <span>Текстът не съдържа маркирани думи-капани или съмнителни линкове.</span>
              </p>
            )}

            {(hasRiskyHighlights || hasOfficialHighlight) && (
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#A1A1AA]">
                {hasRiskyHighlights && (
                  <>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#F43F5E]" aria-hidden="true" />
                      Фишинг / фалшив линк / награда
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#F59E0B]" aria-hidden="true" />
                      Несигурен линк / спешност / FOMO / кликбейт / вина
                    </span>
                  </>
                )}
                {hasOfficialHighlight && (
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#10B981]" aria-hidden="true" />
                    Разпознат официален домейн
                  </span>
                )}
              </div>
            )}
          </div>

          {/* BLOCK 4: What is the sender's real goal? */}
          <div className="rounded-xl border border-white/[0.08] bg-[#0D0D11] p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F4F5]">
              <Target className="h-4 w-4 shrink-0 text-[#3B82F6]" aria-hidden="true" />
              <h3>Каква е истинската цел на изпращача?</h3>
            </div>
            <p
              data-testid="detector-sender-goal"
              className="mt-2 text-base leading-relaxed text-[#D4D4D8]"
            >
              {result.senderGoal}
            </p>
          </div>

          {/* RULE 3: Uncertain cases WITHOUT a link -> Phone verification recommendation (Amber #F59E0B) */}
          {result.showNoLinkPhoneAdvice && (
            <div
              data-testid="nolink-phone-advice"
              className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-4 text-sm leading-relaxed text-[#E4E4E7]"
            >
              <Phone
                className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#F59E0B]"
                aria-hidden="true"
              />
              <p>
                При съмнение за достоверността се свържи директно с оператор на официалния телефон
                на съответната фирма.
              </p>
            </div>
          )}

          {/* BLOCK 5: What should you do? (Final Verdict Card) */}
          <div
            data-testid="detector-verdict"
            className={`rounded-xl border p-5 sm:p-6 ${verdictStyle.border} ${verdictStyle.bg}`}
          >
            <div className="flex items-center gap-2.5">
              <verdictStyle.Icon
                className="h-5 w-5 shrink-0"
                style={{ color: verdictStyle.iconColor }}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-[#D4D4D8]">Какво да направиш?</span>
            </div>

            <p
              className="mt-2 text-lg font-extrabold tracking-tight sm:text-xl"
              style={{ color: verdictStyle.color }}
            >
              {result.verdictCommand}
            </p>

            <p className="mt-2 text-sm leading-relaxed text-[#E4E4E7] sm:text-base">
              {result.verdictAdvice}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
