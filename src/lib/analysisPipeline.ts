import type {
  AnalysisLanguage,
  AnalysisResult,
  ValidatedDataset,
} from '../types/analytics';
import { runQualitativeAnalysis } from './qualitativeEngine';
import { runQuantitativeAnalysis } from './quantitativeEngine';
import { generateKeyInsights, generateRecommendations } from './recommendationEngine';
import { classifyAllReviews } from './sentimentEngine';

export function executeFullAnalysis(
  validated: ValidatedDataset,
  languageSetting: AnalysisLanguage,
  minThemeSupportCount = 2
): AnalysisResult {
  const start = performance.now();

  // 1. Sentiment analysis (text-based lexicon engine)
  const { analyzedReviews, sentimentSummary } = classifyAllReviews(
    validated.validRows,
    languageSetting
  );

  // 2. Quantitative analysis (strictly real valid observations + CSAT estimé + date trends if real)
  const quantitative = runQuantitativeAnalysis(
    analyzedReviews,
    validated.hasRecommended
  );

  // 3. Qualitative analysis (word cloud, bigrams, retail aspects & scores)
  const qualitative = runQualitativeAnalysis(
    analyzedReviews,
    minThemeSupportCount
  );

  // 4. Recommendation analysis (grounded in actual findings)
  const recommendations = generateRecommendations(
    quantitative,
    sentimentSummary,
    qualitative,
    analyzedReviews
  );

  // Executive key insights (3 to 5 findings)
  const insights = generateKeyInsights(quantitative, sentimentSummary, qualitative);

  const durationMs = Math.max(1, Math.round(performance.now() - start));

  return {
    id: `an_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    datasetId: validated.datasetId,
    fileName: validated.fileName,
    sourceType: validated.sourceType,
    sourceNote: validated.sourceNote,
    completedAt: new Date().toISOString(),
    languageSetting,
    detectedLanguage: validated.detectedLanguage,
    durationMs,
    quantitative,
    sentiment: sentimentSummary,
    qualitative,
    recommendations,
    insights,
    reviews: analyzedReviews,
  };
}
