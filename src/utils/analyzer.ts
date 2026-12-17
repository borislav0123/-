import {
  analyzeUrlsInText,
  type UrlAnalysisItem,
} from './urlAnalyzer';

export type ThreatCategoryId =
  | 'phishing'
  | 'giveaway'
  | 'urgency_fomo'
  | 'clickbait'
  | 'guilt'
  | 'aggressive';

export type DiagnosisCategoryId = ThreatCategoryId | 'safe';

export type VerdictType = 'delete' | 'defer' | 'open';

export interface CategoryMeta {
  id: DiagnosisCategoryId;
  fullTitle: string;
  shortTag: string;
  severityGroup: 'danger' | 'warning' | 'safe';
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  senderGoal: string;
}

export interface TextHighlight {
  start: number;
  end: number;
  text: string;
  category: ThreatCategoryId | 'official_link';
  reason: string;
  weight: number;
  signalKey: string;
}

export interface TextSegment {
  text: string;
  highlight?: TextHighlight;
}

export interface AnalysisResult {
  isEmpty: boolean;
  score: number;
  riskLevel: 'safe' | 'moderate' | 'high';
  riskLabel: string;
  primaryCategory: DiagnosisCategoryId;
  secondaryCategories: ThreatCategoryId[];
  diagnosisLabel: string;
  reasons: string[];
  senderGoal: string;
  highlights: TextHighlight[];
  segments: TextSegment[];
  verdict: VerdictType;
  verdictCommand: string;
  verdictAdvice: string;
  urlAnalyses: UrlAnalysisItem[];
  showNoLinkPhoneAdvice: boolean;
}

export const CATEGORY_META: Record<DiagnosisCategoryId, CategoryMeta> = {
  phishing: {
    id: 'phishing',
    fullTitle: 'Фишинг измама (Кражба на данни / пари)',
    shortTag: 'Фишинг измама',
    severityGroup: 'danger',
    color: '#F43F5E',
    bgClass: 'bg-[#F43F5E]/12',
    textClass: 'text-[#FB7185]',
    borderClass: 'border-[#F43F5E]/35',
    senderGoal:
      'Да те подмами да отвориш фалшив сайт и да въведеш данните на банковата си карта, лични данни или паролата си.',
  },
  giveaway: {
    id: 'giveaway',
    fullTitle: 'Измама с фалшива награда / Печалба',
    shortTag: 'Фалшива награда',
    severityGroup: 'danger',
    color: '#F43F5E',
    bgClass: 'bg-[#F43F5E]/12',
    textClass: 'text-[#FB7185]',
    borderClass: 'border-[#F43F5E]/35',
    senderGoal:
      'Да използва обещание за лесна печалба, за да събере личните ти данни или да те накара да платиш „такса за доставка“.',
  },
  urgency_fomo: {
    id: 'urgency_fomo',
    fullTitle: 'Фалшива спешност и FOMO',
    shortTag: 'Фалшива спешност и FOMO',
    severityGroup: 'warning',
    color: '#F59E0B',
    bgClass: 'bg-[#F59E0B]/12',
    textClass: 'text-[#FBBF24]',
    borderClass: 'border-[#F59E0B]/35',
    senderGoal:
      'Да предизвика импулсивна покупка или прибързан клик, без да ти остави време за спокойно обмисляне.',
  },
  clickbait: {
    id: 'clickbait',
    fullTitle: 'Кликбейт (Информационна кукичка)',
    shortTag: 'Кликбейт',
    severityGroup: 'warning',
    color: '#F59E0B',
    bgClass: 'bg-[#F59E0B]/12',
    textClass: 'text-[#FBBF24]',
    borderClass: 'border-[#F59E0B]/35',
    senderGoal:
      'Да открадне вниманието ти чрез скрита информация и да те накара да отвориш приложението или линка.',
  },
  guilt: {
    id: 'guilt',
    fullTitle: 'Емоционална манипулация / Чувство за вина',
    shortTag: 'Чувство за вина',
    severityGroup: 'warning',
    color: '#F59E0B',
    bgClass: 'bg-[#F59E0B]/12',
    textClass: 'text-[#FBBF24]',
    borderClass: 'border-[#F59E0B]/35',
    senderGoal:
      'Да те накара да се почувстваш виновен или да се страхуваш от загуба на серия, за да се върнеш в приложението.',
  },
  aggressive: {
    id: 'aggressive',
    fullTitle: 'Агресивен тон и натиск',
    shortTag: 'Агресивен тон',
    severityGroup: 'warning',
    color: '#F59E0B',
    bgClass: 'bg-[#F59E0B]/12',
    textClass: 'text-[#FBBF24]',
    borderClass: 'border-[#F59E0B]/35',
    senderGoal:
      'Да прекъсне концентрацията ти с паническо форматиране и да те накара да реагираш на автопилот.',
  },
  safe: {
    id: 'safe',
    fullTitle: 'Безопасно / Информативно съобщение',
    shortTag: 'Безопасно',
    severityGroup: 'safe',
    color: '#10B981',
    bgClass: 'bg-[#10B981]/12',
    textClass: 'text-[#34D399]',
    borderClass: 'border-[#10B981]/35',
    senderGoal:
      'Да ти предаде конкретна практическа информация без опит за измама или психологически натиск.',
  },
};

