import type {
  AnalysisLanguage,
  AnalyzedReview,
  CleanedRow,
  SentimentLabel,
  SentimentResult,
} from '../types/analytics';
import { detectTextLanguage } from './dataCleaner';
import {
  CONTRAST_WORDS,
  DOWNTONERS,
  INTENSIFIERS,
  NEGATION_WORDS,
  NEGATIVE_WORDS_EN,
  NEGATIVE_WORDS_FR,
  POSITIVE_WORDS_EN,
  POSITIVE_WORDS_FR,
  SENTIMENT_NEGATION_NOTES,
  THEME_DEFINITIONS,
} from './lexicons';

function tokenizeForSentiment(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, ' ')
    .replace(/([.!?;:,()[\]"])/g, ' $1 ')
    .split(/\s+/)
    .filter((t) => t.length > 0);
}

function normalizeToken(token: string): string {
  return token
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function scoreTextSentiment(
  text: string,
  langSetting: AnalysisLanguage
): {
  sentiment: SentimentLabel;
  score: number;
  positiveHits: string[];
  negativeHits: string[];
  detectedLang: 'fr' | 'en';
} {
  const detectedLang: 'fr' | 'en' =
    langSetting === 'fr'
      ? 'fr'
      : langSetting === 'en'
        ? 'en'
        : detectTextLanguage(text);

  const posLex = detectedLang === 'fr' ? POSITIVE_WORDS_FR : POSITIVE_WORDS_EN;
  const negLex = detectedLang === 'fr' ? NEGATIVE_WORDS_FR : NEGATIVE_WORDS_EN;
  const altPosLex = detectedLang === 'fr' ? POSITIVE_WORDS_EN : POSITIVE_WORDS_FR;
  const altNegLex = detectedLang === 'fr' ? NEGATIVE_WORDS_EN : NEGATIVE_WORDS_FR;

  const tokens = tokenizeForSentiment(text);
  let totalScore = 0;
  let contrastPassed = false;
  const positiveHits: string[] = [];
  const negativeHits: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const raw = tokens[i];
    if (/^[.!?;:]$/.test(raw)) {
      contrastPassed = false;
      continue;
    }

    const norm = normalizeToken(raw);
    if (CONTRAST_WORDS.has(raw) || CONTRAST_WORDS.has(norm)) {
      contrastPassed = true;
      continue;
    }

    // Ignore pure punctuation
    if (!/[a-zàâäéèêëîïôöùûüÿç]/i.test(raw)) continue;

    let polarity = 0;
    if (raw in posLex) polarity = posLex[raw];
    else if (norm in posLex) polarity = posLex[norm];
    else if (raw in negLex) polarity = -negLex[raw];
    else if (norm in negLex) polarity = -negLex[norm];
    else if (raw in altPosLex) polarity = altPosLex[raw];
    else if (norm in altPosLex) polarity = altPosLex[norm];
    else if (raw in altNegLex) polarity = -altNegLex[raw];
    else if (norm in altNegLex) polarity = -altNegLex[norm];

    if (polarity === 0) continue;

    // Look back up to 3 tokens for negation / intensifier / downtoner
    let negated = false;
    let multiplier = 1.0;
    const windowStart = Math.max(0, i - 3);
    for (let j = windowStart; j < i; j++) {
      const prev = tokens[j];
      const prevNorm = normalizeToken(prev);
      if (/^[.!?;:,]$/.test(prev)) {
        negated = false;
        multiplier = 1.0;
        continue;
      }
      if (NEGATION_WORDS.has(prev) || NEGATION_WORDS.has(prevNorm)) {
        negated = !negated;
      }
      if (prev in INTENSIFIERS) multiplier *= INTENSIFIERS[prev];
      else if (prevNorm in INTENSIFIERS) multiplier *= INTENSIFIERS[prevNorm];
      if (prev in DOWNTONERS) multiplier *= DOWNTONERS[prev];
      else if (prevNorm in DOWNTONERS) multiplier *= DOWNTONERS[prevNorm];
    }

    // Post-contrast clause receives stronger interpretive weight (e.g., "Nice color, but terrible fabric")
    if (contrastPassed) multiplier *= 1.25;

    let termScore = polarity * multiplier;
    if (negated) {
      termScore = -polarity * 0.85 * Math.min(multiplier, 1.3);
    }

    totalScore += termScore;

    const hitLabel = negated ? `pas/not ${raw}` : raw;
    if (termScore > 0.25) {
      if (!positiveHits.includes(hitLabel)) positiveHits.push(hitLabel);
    } else if (termScore < -0.25) {
      if (!negativeHits.includes(hitLabel)) negativeHits.push(hitLabel);
    }
  }

  // Subtle exclamation amplification when already polarized
  if (text.includes('!') && Math.abs(totalScore) >= 0.8) {
    totalScore *= 1.1;
  }

  const roundedScore = Math.round(totalScore * 100) / 100;
  let sentiment: SentimentLabel = 'neutral';
  if (roundedScore >= 0.65) sentiment = 'positive';
  else if (roundedScore <= -0.65) sentiment = 'negative';

  return {
    sentiment,
    score: roundedScore,
    positiveHits: positiveHits.slice(0, 6),
    negativeHits: negativeHits.slice(0, 6),
    detectedLang,
  };
}

export function detectThemesForText(text: string): { ids: string[]; labels: string[] } {
  const lower = text.toLowerCase();
  const normalized = normalizeToken(lower);
  const words = new Set(
    normalized.split(/[^a-z0-9]+/).filter((w) => w.length >= 2)
  );

  const ids: string[] = [];
  const labels: string[] = [];

  for (const theme of THEME_DEFINITIONS) {
    let matched = false;
    for (const kw of theme.keywords) {
      const kwNorm = normalizeToken(kw);
      if (kwNorm.includes(' ')) {
        if (normalized.includes(kwNorm)) {
          matched = true;
          break;
        }
      } else if (words.has(kwNorm)) {
        matched = true;
        break;
      }
    }
    if (matched) {
      ids.push(theme.id);
      labels.push(theme.label);
    }
  }

  return { ids, labels };
}

export function classifyAllReviews(
  rows: CleanedRow[],
  langSetting: AnalysisLanguage
): { analyzedReviews: AnalyzedReview[]; sentimentSummary: SentimentResult } {
  let positiveCount = 0;
  let negativeCount = 0;
  let neutralCount = 0;
  let scoreSum = 0;
  let frCount = 0;
  let enCount = 0;

  const analyzedReviews: AnalyzedReview[] = rows.map((row) => {
    const scored = scoreTextSentiment(row.cleanedComment, langSetting);
    const themeMatch = detectThemesForText(row.cleanedComment);

    if (scored.sentiment === 'positive') positiveCount++;
    else if (scored.sentiment === 'negative') negativeCount++;
    else neutralCount++;

    scoreSum += scored.score;
    if (scored.detectedLang === 'fr') frCount++;
    else enCount++;

    return {
      ...row,
      sentiment: scored.sentiment,
      sentimentScore: scored.score,
      positiveHits: scored.positiveHits,
      negativeHits: scored.negativeHits,
      themes: themeMatch.ids,
      themeLabels: themeMatch.labels,
      detectedLang: scored.detectedLang,
    };
  });

  const total = analyzedReviews.length;
  const positiveRate = total > 0 ? (positiveCount / total) * 100 : 0;
  const negativeRate = total > 0 ? (negativeCount / total) * 100 : 0;
  const neutralRate = total > 0 ? (neutralCount / total) * 100 : 0;
  const netSentimentScore = Math.round((positiveRate - negativeRate) * 10) / 10;

  const sentimentSummary: SentimentResult = {
    methodName: SENTIMENT_NEGATION_NOTES.methodName,
    methodDescription: SENTIMENT_NEGATION_NOTES.methodDescription,
    classifiedCount: total,
    positiveCount,
    negativeCount,
    neutralCount,
    positiveRate,
    negativeRate,
    neutralRate,
    netSentimentScore,
    avgScore: total > 0 ? Math.round((scoreSum / total) * 100) / 100 : 0,
    languageBreakdown: { fr: frCount, en: enCount },
  };

  return { analyzedReviews, sentimentSummary };
}
