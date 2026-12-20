export type PageId =
  | 'dashboard'
  | 'import'
  | 'analysis'
  | 'results'
  | 'qualitative'
  | 'recommendations'
  | 'reports'
  | 'settings'
  | 'help'
  | 'account';

export type DatasetSourceType = 'zara' | 'sector' | 'other';

export type SentimentLabel = 'positive' | 'negative' | 'neutral';

export type AnalysisLanguage = 'auto' | 'fr' | 'en';

export type PriorityLevel = 'high' | 'medium' | 'low';

export type ImportMode = 'cleaned' | 'raw';

export interface ColumnMapping {
  reviewText: string;
  rating: string;
  category: string;
  department: string;
  division: string;
  recommended: string;
  positiveFeedbackCount: string;
  age: string;
  clothingId: string;
  date: string;
  title: string;
  author: string;
}

export interface RawDataset {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  importedAt: string;
  delimiter: string;
  headers: string[];
  rows: Record<string, string>[];
  sourceType: DatasetSourceType;
  sourceNote: string;
  importMode: ImportMode;
  encodingNote?: string;
}

export interface CleanedRow {
  rowIndex: number; // 1-based original CSV line index
  rawComment: string; // Verbatim original comment preserved forever
  cleanedComment: string; // Trimmed/normalized text for NLP only
  rating: number | null;
  ratingRaw: string | null;
  category: string | null;
  department: string | null;
  division: string | null;
  recommended: boolean | null;
  recommendedRaw: string | null;
  positiveFeedbackCount: number | null;
  age: number | null;
  clothingId: string | null;
  date: string | null;
  title: string | null;
  author: string | null;
  wasCleaned: boolean;
  cleaningNotes: string[];
}

export interface RejectedRow {
  rowIndex: number;
  reason: 'empty_review' | 'duplicate' | 'invalid_structure';
  reasonLabel: string;
  rawComment: string;
}

export interface ColumnMissingStat {
  column: string;
  missingCount: number;
  missingPct: number;
  totalCount: number;
}

export interface CleaningOptions {
  removeDuplicates: boolean;
  removeEmptyReviews: boolean;
  normalizeWhitespace: boolean;
  stripHtmlTags: boolean;
}

export interface ValidatedDataset {
  datasetId: string;
  fileName: string;
  sourceType: DatasetSourceType;
  sourceNote: string;
  importMode: ImportMode;
  mapping: ColumnMapping;
  cleaningOptions: CleaningOptions;
  validatedAt: string;
  importedRows: number;
  validRows: CleanedRow[];
  cleanedRowsCount: number;
  rejectedRows: RejectedRow[];
  duplicateCount: number;
  emptyReviewCount: number;
  invalidRatingCount: number;
  ratingScale: { min: number; max: number } | null;
  missingByColumn: ColumnMissingStat[];
  availableColumns: string[];
  hasCategory: boolean;
  hasDepartment: boolean;
  hasDivision: boolean;
  hasRating: boolean;
  hasRecommended: boolean;
  hasPositiveFeedback: boolean;
  hasAge: boolean;
  hasClothingId: boolean;
  hasDate: boolean;
  detectedLanguage: 'fr' | 'en' | 'mixed';
  categories: string[];
  departments: string[];
  divisions: string[];
}

export interface AnalyzedReview extends CleanedRow {
  sentiment: SentimentLabel;
  sentimentScore: number;
  positiveHits: string[];
  negativeHits: string[];
  themes: string[];
  themeLabels: string[];
  detectedLang: 'fr' | 'en';
}

export interface RatingDistributionItem {
  rating: number;
  label: string;
  count: number;
  percentage: number;
}

export interface CategoryStat {
  category: string;
  count: number;
  avgRating: number | null;
  medianRating: number | null;
  positiveRate: number;
  negativeRate: number;
  neutralRate: number;
  recommendedRate: number | null;
}

export interface TemporalPoint {
  period: string; // YYYY-MM
  label: string; // formatted FR month/year
  count: number;
  avgRating: number | null;
  positiveRate: number;
  negativeRate: number;
  netSentimentScore: number;
}

export interface CsatResult {
  isDirectCsat: boolean;
  label: string; // "CSAT mesuré" or "Taux de satisfaction estimée"
  methodExplanation: string;
  baseCount: number;
  satisfiedCount: number;
  unsatisfiedCount: number;
  satisfiedRate: number | null;
  unsatisfiedRate: number | null;
  byCategory: Array<{
    name: string;
    baseCount: number;
    satisfiedRate: number;
    unsatisfiedRate: number;
  }>;
}

