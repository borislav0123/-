export interface QuizRankInfo {
  title: string;
  tier: 'autopilot' | 'skeptic' | 'pro';
  summary: string;
  accentColor: string;
}

export function getQuizRank(score: number): QuizRankInfo {
  if (score >= 5) {
    return {
      title: 'Имунизиран срещу кликбейт – Четящо око Pro',
      tier: 'pro',
      summary:
        'Разпознаваш психологическите кукички и фишинг капаните за секунди, без да пропускаш реално важната информация.',
      accentColor: '#10B981',
    };
  }
  if (score >= 3) {
    return {
      title: 'Подозрителен скролър',
      tier: 'skeptic',
      summary:
        'Усещаш повечето очевидни капани, но по-фините FOMO и социални тригери все още могат да ти откраднат фокуса.',
      accentColor: '#F59E0B',
    };
  }
  return {
    title: 'На автопилот',
    tier: 'autopilot',
    summary:
      'Алгоритмите лесно те карат да отключиш екрана. Прегледай Справочника с тактиките и пробвай отново.',
    accentColor: '#F43F5E',
  };
}
