import type {
  AnalyzedReview,
  CategoryStat,
  QuantitativeResult,
  RatingDistributionItem,
} from '../types/analytics';

function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

export function runQuantitativeAnalysis(
  reviews: AnalyzedReview[],
  hasRecommendedColumn: boolean
): QuantitativeResult {
  const validReviewsCount = reviews.length;
  const ratings = reviews
    .map((r) => r.rating)
    .filter((n): n is number => n !== null && Number.isFinite(n));

  const ratedReviewsCount = ratings.length;
  const missingRatingsCount = validReviewsCount - ratedReviewsCount;

  const avgRating =
    ratedReviewsCount > 0
      ? ratings.reduce((acc, v) => acc + v, 0) / ratedReviewsCount
      : null;
  const medianRating = computeMedian(ratings);
  const minRating = ratedReviewsCount > 0 ? Math.min(...ratings) : null;
  const maxRating = ratedReviewsCount > 0 ? Math.max(...ratings) : null;
  const ratingScaleMax =
    maxRating !== null ? (maxRating <= 5 ? 5 : 10) : null;

  // Rating distribution (grouped by rounded integer on scale)
  const ratingDistribution: RatingDistributionItem[] = [];
  if (ratingScaleMax !== null && ratedReviewsCount > 0) {
    const startVal = minRating !== null && minRating < 1 ? 0 : 1;
    const freqMap = new Map<number, number>();
    for (let i = startVal; i <= ratingScaleMax; i++) {
      freqMap.set(i, 0);
    }
    for (const r of ratings) {
      const bucket = Math.round(r);
      freqMap.set(bucket, (freqMap.get(bucket) ?? 0) + 1);
    }
    for (const [rating, count] of Array.from(freqMap.entries()).sort((a, b) => a[0] - b[0])) {
      ratingDistribution.push({
        rating,
        label: `${rating}/${ratingScaleMax}`,
        count,
        percentage: (count / ratedReviewsCount) * 100,
      });
    }
  }

  // Recommendation rate — ONLY when real data is available
  const recValues = reviews
    .map((r) => r.recommended)
    .filter((v): v is boolean => v !== null);
  const recommendationAvailable = hasRecommendedColumn && recValues.length > 0;
  const recommendationYesCount = recValues.filter(Boolean).length;
  const recommendationRate = recommendationAvailable
    ? (recommendationYesCount / recValues.length) * 100
    : null;
  const recommendationUnavailableReason = recommendationAvailable
    ? null
    : hasRecommendedColumn
      ? 'La colonne de recommandation est présente mais ne contient aucune valeur valide exploitable (oui/non, 1/0, true/false).'
      : 'Aucune colonne de recommandation n’a été détectée dans le fichier CSV importé.';

  const computeDimensionStats = (
    getter: (r: AnalyzedReview) => string | null
  ): CategoryStat[] => {
    const map = new Map<string, AnalyzedReview[]>();
    for (const r of reviews) {
      const val = getter(r);
      if (!val) continue;
      const key = val.trim();
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(r);
    }

    return Array.from(map.entries())
      .map(([category, items]) => {
        const catRatings = items
          .map((i) => i.rating)
          .filter((n): n is number => n !== null);
        const posCount = items.filter((i) => i.sentiment === 'positive').length;
        const negCount = items.filter((i) => i.sentiment === 'negative').length;
        const neuCount = items.filter((i) => i.sentiment === 'neutral').length;
        const catRecs = items
          .map((i) => i.recommended)
          .filter((v): v is boolean => v !== null);

        return {
          category,
          count: items.length,
          avgRating:
            catRatings.length > 0
              ? catRatings.reduce((a, b) => a + b, 0) / catRatings.length
              : null,
          medianRating: computeMedian(catRatings),
          positiveRate: (posCount / items.length) * 100,
          negativeRate: (negCount / items.length) * 100,
          neutralRate: (neuCount / items.length) * 100,
          recommendedRate:
            catRecs.length > 0
              ? (catRecs.filter(Boolean).length / catRecs.length) * 100
              : null,
        };
      })
      .sort((a, b) => b.count - a.count);
  };

  const categoryStats = computeDimensionStats((r) => r.category);
  const departmentStats = computeDimensionStats((r) => r.department);
  const divisionStats = computeDimensionStats((r) => r.division);

  // CSAT / Taux de satisfaction estimée (transparent threshold on 1-5 scale: 4 & 5 = satisfied)
  const csatBase = ratingScaleMax === 5 ? ratings : [];
  const satisfiedCount = csatBase.filter((n) => n >= 4).length;
  const unsatisfiedCount = csatBase.filter((n) => n <= 3).length;
  const csatByDimSource = departmentStats.length >= 2 ? departmentStats : categoryStats;
  const csatByCategory =
    ratingScaleMax === 5
      ? csatByDimSource.slice(0, 8).map((dim) => {
          const items = reviews.filter((r) =>
            (departmentStats.length >= 2 ? r.department : r.category) === dim.category &&
            r.rating !== null
          );
          const sat = items.filter((i) => (i.rating ?? 0) >= 4).length;
          const base = items.length;
          return {
            name: dim.category,
            baseCount: base,
            satisfiedRate: base > 0 ? (sat / base) * 100 : 0,
            unsatisfiedRate: base > 0 ? ((base - sat) / base) * 100 : 0,
          };
        }).filter((c) => c.baseCount > 0)
      : [];

  const csat = {
    isDirectCsat: false,
    label: 'Taux de satisfaction estimée',
    methodExplanation:
      ratingScaleMax === 5 && csatBase.length > 0
        ? 'Estimation calculée à partir des notes de 1 à 5 (seuil transparent : notes 4 et 5 = clients satisfaits ; notes 1, 2 et 3 = non satisfaits). Cet indicateur ne constitue pas une question CSAT directement posée.'
        : 'Aucune échelle de notes 1 à 5 exploitable pour estimer la satisfaction client.',
    baseCount: csatBase.length,
    satisfiedCount,
    unsatisfiedCount,
    satisfiedRate: csatBase.length > 0 ? (satisfiedCount / csatBase.length) * 100 : null,
    unsatisfiedRate: csatBase.length > 0 ? (unsatisfiedCount / csatBase.length) * 100 : null,
    byCategory: csatByCategory,
  };

  // Temporal trend — STRICTLY when a real parseable date column exists with >= 2 periods
  const periodMap = new Map<string, AnalyzedReview[]>();
  const validDates: number[] = [];
  for (const r of reviews) {
    if (!r.date) continue;
    const parsed = Date.parse(r.date);
    if (!Number.isFinite(parsed)) continue;
    validDates.push(parsed);
    const d = new Date(parsed);
    const period = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    if (!periodMap.has(period)) periodMap.set(period, []);
    periodMap.get(period)!.push(r);
  }

  const temporalTrend =
    periodMap.size >= 2
      ? Array.from(periodMap.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([period, items]) => {
            const [y, m] = period.split('-').map(Number);
            const label = new Intl.DateTimeFormat('fr-FR', {
              month: 'short',
              year: '2-digit',
            }).format(new Date(Date.UTC(y, m - 1, 1)));
            const rs = items.map((i) => i.rating).filter((n): n is number => n !== null);
            const pos = items.filter((i) => i.sentiment === 'positive').length;
            const neg = items.filter((i) => i.sentiment === 'negative').length;
            const positiveRate = (pos / items.length) * 100;
            const negativeRate = (neg / items.length) * 100;
            return {
              period,
              label,
              count: items.length,
              avgRating: rs.length > 0 ? rs.reduce((a, b) => a + b, 0) / rs.length : null,
              positiveRate,
              negativeRate,
              netSentimentScore: Math.round((positiveRate - negativeRate) * 10) / 10,
            };
          })
      : [];

  const dateRange =
    validDates.length > 0
      ? {
          start: new Date(Math.min(...validDates)).toISOString(),
          end: new Date(Math.max(...validDates)).toISOString(),
        }
      : null;

  return {
    validReviewsCount,
    ratedReviewsCount,
    avgRating,
    medianRating,
    minRating,
    maxRating,
    ratingScaleMax,
    ratingDistribution,
    recommendationAvailable,
    recommendationBaseCount: recValues.length,
    recommendationYesCount,
    recommendationRate,
    recommendationUnavailableReason,
    categoryStats,
    departmentStats,
    divisionStats,
    csat,
    temporalTrend,
    dateRange,
    missingRatingsCount,
  };
}
