import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeNotificationText } from './analyzer';
import { analyzeUrlsInText, extractHostname } from './urlAnalyzer';
import { getQuizRank } from './rank';
import { QUIZ_QUESTIONS, FLASHCARD_TACTICS } from '../data/content';

test('extractHostname cleans protocol, www, path, and trailing punctuation', () => {
  assert.equal(extractHostname('https://www.speedy.bg/bg/track-shipment.'), 'speedy.bg');
  assert.equal(extractHostname('http://TRACK.econt.com/parcel?id=12!'), 'track.econt.com');
  assert.equal(extractHostname('speeediy.bg,'), 'speeediy.bg');
});

test('recognizes official Bulgarian domains and marks calm messages as safe', () => {
  const msg =
    'Вашата пратка е в автомат на Спиди. Код за получаване: 8492. Проследи на https://www.speedy.bg/bg/track-shipment';
  const res = analyzeNotificationText(msg);

  assert.equal(res.urlAnalyses.length, 1);
  assert.equal(res.urlAnalyses[0].status, 'official');
  assert.equal(res.urlAnalyses[0].officialMatch?.domain, 'speedy.bg');
  assert.equal(res.primaryCategory, 'safe');
  assert.ok(res.score <= 25, `Expected safe score <= 25 for official Speedy link, got ${res.score}`);
  assert.equal(res.verdict, 'open');
  assert.equal(res.verdictCommand, 'МОЖЕШ ДА ОТВОРИШ');
});

test('detects subdomain spoofing and all typosquatting brand impersonation examples', () => {
  const spoofedExamples: Array<{ url: string; expectedBrandDomain: string }> = [
    { url: 'speeediy.bg', expectedBrandDomain: 'speedy.bg' },
    { url: 'spedy.bg', expectedBrandDomain: 'speedy.bg' },
    { url: 'speeddy.bg', expectedBrandDomain: 'speedy.bg' },
    { url: 'ekont.com', expectedBrandDomain: 'econt.com' },
    { url: 'econtt.bg', expectedBrandDomain: 'econt.com' },
    { url: 'dsk-bank.bg', expectedBrandDomain: 'dskbank.bg' },
    { url: 'rev0lut.com', expectedBrandDomain: 'revolut.com' },
    { url: 'speedy-dostavka.bg', expectedBrandDomain: 'speedy.bg' },
    { url: 'speedy-bg.xyz', expectedBrandDomain: 'speedy.bg' },
    { url: 'econt-pratka.info', expectedBrandDomain: 'econt.com' },
    { url: 'bgpost-mitnica.top', expectedBrandDomain: 'bgpost.bg' },
    { url: 'speedy.bg.verify.com', expectedBrandDomain: 'speedy.bg' },
    { url: 'speedy.bg.tracking-info.xyz', expectedBrandDomain: 'speedy.bg' },
    { url: 'speedy-bg.com', expectedBrandDomain: 'speedy.bg' },
  ];

  for (const example of spoofedExamples) {
    const urls = analyzeUrlsInText(`Проверете тук: ${example.url}`);
    assert.equal(urls.length, 1, `Should extract URL from ${example.url}`);
    assert.equal(
      urls[0].status,
      'spoofed',
      `Expected ${example.url} to be classified as spoofed, got ${urls[0].status}`
    );
    assert.equal(
      urls[0].impersonatedBrand?.domain,
      example.expectedBrandDomain,
      `Expected ${example.url} to impersonate ${example.expectedBrandDomain}, got ${urls[0].impersonatedBrand?.domain}`
    );

    const full = analyzeNotificationText(`Проверете пратката си на ${example.url}`);
    assert.ok(full.score >= 80, `Expected spoofed score >= 80 for ${example.url}, got ${full.score}`);
    assert.equal(full.verdict, 'delete');
    assert.equal(full.verdictCommand, 'ИЗТРИЙ И НЕ КЛИКАЙ');
  }
});

test('classifies shortened links and unknown domains as uncertain with phone advice', () => {
  const shortRes = analyzeNotificationText('Провери статуса тук: bit.ly/my-status');
  assert.equal(shortRes.urlAnalyses.length, 1);
  assert.equal(shortRes.urlAnalyses[0].status, 'uncertain');
  assert.equal(shortRes.urlAnalyses[0].isShortener, true);
  assert.ok(shortRes.score >= 26);

  const unknownRes = analyzeNotificationText('Виж офертата на nepoznat-magazin.bg/promo');
  assert.equal(unknownRes.urlAnalyses.length, 1);
  assert.equal(unknownRes.urlAnalyses[0].status, 'uncertain');
  assert.equal(unknownRes.urlAnalyses[0].isShortener, false);
  assert.ok(unknownRes.score >= 26 && unknownRes.score <= 59);
  assert.equal(unknownRes.verdict, 'defer');
});

test('handles courier phishing with shortened link + urgency + Cyrillic words', () => {
  const res = analyzeNotificationText(
    '⚠️ СПЕШНО!!! Пратката ти е задържана на митница заради грешен адрес. Доплатете такса до 15 мин на bit.ly/pratka-bg'
  );
  assert.equal(res.primaryCategory, 'phishing');
  assert.ok(res.score >= 72);
  assert.equal(res.verdict, 'delete');
  assert.equal(res.urlAnalyses[0].status, 'uncertain');
  assert.equal(res.highlights.some((h) => h.text === 'СПЕШНО'), true);
});

test('shows no-link phone advice for uncertain institutional claims without URLs', () => {
  const res = analyzeNotificationText(
    'Вашата пратка има проблем с доставката и изисква проверка на адреса.'
  );
  assert.equal(res.urlAnalyses.length, 0);
  assert.equal(res.showNoLinkPhoneAdvice, true);
});

test('does not misidentify dates or decimal amounts as URLs', () => {
  const res = analyzeNotificationText(
    'Упражнението по Статистика на 16.12 ще бъде в зала 314 от 10.15 ч. Такса 45.00 лв.'
  );
  assert.equal(res.urlAnalyses.length, 0);
});

test('auto-detects giveaway, FOMO, clickbait, guilt, and safe messages', () => {
  const giveaway = analyzeNotificationText(
    'Поздравления! Избран си за победител и спечели безплатен iPhone! Вземи си печалбата веднага.'
  );
  assert.equal(giveaway.primaryCategory, 'giveaway');
  assert.equal(giveaway.verdict, 'delete');

  const fomo = analyzeNotificationText(
    'Последен шанс! Само днес с -50% — остават само 2 бройки, бързай!'
  );
  assert.equal(fomo.primaryCategory, 'urgency_fomo');

  const clickbait = analyzeNotificationText(
    'Някой те спомена в тайна публикация... Виж кой преди да изчезне!'
  );
  assert.equal(clickbait.primaryCategory, 'clickbait');

  const guilt = analyzeNotificationText(
    'Разочароваш ни! Ще загубиш 14-дневната си серия 😢'
  );
  assert.equal(guilt.primaryCategory, 'guilt');

  const safe = analyzeNotificationText(
    'Напомняне: Имате записан час при д-р Иванова утре в 14:30 ч.'
  );
  assert.equal(safe.primaryCategory, 'safe');
  assert.equal(safe.verdict, 'open');
  assert.equal(safe.showNoLinkPhoneAdvice, false);

  assert.equal(getQuizRank(6).title, 'Имунизиран срещу кликбейт – Четящо око Pro');
  assert.equal(QUIZ_QUESTIONS.length, 6);
  assert.equal(FLASHCARD_TACTICS.length, 6);
});
