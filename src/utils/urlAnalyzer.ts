export interface OfficialDomainEntry {
  domain: string;
  brandName: string;
  category: 'courier' | 'bank' | 'telecom' | 'platform';
  /** Brand stems/aliases used to detect impersonation inside unrelated hostnames */
  stems: string[];
}

export const OFFICIAL_DOMAINS: OfficialDomainEntry[] = [
  // Couriers
  { domain: 'speedy.bg', brandName: 'Спиди', category: 'courier', stems: ['speedy', 'spedy', 'spidi'] },
  { domain: 'econt.com', brandName: 'Еконт', category: 'courier', stems: ['econt', 'ekont'] },
  { domain: 'boxnow.bg', brandName: 'Box Now', category: 'courier', stems: ['boxnow'] },
  { domain: 'bgpost.bg', brandName: 'Български пощи', category: 'courier', stems: ['bgpost', 'bulgarianpost'] },
  { domain: 'sameday.bg', brandName: 'Sameday', category: 'courier', stems: ['sameday'] },
  { domain: 'dhl.bg', brandName: 'DHL', category: 'courier', stems: ['dhl'] },
  { domain: 'dhl.com', brandName: 'DHL', category: 'courier', stems: ['dhl'] },

  // Banks & Payments
  { domain: 'dskbank.bg', brandName: 'Банка ДСК', category: 'bank', stems: ['dskbank', 'dsk'] },
  { domain: 'ubb.bg', brandName: 'ОББ', category: 'bank', stems: ['ubb'] },
  {
    domain: 'unicreditbulbank.bg',
    brandName: 'УниКредит Булбанк',
    category: 'bank',
    stems: ['unicreditbulbank', 'unicredit', 'bulbank'],
  },
  { domain: 'fibank.bg', brandName: 'Първа инвестиционна банка', category: 'bank', stems: ['fibank'] },
  { domain: 'postbank.bg', brandName: 'Пощенска банка', category: 'bank', stems: ['postbank'] },
  { domain: 'revolut.com', brandName: 'Revolut', category: 'bank', stems: ['revolut'] },
  { domain: 'epay.bg', brandName: 'ePay', category: 'bank', stems: ['epay'] },

  // Telecoms & Platforms
  { domain: 'a1.bg', brandName: 'A1', category: 'telecom', stems: ['a1'] },
  { domain: 'yettel.bg', brandName: 'Yettel', category: 'telecom', stems: ['yettel', 'yetel'] },
  { domain: 'vivacom.bg', brandName: 'Vivacom', category: 'telecom', stems: ['vivacom', 'vivakom'] },
  { domain: 'emag.bg', brandName: 'eMAG', category: 'platform', stems: ['emag'] },
  { domain: 'olx.bg', brandName: 'OLX', category: 'platform', stems: ['olx'] },
];

export const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'short.io',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'rebrand.ly',
  'tiny.cc',
]);

export const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'buzz',
  'site',
  'online',
  'info',
  'club',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'icu',
]);

export type UrlStatus = 'official' | 'spoofed' | 'uncertain';

export interface UrlAnalysisItem {
  rawUrl: string;
  start: number;
  end: number;
  hostname: string;
  status: UrlStatus;
  isShortener: boolean;
  hasSuspiciousTld: boolean;
  officialMatch?: OfficialDomainEntry;
  impersonatedBrand?: OfficialDomainEntry;
  explanation: string;
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

function normalizeLeet(value: string): string {
  return value
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/5/g, 's')
    .replace(/4/g, 'a')
    .replace(/@/g, 'a');
}

function getRegistrableParts(hostname: string): { sld: string; tld: string; registrable: string } {
  const parts = hostname.split('.').filter(Boolean);
  if (parts.length < 2) {
    return { sld: hostname, tld: '', registrable: hostname };
  }
  const tld = parts[parts.length - 1];
  const sld = parts[parts.length - 2];
  return { sld, tld, registrable: `${sld}.${tld}` };
}