const CATEGORY_PRIORITY: ThreatCategoryId[] = [
  'phishing',
  'giveaway',
  'urgency_fomo',
  'clickbait',
  'guilt',
  'aggressive',
];

interface DetectionRule {
  pattern: RegExp;
  category: ThreatCategoryId;
  weight: number;
  reason: string;
  signalKey: string;
}

// Note: URLs are analyzed separately via analyzeUrlsInText() so official domains are never penalized.
const DETECTION_RULES: DetectionRule[] = [
  // === 1. PHISHING (Threats, Credentials, Courier Scams) ===
  {
    pattern:
      /(?:профил[аът]*\s+(?:ви|ти)\s+ще\s+бъде\s+(?:изтрит|спрян|блокиран|закрит)|изтекл[аои]?\s+парол[аи]?|подозрителн[аои]?\s+(?:активност|тран[сз]акци[яи]))/gi,
    category: 'phishing',
    weight: 32,
    signalKey: 'account_threat',
    reason: 'Заплаха за сигурността на профила или изтекла парола, целяща прибързана реакция.',
  },
  {
    pattern:
      /(?:(?:блокир[а-яё]*|замраз[а-яё]*|спрян[аои]?)\s+(?:е\s+)?(?:ви\s+|ти\s+)?(?:банков[аои]?\s+|дебитн[аои]?\s+|кредитн[аои]?\s+)?(?:карт[аи]?|сметк[аи]?|акаунт[аът]?|профил[аът]?|достъп[аът]?)|(?:банковат[а]?|дебитнат[а]?|кредитнат[а]?|картат[а]?|сметкат[а]?|акаунт[аът]?|профил[аът]?)\s+(?:ви\s+|ти\s+)?(?:е|са|ще\s+бъде)\s+(?:временно\s+)?(?:блокир[а-яё]*|спрян[аои]?|замраз[а-яё]*))/gi,
    category: 'phishing',
    weight: 34,
    signalKey: 'account_threat',
    reason: 'Заплаха за блокирана карта или сметка — класически сценарий за паника и кражба на данни.',
  },
  {
    pattern:
      /(?:митниц[аи]?|греш(?:ен|на|но|ни)\s+адрес|задържан[аои]?\s+(?:пратк[аи]?|на\s+митниц[аи]?)|недоставена\s+пратк[аи]?|неуспешна\s+доставк[аи]?)/gi,
    category: 'phishing',
    weight: 30,
    signalKey: 'courier_scam',
    reason: 'Популярна куриерска измама за задържана пратка или „грешен адрес“.',
  },
  {
    pattern:
      /(?:потвърд[а-яё]*\s+(?:адрес[аът]?|данн[а-яё]*|карт[аи]?|сметк[аи]?|профил[аът]?|самоличност[та]*|доставк[аи]?)|верифицир[а-яё]*|въвед(?:ете|и)\s+(?:данн[а-яё]*|карт[аи]?|парол[аи]?|пин)|доплат[а-яё]*|доплащ[а-яё]*|(?:плат(?:ете|и)|дължим[аои]?)\s+(?:малка\s+)?такс[аи]?)/gi,
    category: 'phishing',
    weight: 30,
    signalKey: 'data_or_fee_request',
    reason: 'Искане за потвърждаване на лични данни, адрес или доплащане на такса.',
  },
  {
    pattern:
      /(?<![А-Яа-яЁёA-Za-z0-9_])(?:пратк[аи]?|куриер[аите]*|блокир[а-яё]+|потвърд[а-яё]+|такс[аи]?)(?![А-Яа-яЁёA-Za-z0-9_])/gi,
    category: 'phishing',
    weight: 9,
    signalKey: 'phishing_keyword',
    reason: 'Ключова дума, често срещана при фишинг опити (особено в комбинация с подозрителен линк или натиск).',
  },
  {
    pattern:
      /(?<![А-Яа-яЁёA-Za-z0-9_])(?:банк[аови]*|карт[аи]?|сметк[аи]?)(?![А-Яа-яЁёA-Za-z0-9_])/gi,
    category: 'phishing',
    weight: 7,
    signalKey: 'finance_keyword',
    reason: 'Споменаване на банка, карта или сметка — проверявай подателя внимателно.',
  },

  // === 2. GIVEAWAY / FAKE PRIZE SCAM ===
  {
    pattern:
      /(?:безплат(?:ен|на|но|ни)\s+(?:iphone|айфон|телефон|подаръ[кц][аи]?|ваучер[аи]?|лаптоп)|взем(?:и|ете)\s+(?:си\s+)?(?:печалб[аи]?|наград[аи]?|подаръ[кц][аи]?|ваучер[аи]?)|избран[аои]?\s+(?:си|сте|бяхте))/gi,
    category: 'giveaway',
    weight: 36,
    signalKey: 'fake_prize',
    reason: 'Обещание за „безплатна“ скъпа награда или изненадващ избор на победител.',
  },
  {
    pattern:
      /(?<![А-Яа-яЁёA-Za-z0-9_])(?:спечел[а-яё]*|победител[ия]*|наград[аи]?|ваучер[аи]?|подаръ[кц][аи]?|късметли[яи]|печалб[аи]?)(?![А-Яа-яЁёA-Za-z0-9_])/gi,
    category: 'giveaway',
    weight: 24,
    signalKey: 'fake_prize',
    reason: 'Примамка с награда, ваучер или печалба, често използвана за събиране на лични данни.',
  },

  // === 3. FALSE URGENCY & FOMO ===
  {
    pattern:
      /(?:последен\s+шанс|само\s+днес|последн(?:и|а|о)\s+\d*\s*(?:бройк[иа]?|броя|мест[ао]?|минут[иа]?|час[аове]*)|остан(?:а|аха|ават|ат)?\s+(?:само\s+)?\d+|всички\s+вече|кошниц[ата]*\s+(?:ти|ви)\s+(?:изтич[а-яё]*|ще\s+бъде))/gi,
    category: 'urgency_fomo',
    weight: 26,
    signalKey: 'fomo_scarcity',
    reason: 'Изкуствен дефицит (FOMO), който внушава, че ще изпуснеш ограничена оферта.',
  },
  {
    pattern:
      /(?:(?:след|до|само|остават|в\s+рамките\s+на)\s+\d+\s*(?:сек(?:унди)?|мин(?:ути)?|час(?:а|ове)?|ч\.?)|(?<![А-Яа-яЁёA-Za-z0-9_])24\s*часа(?![А-Яа-яЁёA-Za-z0-9_]))/gi,
    category: 'urgency_fomo',
    weight: 22,
    signalKey: 'time_pressure',
    reason: 'Обратен таймер за времеви натиск, който цели прибързано решение.',
  },
  {
    pattern:
      /(?:(?<![А-Яа-яЁёA-Za-z0-9_])(?:изтич[а-яё]*|бърза[ййте]*|не\s+изпуска[ййте]*|веднага|незабавно|спешн[оаи]?)(?![А-Яа-яЁёA-Za-z0-9_])|-\s*(?:[2-9]\d|100)%|до\s+(?:[2-9]\d|100)%\s*(?:отстъпк[аи]?|намалени[ея]?))/gi,
    category: 'urgency_fomo',
    weight: 18,
    signalKey: 'time_pressure',
    reason: 'Дума за спешност или голяма отстъпка, създадена да те накара да действаш на импулс.',
  },
  {
    pattern: /(?<![А-Яа-яЁёA-Za-z0-9_])сега(?![А-Яа-яЁёA-Za-z0-9_])/gi,
    category: 'urgency_fomo',
    weight: 8,
    signalKey: 'mild_urgency',
    reason: 'Насърчава незабавно действие („сега“).',
  },

  // === 4. CLICKBAIT ===
  {
    pattern:
      /(?:някой\s+(?:те\s+)?(?:спомена[а-яё]*|отбеляз[а-яё]*|харес[а-яё]*|погледн[а-яё]*|писа|качи)|виж\s+кой|разбери\s+кой|кликн(?:и|ете)\s+тук|натисн(?:и|ете)\s+тук|няма\s+да\s+повярва[шмте]*|преди\s+да\s+изчезн[еат]*|нещо\s+важно\s+за\s+теб)/gi,
    category: 'clickbait',
    weight: 28,
    signalKey: 'curiosity_gap',
    reason: 'Умишлено скрита информация (информационна кукичка), за да кликнеш от любопитство.',
  },
  {
    pattern:
      /(?<![А-Яа-яЁёA-Za-z0-9_])(?:шок(?:иращ[аои]?)?|скандал[а-яё]*|тайн[аои]?)(?![А-Яа-яЁёA-Za-z0-9_])/gi,
    category: 'clickbait',
    weight: 20,
    signalKey: 'curiosity_gap',
    reason: 'Сензационна кликбейт дума, която преувеличава важността на съдържанието.',
  },
  {
    pattern: /\.{3}/g,
    category: 'clickbait',
    weight: 9,
    signalKey: 'mystery_ellipsis',
    reason: 'Многоточие за създаване на изкуствена мистерия и незатворен въпрос.',
  },

  // === 5. GUILT-TRIPPING / EMOTIONAL MANIPULATION ===
  {
    pattern:
      /(?:разочарова[шмте]*|съсип[ешва-яё]*|губ(?:иш|ите)\s+(?:прогрес[аът]?|напредъ[каът]*|сери[ятаи]*|всичко)|ще\s+загуб(?:иш|ите)\s+(?:сери[ятаи]*|напредъ[каът]*|прогрес[аът]*|всичко)|приятелите\s+ти\s+вече|защо\s+ни\s+изостав[а-яё]*|забрави\s+ни|тъжно\s+ни\s+е|не\s+се\s+отказва[ййте]*)/gi,
    category: 'guilt',
    weight: 28,
    signalKey: 'guilt_pressure',
    reason: 'Емоционален натиск и чувство за вина (dark pattern за задържане на вниманието).',
  },
  {
    pattern:
      /(?:(?<![А-Яа-яЁёA-Za-z0-9_])(?:сери(?:я|ята|и)|streak)(?![А-Яа-яЁёA-Za-z0-9_])|(?:😢|😭|💔|🥺))/giu,
    category: 'guilt',
    weight: 18,
    signalKey: 'streak_trap',
    reason: 'Капан със серия (streak) или тъжно емоджи, експлоатиращо страха от загуба.',
  },

  // === 6. AGGRESSIVE FORMATTING ===
  {
    pattern: /(?:!{2,}|\?{2,}|[!?]{2,})/g,
    category: 'aggressive',
    weight: 13,
    signalKey: 'excessive_punctuation',
    reason: 'Повтарящи се удивителни или въпросителни знаци за предизвикване на паника.',
  },
  {
    pattern: /(?:⚠️|⚠|🚨|🔥|🔴|😱|💰)/gu,
    category: 'aggressive',
    weight: 10,
    signalKey: 'alarm_emoji',
    reason: 'Алармиращо емоджи, целящо мигновено да привлече погледа на заключен екран.',
  },
];

