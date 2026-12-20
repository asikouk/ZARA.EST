import type {
  AnalyzedReview,
  ExpressionItem,
  QualitativeResult,
  SentimentLabel,
  ThemeStat,
  WordFrequencyItem,
} from '../types/analytics';
import { STOPWORDS_EN, STOPWORDS_FR, THEME_DEFINITIONS } from './lexicons';

function isStopword(word: string): boolean {
  return STOPWORDS_FR.has(word) || STOPWORDS_EN.has(word);
}

function tokenizeCleanWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, ' ')
    .split(/[^a-zàâäéèêëîïôöùûüÿç]+/i)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !isStopword(w));
}

function getDominantSentiment(
  pos: number,
  neg: number,
  neu: number
): SentimentLabel {
  if (pos >= neg && pos >= neu) return 'positive';
  if (neg >= pos && neg >= neu) return 'negative';
  return 'neutral';
}

export function runQualitativeAnalysis(
  reviews: AnalyzedReview[],
  minThemeSupportCount = 2
): QualitativeResult {
  const wordStats = new Map<
    string,
    { count: number; pos: number; neg: number; neu: number }
  >();
  const bigramStats = new Map<
    string,
    { count: number; pos: number; neg: number; neu: number }
  >();
  let totalTokensAnalyzed = 0;

  for (const review of reviews) {
    const tokens = tokenizeCleanWords(review.cleanedComment);
    totalTokensAnalyzed += tokens.length;

    // Count unique words per review for accurate document-frequency feel, plus total occurrences
    const seenInReview = new Set<string>();
    for (const token of tokens) {
      if (!wordStats.has(token)) {
        wordStats.set(token, { count: 0, pos: 0, neg: 0, neu: 0 });
      }
      const entry = wordStats.get(token)!;
      entry.count++;
      if (!seenInReview.has(token)) {
        seenInReview.add(token);
        if (review.sentiment === 'positive') entry.pos++;
        else if (review.sentiment === 'negative') entry.neg++;
        else entry.neu++;
      }
    }

    // Meaningful bigrams (consecutive non-stopword tokens)
    const seenBigrams = new Set<string>();
    for (let i = 0; i < tokens.length - 1; i++) {
      const a = tokens[i];
      const b = tokens[i + 1];
      if (a === b) continue;
      const phrase = `${a} ${b}`;
      if (seenBigrams.has(phrase)) continue;
      seenBigrams.add(phrase);
      if (!bigramStats.has(phrase)) {
        bigramStats.set(phrase, { count: 0, pos: 0, neg: 0, neu: 0 });
      }
      const bg = bigramStats.get(phrase)!;
      bg.count++;
      if (review.sentiment === 'positive') bg.pos++;
      else if (review.sentiment === 'negative') bg.neg++;
      else bg.neu++;
    }
  }

  const allWords: WordFrequencyItem[] = Array.from(wordStats.entries())
    .map(([word, stat]) => ({
      word,
      count: stat.count,
      percentage:
        totalTokensAnalyzed > 0 ? (stat.count / totalTokensAnalyzed) * 100 : 0,
      positiveCount: stat.pos,
      negativeCount: stat.neg,
      neutralCount: stat.neu,
      dominantSentiment: getDominantSentiment(stat.pos, stat.neg, stat.neu),
    }))
    .sort((a, b) => b.count - a.count);

  const wordCloud = allWords.slice(0, 65);
  const topWords = allWords.slice(0, 20);

  const minBigramCount = reviews.length >= 40 ? 3 : 2;
  const topExpressions: ExpressionItem[] = Array.from(bigramStats.entries())
    .filter(([, s]) => s.count >= minBigramCount)
    .map(([expression, s]) => ({
      expression,
      count: s.count,
      dominantSentiment: getDominantSentiment(s.pos, s.neg, s.neu),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 18);

  // Themes — strictly supported by the dataset
  const effectiveMinSupport = reviews.length < 6 ? 1 : Math.max(2, minThemeSupportCount);
  const themes: ThemeStat[] = [];

  for (const def of THEME_DEFINITIONS) {
    const matched = reviews.filter((r) => r.themes.includes(def.id));
    if (matched.length < effectiveMinSupport) continue;

    // Count total keyword mentions separately from unique comments count
    let mentionsCount = 0;
    const normalizedKeywords = def.keywords.map((kw) =>
      kw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    );
    for (const rev of matched) {
      const revNorm = rev.cleanedComment
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      const tokens = revNorm.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
      const revHits = new Set<string>();
      for (const kw of normalizedKeywords) {
        if (kw.includes(' ')) {
          if (revNorm.includes(kw)) revHits.add(kw);
        } else {
          for (const tk of tokens) {
            if (tk === kw) {
              revHits.add(kw);
              break;
            }
          }
        }
      }
      mentionsCount += Math.max(1, revHits.size);
    }

    const posReviews = matched.filter((r) => r.sentiment === 'positive');
    const negReviews = matched.filter((r) => r.sentiment === 'negative');
    const neuReviews = matched.filter((r) => r.sentiment === 'neutral');
    const ratings = matched
      .map((r) => r.rating)
      .filter((n): n is number => n !== null);

    const positiveRate = (posReviews.length / matched.length) * 100;
    const negativeRate = (negReviews.length / matched.length) * 100;
    const neutralRate = (neuReviews.length / matched.length) * 100;
    // Retail Aspect Sentiment Score = (% positif - % négatif) * 100 (on 0..1 ratios) => -100 to +100
    const aspectScore = Math.round(positiveRate - negativeRate);

    // Pick clearest representative verbatim quotes
    const sortByClarity = (arr: AnalyzedReview[]) =>
      [...arr].sort((a, b) => Math.abs(b.sentimentScore) - Math.abs(a.sentimentScore));

    themes.push({
      id: def.id,
      label: def.label,
      count: matched.length,
      mentionsCount,
      sharePct: reviews.length > 0 ? (matched.length / reviews.length) * 100 : 0,
      positiveCount: posReviews.length,
      negativeCount: negReviews.length,
      neutralCount: neuReviews.length,
      positiveRate,
      negativeRate,
      neutralRate,
      aspectScore,
      avgRating:
        ratings.length > 0
          ? ratings.reduce((a, b) => a + b, 0) / ratings.length
          : null,
      samplePositive: sortByClarity(posReviews).slice(0, 3),
      sampleNegative: sortByClarity(negReviews).slice(0, 3),
      sampleAll: matched.slice(0, 5),
    });
  }

  themes.sort((a, b) => b.count - a.count);

  const appreciatedAspects = [...themes]
    .filter((t) => t.positiveCount > 0 && t.positiveRate >= 40)
    .sort((a, b) => b.positiveCount - a.positiveCount)
    .slice(0, 5);

  const painPoints = [...themes]
    .filter((t) => t.negativeCount > 0)
    .sort((a, b) => b.negativeCount - a.negativeCount || b.negativeRate - a.negativeRate)
    .slice(0, 5);

  return {
    totalTokensAnalyzed,
    uniqueTermsCount: wordStats.size,
    wordCloud,
    topWords,
    topExpressions,
    themes,
    appreciatedAspects,
    painPoints,
  };
}