export function extractHostname(rawUrl: string): string {
  let cleaned = rawUrl.trim().replace(/[.,;:!?)}\]»”’"'`]+$/g, '');
  cleaned = cleaned.replace(/^https?:\/\//i, '');
  const slashIdx = cleaned.search(/[/?#]/);
  if (slashIdx !== -1) {
    cleaned = cleaned.slice(0, slashIdx);
  }
  cleaned = cleaned.replace(/:\d+$/, '');
  cleaned = cleaned.toLowerCase().replace(/^www\./, '');
  return cleaned;
}

function findOfficialExactMatch(hostname: string): OfficialDomainEntry | undefined {
  return OFFICIAL_DOMAINS.find(
    (entry) => hostname === entry.domain || hostname.endsWith(`.${entry.domain}`)
  );
}

function detectBrandImpersonation(hostname: string): OfficialDomainEntry | undefined {
  const normalizedHost = normalizeLeet(hostname);
  const compactHost = normalizedHost.replace(/[-_]/g, '');
  const tokens = normalizedHost.split(/[.-_]+/).filter(Boolean);
  const { sld, registrable } = getRegistrableParts(hostname);
  const normalizedSld = normalizeLeet(sld).replace(/[-_]/g, '');
  const normalizedReg = normalizeLeet(registrable).replace(/[-_]/g, '');

  // Pass 1: Direct official domain embedded as subdomain/prefix (e.g. speedy.bg.tracking-info.xyz, speedy.bg.verify.com)
  for (const entry of OFFICIAL_DOMAINS) {
    if (hostname.includes(entry.domain) && !findOfficialExactMatch(hostname)) {
      return entry;
    }
  }

  // Pass 2: Explicit brand stem present inside a non-official hostname (e.g. speedy-dostavka.bg, econt-pratka.info, dsk-bank.bg, bgpost-mitnica.top)
  for (const entry of OFFICIAL_DOMAINS) {
    for (const stem of entry.stems) {
      if (stem.length <= 2) {
        // Short 2-char brands like "a1": require exact token match + another token/suspicious structure
        if (tokens.includes(stem) && hostname !== entry.domain) {
          return entry;
        }
      } else if (stem.length === 3) {
        // 3-char brands (dsk, ubb, dhl, olx): exact token match
        if (tokens.includes(stem)) {
          return entry;
        }
      } else {
        if (compactHost.includes(stem) || tokens.some((t) => t.includes(stem))) {
          return entry;
        }
      }
    }
  }

  // Pass 3: Levenshtein distance typosquatting (speeediy.bg, spedy.bg, speeddy.bg, ekont.com, econtt.bg, rev0lut.com)
  let bestMatch: { entry: OfficialDomainEntry; dist: number } | null = null;

  for (const entry of OFFICIAL_DOMAINS) {
    const entryParts = getRegistrableParts(entry.domain);
    const entrySld = entryParts.sld;
    const entryDomainCompact = entry.domain.replace(/[-_]/g, '');

    // Guard short brand names (<= 3 chars like a1, ubb, dhl, olx) from false positives on unrelated short domains
    if (entrySld.length <= 3) {
      const fullDist = levenshteinDistance(normalizedReg, entryDomainCompact);
      if (fullDist === 1 && normalizedSld.length === entrySld.length) {
        if (!bestMatch || fullDist < bestMatch.dist) {
          bestMatch = { entry, dist: fullDist };
        }
      }
      continue;
    }

    const sldDist = levenshteinDistance(normalizedSld, entrySld);
    const fullDist = levenshteinDistance(normalizedReg, entryDomainCompact);

    // Thresholds calibrated by length (up to Levenshtein distance <= 3)
    const maxSldDist = entrySld.length >= 6 ? 3 : 2;
    const isCloseSld =
      sldDist > 0 &&
      sldDist <= maxSldDist &&
      Math.abs(normalizedSld.length - entrySld.length) <= 3 &&
      normalizedSld[0] === entrySld[0];

    const isZeroSldWrongTld = sldDist === 0 && hostname !== entry.domain;
    const isCloseFull = fullDist > 0 && fullDist <= 3 && normalizedSld[0] === entrySld[0];

    if (isZeroSldWrongTld || isCloseSld || isCloseFull) {
      const effectiveDist = Math.min(sldDist, fullDist);
      if (!bestMatch || effectiveDist < bestMatch.dist) {
        bestMatch = { entry, dist: effectiveDist };
      }
    }
  }

  return bestMatch?.entry;
}

const CONTEXT_COURIER_OR_BANK_REGEX =
  /(?<![А-Яа-яЁёA-Za-z0-9_])(?:пратк[аи]?|куриер[аите]*|митниц[аи]?|доставк[аи]?|банк[аови]*|карт[аи]?|сметк[аи]?|плащан[а-яё]*|доплат[а-яё]*|такс[аи]?|профил[аът]?|парол[аи]?)(?![А-Яа-яЁёA-Za-z0-9_])/i;

// Matches explicit http(s):// URLs, www. domains, or bare hostnames with known alphabetic TLDs (excluding emails)
const URL_EXTRACTION_REGEX =
  /(?<![@А-Яа-яЁёA-Za-z0-9_-])(?:https?:\/\/[^\s<>"'()]+|www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"'()]*)?|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.(?:bg|com|net|org|eu|io|me|co|ly|xyz|top|info|click|buzz|site|online|club|tk|ml|ga|cf|gq|icu|cc|gd|gy)(?:\/[^\s<>"'()]*)?)/gi;

export function analyzeUrlsInText(text: string): UrlAnalysisItem[] {
  const results: UrlAnalysisItem[] = [];
  const hasCourierOrBankContext = CONTEXT_COURIER_OR_BANK_REGEX.test(text);
  const regex = new RegExp(URL_EXTRACTION_REGEX.source, URL_EXTRACTION_REGEX.flags);

  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const rawMatched = match[0];
    const trimmedRaw = rawMatched.replace(/[.,;:!?)}\]»”’"'`]+$/g, '');
    if (!trimmedRaw) continue;

    const start = match.index;
    const end = start + trimmedRaw.length;
    const hostname = extractHostname(trimmedRaw);
    if (!hostname || !hostname.includes('.')) continue;

    const { tld } = getRegistrableParts(hostname);
    const hasSuspiciousTld = SUSPICIOUS_TLDS.has(tld);
    const isShortener = SHORTENER_DOMAINS.has(hostname);

    // 1. Exact official whitelist check
    const officialMatch = findOfficialExactMatch(hostname);
    if (officialMatch) {
      results.push({
        rawUrl: trimmedRaw,
        start,
        end,
        hostname,
        status: 'official',
        isShortener: false,
        hasSuspiciousTld: false,
        officialMatch,
        explanation: `Разпознат официален домейн на ${officialMatch.brandName} (${officialMatch.domain}).`,
      });
      continue;
    }

    // 2. Shortener check -> Category 3 (Uncertain / Shortened)
    if (isShortener) {
      results.push({
        rawUrl: trimmedRaw,
        start,
        end,
        hostname,
        status: 'uncertain',
        isShortener: true,
        hasSuspiciousTld,
        explanation:
          'Съкратен линк, който скрива истинския краен адрес — не може да се провери безопасността му преди отваряне.',
      });
      continue;
    }

    // 3. Brand impersonation / Typosquatting check -> Category 2 (Spoofed)
    const impersonatedBrand = detectBrandImpersonation(hostname);
    if (impersonatedBrand) {
      results.push({
        rawUrl: trimmedRaw,
        start,
        end,
        hostname,
        status: 'spoofed',
        isShortener: false,
        hasSuspiciousTld,
        impersonatedBrand,
        explanation: `Подправен линк (${trimmedRaw}), който имитира официалния сайт на ${impersonatedBrand.brandName} (${impersonatedBrand.domain}).`,
      });
      continue;
    }

    // 4. Suspicious TLD paired with courier/bank/account claim -> Spoofed / High-risk phishing
    if (hasSuspiciousTld && hasCourierOrBankContext) {
      results.push({
        rawUrl: trimmedRaw,
        start,
        end,
        hostname,
        status: 'spoofed',
        isShortener: false,
        hasSuspiciousTld: true,
        explanation: `Подозрително разширение (.${tld}) в комбинация с твърдение за куриер, банка или акаунт — силен признак за фалшив фишинг сайт.`,
      });
      continue;
    }

    // 5. Unknown / unverified domain -> Category 3 (Uncertain)
    results.push({
      rawUrl: trimmedRaw,
      start,
      end,
      hostname,
      status: 'uncertain',
      isShortener: false,
      hasSuspiciousTld,
      explanation:
        'Непознат домейн извън списъка с проверени официални сайтове — не кликай, преди да потвърдиш източника.',
    });
  }

  return results;
}