const INSTITUTIONAL_PROBLEM_CLAIM_REGEX =
  /(?:проблем\s+с\s+(?:доставк|пратк|акаунт|профил|сметк|карт|плащан)|изисква\s+(?:проверк|потвържд|действие)|задължени[ея]|неплатен[аои]?\s+фактур|неуспешно\s+плащан)/i;

const NEUTRAL_ACRONYMS = new Set([
  'SMS',
  'СУСИ',
  'УНСС',
  'ТУЕС',
  'НБУ',
  'БАН',
  'БНБ',
  'ДДС',
  'BG',
  'PIN',
  'IBAN',
  'EUR',
  'BGN',
  'FOMO',
  'DHL',
  'OLX',
  'EMAG',
  'BOX',
  'NOW',
]);

function findAllCapsHighlights(
  input: string,
  urlSpans: Array<{ start: number; end: number }>
): {
  highlights: TextHighlight[];
  hasHighCapsRatio: boolean;
} {
  const highlights: TextHighlight[] = [];
  const capsRegex = /(?<![А-Яа-яЁёA-Za-z0-9_])[А-ЯЁA-Z]{4,}(?![А-Яа-яЁёA-Za-z0-9_])/gu;
  let match: RegExpExecArray | null;
  while ((match = capsRegex.exec(input)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    if (urlSpans.some((u) => start < u.end && end > u.start)) continue;
    const word = match[0];
    if (NEUTRAL_ACRONYMS.has(word)) continue;
    highlights.push({
      start,
      end,
      text: word,
      category: 'aggressive',
      weight: 11,
      signalKey: 'caps_lock',
      reason: 'Писането с ГЛАВНИ БУКВИ имитира викане и цели да предизвика стресова реакция.',
    });
  }

  const letters = input.match(/[А-Яа-яЁёA-Za-z]/g) ?? [];
  const upperLetters = input.match(/[А-ЯЁA-Z]/g) ?? [];
  const hasHighCapsRatio =
    letters.length >= 12 && upperLetters.length / letters.length >= 0.35;

  return { highlights, hasHighCapsRatio };
}

function buildDynamicReasons(
  accepted: TextHighlight[],
  urlAnalyses: UrlAnalysisItem[],
  hasHighCapsRatio: boolean,
  isSafe: boolean
): string[] {
  const reasons: string[] = [];

  // URL-specific findings always come first when spoofed or uncertain
  for (const url of urlAnalyses) {
    if (url.status === 'spoofed') {
      if (url.impersonatedBrand) {
        reasons.push(
          `Открит е подправен линк (${url.rawUrl}), който се опитва да имитира официалния сайт на ${url.impersonatedBrand.brandName} (${url.impersonatedBrand.domain}).`
        );
      } else {
        reasons.push(
          `Открит е високорисков линк (${url.rawUrl}) с подозрително разширение в контекст на куриер/банка.`
        );
      }
    } else if (url.status === 'uncertain') {
      if (url.isShortener) {
        reasons.push(
          `Открит е съкратен линк (${url.rawUrl}) — съкратените линкове крият реалната дестинация и често се ползват за прикриване на фалшиви сайтове.`
        );
      } else {
        reasons.push(
          `Открит е непознат / непотвърден домейн (${url.hostname}), който не присъства в списъка с проверени официални сайтове.`
        );
      }
    }
  }

  if (isSafe && reasons.length === 0) {
    return [
      'Не са открити подозрителни линкове, натиск за време или манипулативни формулировки.',
    ];
  }

  const signals = new Set(accepted.map((h) => h.signalKey));

  if (signals.has('data_or_fee_request')) {
    reasons.push(
      'Изисква се потвърждаване на лични данни, адрес или доплащане на такса — класически модел за кражба на банкови карти.'
    );
  }

  if (signals.has('account_threat')) {
    reasons.push(
      'Използвана е заплаха за блокирана карта, сметка или профил, за да се предизвика паника.'
    );
  }

  if (signals.has('courier_scam')) {
    reasons.push(
      'Съобщението имитира проблем с пратка или митница — една от най-честите фишинг схеми в България.'
    );
  }

  if (signals.has('fake_prize')) {
    reasons.push(
      'Обещава се изненадваща награда, ваучер или печалба — типична примамка за събиране на лични данни или такси.'
    );
  }

  if (signals.has('time_pressure') || signals.has('fomo_scarcity')) {
    reasons.push(
      'Съобщението създава изкуствен времеви натиск или недостиг (FOMO), за да действаш без да провериш информацията.'
    );
  }

  if (signals.has('curiosity_gap') || signals.has('mystery_ellipsis')) {
    reasons.push(
      'Умишлено е скрита ключова информация (кликбейт кукичка), за да те подтикне да кликнеш от любопитство.'
    );
  }

  if (signals.has('guilt_pressure') || signals.has('streak_trap')) {
    reasons.push(
      'Използвано е чувство за вина или страх от загуба на серия (streak), за да те върне обратно в приложението.'
    );
  }

  if (
    hasHighCapsRatio ||
    signals.has('caps_lock') ||
    signals.has('excessive_punctuation')
  ) {
    reasons.push(
      'Използвани са ГЛАВНИ БУКВИ или множество удивителни/въпросителни знаци за предизвикване на паника.'
    );
  }

  if (signals.has('alarm_emoji')) {
    reasons.push(
      'Добавени са алармиращи емоджита, които привличат импулсивно вниманието на заключен екран.'
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      'Засечени са единични рискови формулировки, които заслужават внимателна проверка преди действие.'
    );
  }

  return reasons;
}

export function analyzeNotificationText(rawInput: string): AnalysisResult {
  const text = rawInput.trim();

  if (!text) {
    return {
      isEmpty: true,
      score: 0,
      riskLevel: 'safe',
      riskLabel: 'Няма въведен текст',
      primaryCategory: 'safe',
      secondaryCategories: [],
      diagnosisLabel: 'Вид: Безопасно / Информативно съобщение',
      reasons: [],
      senderGoal: CATEGORY_META.safe.senderGoal,
      highlights: [],
      segments: [],
      verdict: 'open',
      verdictCommand: 'МОЖЕШ ДА ОТВОРИШ',
      verdictAdvice: 'Съобщението изглежда информативно, но винаги проверявай подателя.',
      urlAnalyses: [],
      showNoLinkPhoneAdvice: false,
    };
  }

  // Step 1: Intelligent URL extraction & classification
  const urlAnalyses = analyzeUrlsInText(text);
  const urlSpans = urlAnalyses.map((u) => ({ start: u.start, end: u.end }));

  const hasSpoofedUrl = urlAnalyses.some((u) => u.status === 'spoofed');
  const hasUncertainUrl = urlAnalyses.some((u) => u.status === 'uncertain');
  const hasOnlyOfficialUrls =
    urlAnalyses.length > 0 && urlAnalyses.every((u) => u.status === 'official');

  const candidates: TextHighlight[] = [];

  // Add URL highlights directly from intelligent URL analysis
  for (const url of urlAnalyses) {
    if (url.status === 'spoofed') {
      candidates.push({
        start: url.start,
        end: url.end,
        text: url.rawUrl,
        category: 'phishing',
        weight: 56,
        signalKey: 'spoofed_link',
        reason: url.explanation,
      });
    } else if (url.status === 'uncertain') {
      candidates.push({
        start: url.start,
        end: url.end,
        text: url.rawUrl,
        category: url.isShortener ? 'phishing' : 'urgency_fomo',
        weight: url.isShortener ? 32 : 28,
        signalKey: url.isShortener ? 'shortened_link' : 'unknown_link',
        reason: url.explanation,
      });
    } else {
      // Official whitelisted domain: 0 risk weight, clean green recognition badge in breakdown
      candidates.push({
        start: url.start,
        end: url.end,
        text: url.rawUrl,
        category: 'official_link',
        weight: 0,
        signalKey: 'official_link',
        reason: url.explanation,
      });
    }
  }

  // Step 2: Run text-based Bulgarian NLP rules (skipping regions inside already-analyzed URLs)
  for (const rule of DETECTION_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex += 1;
        continue;
      }
      const start = match.index;
      const end = start + match[0].length;
      if (urlSpans.some((u) => start < u.end && end > u.start)) {
        continue;
      }
      candidates.push({
        start,
        end,
        text: match[0],
        category: rule.category,
        reason: rule.reason,
        weight: rule.weight,
        signalKey: rule.signalKey,
      });
    }
  }

  const { highlights: capsHighlights, hasHighCapsRatio } = findAllCapsHighlights(text, urlSpans);
  candidates.push(...capsHighlights);

  // Resolve overlapping spans: URLs & highest weight first
  candidates.sort((a, b) => {
    const aIsUrl =
      a.signalKey === 'spoofed_link' ||
      a.signalKey === 'shortened_link' ||
      a.signalKey === 'unknown_link' ||
      a.signalKey === 'official_link';
    const bIsUrl =
      b.signalKey === 'spoofed_link' ||
      b.signalKey === 'shortened_link' ||
      b.signalKey === 'unknown_link' ||
      b.signalKey === 'official_link';
    if (aIsUrl !== bIsUrl) return aIsUrl ? -1 : 1;
    if (b.weight !== a.weight) return b.weight - a.weight;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: TextHighlight[] = [];
  for (const cand of candidates) {
    const overlaps = accepted.some(
      (existing) => cand.start < existing.end && cand.end > existing.start
    );
    if (!overlaps) {
      accepted.push(cand);
    }
  }

  accepted.sort((a, b) => a.start - b.start);

  // Step 3: Score categories
  const categoryScores: Record<ThreatCategoryId, number> = {
    phishing: 0,
    giveaway: 0,
    urgency_fomo: 0,
    clickbait: 0,
    guilt: 0,
    aggressive: 0,
  };

  for (const item of accepted) {
    if (item.category === 'official_link') continue;
    categoryScores[item.category] += item.weight;
  }

  if (hasHighCapsRatio) {
    categoryScores.aggressive += 14;
  }

  const signals = new Set(accepted.map((h) => h.signalKey));
  const hasStrongTextPhishing =
    signals.has('account_threat') ||
    signals.has('courier_scam') ||
    signals.has('data_or_fee_request');

  // If ONLY official links exist and there are no strong scam/urgency cues, neutral courier/bank nouns should NOT add phishing risk
  if (hasOnlyOfficialUrls && !hasStrongTextPhishing) {
    categoryScores.phishing = 0;
  }

  // Pairing an uncertain/shortened link with finance/courier keywords elevates phishing risk
  if (hasUncertainUrl && (signals.has('phishing_keyword') || signals.has('finance_keyword'))) {
    categoryScores.phishing += 16;
  }

  const hasStrongPhishingSignal =
    hasSpoofedUrl ||
    hasStrongTextPhishing ||
    (hasUncertainUrl &&
      (signals.has('shortened_link') ||
        signals.has('phishing_keyword') ||
        signals.has('finance_keyword')));

  const activeCategories = CATEGORY_PRIORITY.filter((cat) => {
    if (cat === 'phishing') {
      return hasStrongPhishingSignal || categoryScores.phishing >= 24;
    }
    if (cat === 'urgency_fomo') {
      return categoryScores.urgency_fomo >= 16;
    }
    if (cat === 'aggressive') {
      return categoryScores.aggressive >= 12 || hasHighCapsRatio;
    }
    return categoryScores[cat] >= 16;
  });

  let rawScore = (Object.values(categoryScores) as number[]).reduce((a, b) => a + b, 0);

  if (activeCategories.length >= 2) {
    rawScore += (activeCategories.length - 1) * 7;
  }

  // Category 2 guarantee: spoofed / impersonating link => minimum 80% High Risk (Phishing / Site Imitation)
  if (hasSpoofedUrl) {
    rawScore = Math.max(rawScore, 84);
  } else if (
    hasStrongTextPhishing &&
    (hasUncertainUrl || signals.has('account_threat') || signals.has('data_or_fee_request') || signals.has('courier_scam'))
  ) {
    rawScore = Math.max(rawScore, 72);
  } else if (hasUncertainUrl && rawScore < 34) {
    // Unverified/shortened link alone => at least moderate uncertain risk (26–59%)
    rawScore = 36;
  }

  if (
    categoryScores.giveaway >= 30 &&
    (hasSpoofedUrl || hasUncertainUrl || categoryScores.urgency_fomo >= 16 || categoryScores.giveaway >= 44)
  ) {
    rawScore = Math.max(rawScore, 66);
  }

  if (activeCategories.length === 0 && !hasUncertainUrl && !hasSpoofedUrl) {
    rawScore = Math.min(rawScore, 15);
  }

  const score = Math.min(100, Math.max(0, Math.round(rawScore)));
  const isSafe = score <= 25 && !hasSpoofedUrl && !hasUncertainUrl && activeCategories.length === 0;

  // Primary & secondary diagnosis
  let primaryCategory: DiagnosisCategoryId = 'safe';
  let secondaryCategories: ThreatCategoryId[] = [];

  if (!isSafe) {
    const hasPhishing = activeCategories.includes('phishing') || hasSpoofedUrl;
    const hasGiveaway = activeCategories.includes('giveaway');
    if (hasSpoofedUrl) {
      // Spoofed/impersonating domain always diagnoses as phishing unless clearly dominated by giveaway
      primaryCategory =
        hasGiveaway && categoryScores.giveaway > categoryScores.phishing + 15
          ? 'giveaway'
          : 'phishing';
    } else if (hasPhishing && hasGiveaway) {
      primaryCategory =
        categoryScores.giveaway > categoryScores.phishing ? 'giveaway' : 'phishing';
    } else if (hasPhishing) {
      primaryCategory = 'phishing';
    } else if (hasGiveaway) {
      primaryCategory = 'giveaway';
    } else if (activeCategories.length > 0) {
      primaryCategory = [...activeCategories].sort(
        (a, b) => categoryScores[b] - categoryScores[a]
      )[0];
    } else if (hasUncertainUrl) {
      primaryCategory = 'phishing';
    }
    secondaryCategories = activeCategories.filter((c) => c !== primaryCategory);
  }

  let diagnosisLabel: string;
  if (isSafe) {
    diagnosisLabel = `Вид: ${CATEGORY_META.safe.fullTitle}`;
  } else if (hasSpoofedUrl && primaryCategory === 'phishing') {
    diagnosisLabel =
      secondaryCategories.length > 0
        ? 'Основен вид: Фишинг / Имитация на официален сайт'
        : 'Вид: Фишинг / Имитация на официален сайт';
  } else if (hasUncertainUrl && !hasStrongTextPhishing && score < 60) {
    diagnosisLabel = 'Вид: Несигурно съобщение с непотвърден линк';
  } else {
    diagnosisLabel =
      secondaryCategories.length > 0
        ? `Основен вид: ${CATEGORY_META[primaryCategory].fullTitle}`
        : `Вид: ${CATEGORY_META[primaryCategory].fullTitle}`;
  }

  // Keep official link highlights even on safe messages so user sees it's recognized; drop noisy incidental nouns when safe
  const effectiveHighlights = isSafe
    ? accepted.filter((h) => h.category === 'official_link')
    : accepted;

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const hl of effectiveHighlights) {
    if (hl.start > cursor) {
      segments.push({ text: text.slice(cursor, hl.start) });
    }
    segments.push({ text: text.slice(hl.start, hl.end), highlight: hl });
    cursor = hl.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  // Verdict & Risk level
  let riskLevel: 'safe' | 'moderate' | 'high' = 'safe';
  let riskLabel = 'Нисък риск';
  let verdict: VerdictType = 'open';
  let verdictCommand = 'МОЖЕШ ДА ОТВОРИШ';
  let verdictAdvice = 'Съобщението изглежда информативно, но винаги проверявай подателя.';

  const isUncertainLinkCase =
    hasUncertainUrl && !hasSpoofedUrl && !hasStrongTextPhishing && score < 60;

  if (
    hasSpoofedUrl ||
    (!isSafe && (score >= 60 || primaryCategory === 'giveaway' || (primaryCategory === 'phishing' && hasStrongTextPhishing)))
  ) {
    riskLevel = 'high';
    riskLabel = 'Висок риск';
    verdict = 'delete';
    verdictCommand = 'ИЗТРИЙ И НЕ КЛИКАЙ';
    verdictAdvice =
      'Никога не въвеждай данни през линкове от SMS. Провери директно в официалното приложение.';
  } else if (!isSafe && (score >= 26 || hasUncertainUrl)) {
    riskLevel = 'moderate';
    riskLabel = 'Умерен риск';
    verdict = 'defer';
    if (isUncertainLinkCase) {
      verdictCommand = 'НЕ КЛИКАЙ — ПРОВЕРИ ДИРЕКТНО';
      verdictAdvice =
        'Не отваряй непотвърдения линк. Провери информацията по официалния телефон на фирмата или влез сам в официалния ѝ сайт.';
    } else {
      verdictCommand = 'ИГНОРИРАЙ ИЛИ ОТЛОЖИ';
      verdictAdvice =
        'Изчакай 10 минути. Ако офертата или новината е истинска, ще я намериш и по-късно.';
    }
  }

  // Rule 3: Uncertain cases WITHOUT any link (moderate risk 26–59% or unverified bank/courier/institution problem claim)
  const hasInstitutionalProblemClaim =
    INSTITUTIONAL_PROBLEM_CLAIM_REGEX.test(text) ||
    ((signals.has('phishing_keyword') || signals.has('finance_keyword')) &&
      (signals.has('account_threat') || signals.has('courier_scam') || signals.has('data_or_fee_request')));

  const showNoLinkPhoneAdvice =
    urlAnalyses.length === 0 &&
    ((score >= 26 && score <= 59) || hasInstitutionalProblemClaim);

  const reasons = buildDynamicReasons(effectiveHighlights, urlAnalyses, hasHighCapsRatio, isSafe);
  const senderGoal = isUncertainLinkCase
    ? 'Линкът скрива крайния адрес или води към непотвърден сайт — може да е пренасочване, но често се използва за прикриване на фишинг.'
    : CATEGORY_META[primaryCategory].senderGoal;

  return {
    isEmpty: false,
    score,
    riskLevel,
    riskLabel,
    primaryCategory,
    secondaryCategories,
    diagnosisLabel,
    reasons,
    senderGoal,
    highlights: effectiveHighlights,
    segments,
    verdict,
    verdictCommand,
    verdictAdvice,
    urlAnalyses,
    showNoLinkPhoneAdvice,
  };
}