export interface QuantitativeResult {
  validReviewsCount: number;
  ratedReviewsCount: number;
  avgRating: number | null;
  medianRating: number | null;
  minRating: number | null;
  maxRating: number | null;
  ratingScaleMax: number | null;
  ratingDistribution: RatingDistributionItem[];
  recommendationAvailable: boolean;
  recommendationBaseCount: number;
  recommendationYesCount: number;
  recommendationRate: number | null;
  recommendationUnavailableReason: string | null;
  categoryStats: CategoryStat[];
  departmentStats: CategoryStat[];
  divisionStats: CategoryStat[];
  csat: CsatResult;
  temporalTrend: TemporalPoint[];
  dateRange: { start: string; end: string } | null;
  missingRatingsCount: number;
}

export interface SentimentResult {
  methodName: string;
  methodDescription: string;
  classifiedCount: number;
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;
  positiveRate: number;
  negativeRate: number;
  neutralRate: number;
  netSentimentScore: number; // NSS = positiveRate - negativeRate (-100 to +100)
  avgScore: number;
  languageBreakdown: { fr: number; en: number };
}

export interface WordFrequencyItem {
  word: string;
  count: number;
  percentage: number;
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;
  dominantSentiment: SentimentLabel;
}

export interface ExpressionItem {
  expression: string;
  count: number;
  dominantSentiment: SentimentLabel;
}

export interface ThemeStat {
  id: string;
  label: string;
  count: number; // unique comments mentioning this aspect
  mentionsCount: number; // total keyword mentions across reviews
  sharePct: number;
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;
  positiveRate: number;
  negativeRate: number;
  neutralRate: number;
  aspectScore: number; // Retail Aspect Sentiment Score: (% positif - % négatif) * 100 on 0..1 ratios => -100..+100
  avgRating: number | null;
  samplePositive: AnalyzedReview[];
  sampleNegative: AnalyzedReview[];
  sampleAll: AnalyzedReview[];
}

export interface QualitativeResult {
  totalTokensAnalyzed: number;
  uniqueTermsCount: number;
  wordCloud: WordFrequencyItem[];
  topWords: WordFrequencyItem[];
  topExpressions: ExpressionItem[];
  themes: ThemeStat[];
  appreciatedAspects: ThemeStat[];
  painPoints: ThemeStat[];
}

export interface RecommendationItem {
  id: string;
  title: string;
  category: string;
  isPositiveOpportunity: boolean;
  priority: PriorityLevel;
  priorityLabel: string;
  issueOrOpportunity: string;
  evidence: string;
  potentialImpact: string;
  possibleCauseHypothesis: string;
  proposedImprovement: string;
  followUpKpi: string;
  relatedMetrics: {
    affectedCount: number;
    affectedSharePct: number;
    avgRating: number | null;
  };
  supportingQuotes: Array<{
    rowIndex: number;
    comment: string;
    sentiment: SentimentLabel;
    rating: number | null;
    category: string | null;
  }>;
  sourceThemeId?: string;
}

export interface AnalysisInsight {
  id: string;
  title: string;
  description: string;
  tone: 'positive' | 'negative' | 'neutral' | 'analytical';
}

export interface AnalysisResult {
  id: string;
  datasetId: string;
  fileName: string;
  sourceType: DatasetSourceType;
  sourceNote: string;
  completedAt: string;
  languageSetting: AnalysisLanguage;
  detectedLanguage: 'fr' | 'en' | 'mixed';
  durationMs: number;
  quantitative: QuantitativeResult;
  sentiment: SentimentResult;
  qualitative: QualitativeResult;
  recommendations: RecommendationItem[];
  insights: AnalysisInsight[];
  reviews: AnalyzedReview[];
}

export interface HistoryEntry {
  id: string;
  datasetId: string;
  fileName: string;
  sourceType: DatasetSourceType;
  sourceNote: string;
  completedAt: string;
  languageSetting: AnalysisLanguage;
  importedRows: number;
  validRowsCount: number;
  rejectedRowsCount: number;
  avgRating: number | null;
  ratingScaleMax: number | null;
  positiveRate: number;
  negativeRate: number;
  neutralRate: number;
  netSentimentScore: number;
  recommendationRate: number | null;
  topThemes: string[];
  recommendationsCount: number;
  highPriorityCount: number;
}

export interface UserProfile {
  name: string;
  role: string;
  organization: string;
  email: string;
}

export interface AppSettings {
  analysisLanguage: AnalysisLanguage;
  defaultRemoveDuplicates: boolean;
  defaultStripHtml: boolean;
  confirmBeforeReset: boolean;
  minThemeSupportCount: number;
}

export type WorkflowStatus =
  | 'empty'
  | 'imported'
  | 'validated'
  | 'analyzed';
