import type {
  AnalysisInsight,
  AnalyzedReview,
  PriorityLevel,
  QualitativeResult,
  QuantitativeResult,
  RecommendationItem,
  SentimentResult,
} from '../types/analytics';
import { THEME_DEFINITIONS } from './lexicons';

function formatPct(value: number): string {
  return `${value.toFixed(1).replace('.', ',')} %`;
}

function getPriorityLabel(priority: PriorityLevel): string {
  if (priority === 'high') return 'Priorité élevée';
  if (priority === 'medium') return 'Priorité moyenne';
  return 'Priorité faible';
}

const CAUSE_HYPOTHESES: Record<string, string> = {
  product_quality: 'Hypothèse : variation ponctuelle sur certains lots fournisseurs ou contrôle qualité fin de ligne insuffisant.',
  size_fit: 'Hypothèse : écarts de patronage entre gammes ou guide des tailles insuffisamment explicite sur le tombé réel.',
  comfort: 'Hypothèse : coupes rigides, coutures saillantes ou doublures peu respirantes sur certaines références.',
  material: 'Hypothèse : grammage de tissu plus fin qu’attendu ou représentation visuelle insuffisante de l’opacité.',
  design_style: 'Hypothèse : décalage entre l’éclairage photo en ligne et la couleur/coupe perçue à la réception.',
  price_value: 'Hypothèse : perception d’un écart entre le prix affiché et la qualité perçue ou la durabilité.',
  availability: 'Hypothèse : réassort trop tardif sur les tailles cœur de gamme ou synchronisation imparfaite des stocks.',
  delivery: 'Hypothèse : congestion ponctuelle du transporteur ou manque d’information proactive sur le suivi.',
  returns: 'Hypothèse : étapes de retour jugées complexes, frais mal anticipés ou délai de remboursement perçu comme long.',
  customer_service: 'Hypothèse : pics de sollicitations réduisant la réactivité ou l’accompagnement au premier contact.',
  instore_experience: 'Hypothèse : affluence en caisse ou en cabine aux heures de pointe et visibilité limitée des tailles disponibles.',
  online_experience: 'Hypothèse : ergonomie de recherche/filtrage perfectible ou description fiche produit incomplète.',
};

const FOLLOWUP_KPIS: Record<string, string> = {
  product_quality: 'Taux de mentions négatives « Qualité produit » et taux de retour pour défaut.',
  size_fit: 'Part d’avis négatifs « Taille et coupe » et taux d’échange pour erreur de taille.',
  comfort: 'Score d’aspect « Confort » (Retail Aspect Sentiment Score) sur les nouvelles collections.',
  material: 'Score d’aspect « Matière et tissu » et note moyenne sur les gammes concernées.',
  design_style: 'Évolution du taux de satisfaction estimée et du ratio positif sur le thème Design.',
  price_value: 'Score d’aspect « Prix et rapport qualité-prix » et taux de recommandation.',
  availability: 'Part d’avis mentionnant une rupture et taux de disponibilité des tailles clés.',
  delivery: 'Score d’aspect « Livraison » et délai moyen constaté entre commande et réception.',
  returns: 'Part d’avis négatifs « Retours et remboursements » et délai moyen de remboursement.',
  customer_service: 'Score d’aspect « Service client » et délai de première réponse.',
  instore_experience: 'NSS des avis mentionnant le magasin et temps d’attente estimé en caisse.',
  online_experience: 'Score d’aspect « Expérience en ligne » et taux de conversion / abandon.',
};

export function generateRecommendations(
  quantitative: QuantitativeResult,
  sentiment: SentimentResult,
  qualitative: QualitativeResult,
  reviews: AnalyzedReview[]
): RecommendationItem[] {
  const recommendations: RecommendationItem[] = [];
  const total = reviews.length;
  if (total === 0) return [];

  // 1. Theme-driven recommendations from actual negative feedback
  for (const theme of qualitative.themes) {
    if (theme.negativeCount < 2 && !(total < 10 && theme.negativeCount >= 1)) continue;
    if (theme.negativeRate < 18 && theme.negativeCount < 5) continue;

    const def = THEME_DEFINITIONS.find((d) => d.id === theme.id);
    const impactRatio = theme.negativeCount / total;
    let priority: PriorityLevel = 'low';
    if (theme.negativeRate >= 45 || (impactRatio >= 0.12 && theme.negativeCount >= 4)) {
      priority = 'high';
    } else if (theme.negativeRate >= 28 || impactRatio >= 0.05 || theme.negativeCount >= 4) {
      priority = 'medium';
    }

    const ratingNote =
      theme.avgRating !== null && quantitative.ratingScaleMax !== null
        ? ` Note moyenne associée : ${theme.avgRating.toFixed(2).replace('.', ',')}/${quantitative.ratingScaleMax}.`
        : '';

    recommendations.push({
      id: `rec_theme_${theme.id}`,
      title: `Réduire les irritants liés à : ${theme.label}`,
      category: theme.label,
      isPositiveOpportunity: false,
      priority,
      priorityLabel: getPriorityLabel(priority),
      issueOrOpportunity: `Retours négatifs récurrents détectés sur « ${theme.label} » (Score d’aspect : ${theme.aspectScore > 0 ? '+' : ''}${theme.aspectScore}).`,
      evidence: `${theme.negativeCount} avis négatifs sur ${theme.count} commentaires uniques (${theme.mentionsCount} mentions, soit ${formatPct(theme.negativeRate)} du thème et ${formatPct((theme.negativeCount / total) * 100)} du corpus).${ratingNote}`,
      potentialImpact:
        priority === 'high'
          ? 'Fort levier d’amélioration du NSS global et de réduction des retours/réclamations.'
          : priority === 'medium'
            ? 'Amélioration notable de la satisfaction sur un point de contact fréquent.'
            : 'Amélioration ciblée contribuant à la cohérence de l’expérience client.',
      possibleCauseHypothesis:
        CAUSE_HYPOTHESES[theme.id] ??
        'Hypothèse : un écart opérationnel sur cet aspect génère des attentes non satisfaites (à confirmer par audit interne).',
      proposedImprovement:
        def?.actionTemplate ||
        `Mener une revue ciblée sur les causes racines liées à « ${theme.label} » à partir des commentaires clients.`,
      followUpKpi:
        FOLLOWUP_KPIS[theme.id] ?? `Retail Aspect Sentiment Score de « ${theme.label} » et % d’avis négatifs.`,
      relatedMetrics: {
        affectedCount: theme.negativeCount,
        affectedSharePct: (theme.negativeCount / total) * 100,
        avgRating: theme.avgRating,
      },
      supportingQuotes: theme.sampleNegative.slice(0, 3).map((q) => ({
        rowIndex: q.rowIndex,
        comment: q.rawComment,
        sentiment: q.sentiment,
        rating: q.rating,
        category: q.category,
      })),
      sourceThemeId: theme.id,
    });
  }

  // 2. Underperforming categories / departments
  const dimSource =
    quantitative.departmentStats.length >= 2
      ? quantitative.departmentStats
      : quantitative.categoryStats;
  const dimLabel = quantitative.departmentStats.length >= 2 ? 'département' : 'catégorie';

  if (dimSource.length >= 2 && quantitative.avgRating !== null) {
    const overallAvg = quantitative.avgRating;
    const minCatCount = total >= 50 ? 5 : 2;
    const weakCats = dimSource.filter(
      (c) =>
        c.count >= minCatCount &&
        c.avgRating !== null &&
        (overallAvg - c.avgRating >= 0.35 || c.negativeRate >= 35)
    );

    for (const cat of weakCats.slice(0, 2)) {
      const catReviews = reviews
        .filter(
          (r) =>
            (dimLabel === 'département' ? r.department : r.category) === cat.category &&
            r.sentiment === 'negative'
        )
        .sort((a, b) => Math.abs(b.sentimentScore) - Math.abs(a.sentimentScore))
        .slice(0, 3);

      const priority: PriorityLevel =
        (cat.avgRating !== null && overallAvg - cat.avgRating >= 0.7) || cat.negativeRate >= 45
          ? 'high'
          : 'medium';

      const avgTxt =
        cat.avgRating !== null && quantitative.ratingScaleMax !== null
          ? `${cat.avgRating.toFixed(2).replace('.', ',')}/${quantitative.ratingScaleMax} contre ${overallAvg.toFixed(2).replace('.', ',')}/${quantitative.ratingScaleMax} en moyenne`
          : `${formatPct(cat.negativeRate)} d’avis négatifs`;

      recommendations.push({
        id: `rec_cat_${cat.category.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        title: `Auditer le segment « ${cat.category} »`,
        category: `Performance ${dimLabel}`,
        isPositiveOpportunity: false,
        priority,
        priorityLabel: getPriorityLabel(priority),
        issueOrOpportunity: `Le segment « ${cat.category} » sous-performe par rapport à la moyenne globale (${avgTxt}).`,
        evidence: `${cat.count} avis analysés (${formatPct((cat.count / total) * 100)} du corpus), dont ${formatPct(cat.negativeRate)} négatifs${cat.recommendedRate !== null ? ` et ${formatPct(cat.recommendedRate)} de recommandation` : ''}.`,
        potentialImpact: 'Réduire l’écart de performance de ce segment relève directement la satisfaction globale estimée.',
        possibleCauseHypothesis: `Hypothèse : problème localisé de coupe, de qualité matière ou d’adéquation des fiches produit sur « ${cat.category} ».`,
        proposedImprovement: `Réaliser un audit qualité et fiche produit spécifique sur « ${cat.category} » en priorisant les références les plus critiquées.`,
        followUpKpi: `Note moyenne, NSS et taux de recommandation spécifiques au segment « ${cat.category} ».`,
        relatedMetrics: {
          affectedCount: cat.count,
          affectedSharePct: (cat.count / total) * 100,
          avgRating: cat.avgRating,
        },
        supportingQuotes: catReviews.map((q) => ({
          rowIndex: q.rowIndex,
          comment: q.rawComment,
          sentiment: q.sentiment,
          rating: q.rating,
          category: q.category,
        })),
      });
    }
  }

  // 3. Low recommendation rate if column exists and rate < 75%
  if (
    quantitative.recommendationAvailable &&
    quantitative.recommendationRate !== null &&
    quantitative.recommendationRate < 75
  ) {
    const nonRecCount = quantitative.recommendationBaseCount - quantitative.recommendationYesCount;
    const priority: PriorityLevel = quantitative.recommendationRate < 60 ? 'high' : 'medium';
    recommendations.push({
      id: 'rec_nps_low',
      title: 'Renforcer l’intention de recommandation client',
      category: 'Fidélisation',
      isPositiveOpportunity: false,
      priority,
      priorityLabel: getPriorityLabel(priority),
      issueOrOpportunity: `Le taux de recommandation (${formatPct(quantitative.recommendationRate)}) reste inférieur au seuil cible de 75 %.`,
      evidence: `${nonRecCount} clients sur ${quantitative.recommendationBaseCount} réponses valides ne recommandent pas l’article ou l’expérience.`,
      potentialImpact: 'Améliore la rétention, le bouche-à-oreille positif et la valeur vie client.',
      possibleCauseHypothesis: 'Hypothèse : accumulation d’irritants mineurs sur la taille, la qualité ou le suivi post-achat.',
      proposedImprovement: `Traiter en priorité les deux aspects retail ayant le score négatif le plus fort et mettre en place un suivi post-achat ciblé.`,
      followUpKpi: 'Taux de recommandation (Recommended IND) et évolution du NSS.',
      relatedMetrics: {
        affectedCount: nonRecCount,
        affectedSharePct: 100 - quantitative.recommendationRate,
        avgRating: quantitative.avgRating,
      },
      supportingQuotes: reviews
        .filter((r) => r.recommended === false && r.sentiment === 'negative')
        .slice(0, 2)
        .map((q) => ({
          rowIndex: q.rowIndex,
          comment: q.rawComment,
          sentiment: q.sentiment,
          rating: q.rating,
          category: q.category,
        })),
    });
  }

  // 4. Positive opportunities: capitalize on strongest appreciated aspects
  for (const topPos of qualitative.appreciatedAspects.slice(0, 2)) {
    if (topPos.positiveCount < 3 || topPos.positiveRate < 60) continue;
    recommendations.push({
      id: `rec_opp_${topPos.id}`,
      title: `Capitaliser sur l’atout « ${topPos.label} »`,
      category: topPos.label,
      isPositiveOpportunity: true,
      priority: 'low',
      priorityLabel: getPriorityLabel('low'),
      issueOrOpportunity: `Aspect plébiscité de façon constante avec un Retail Aspect Sentiment Score positif de +${topPos.aspectScore}.`,
      evidence: `${topPos.positiveCount} avis positifs sur ${topPos.count} commentaires uniques (${formatPct(topPos.positiveRate)} positifs${topPos.avgRating !== null && quantitative.ratingScaleMax !== null ? `, note moy. ${topPos.avgRating.toFixed(2).replace('.', ',')}/${quantitative.ratingScaleMax}` : ''}).`,
      potentialImpact: 'Renforce la différenciation commerciale et soutient le taux de conversion.',
      possibleCauseHypothesis: 'Hypothèse : adéquation forte entre la promesse produit et l’expérience perçue sur cet aspect.',
      proposedImprovement: `Valoriser cet argument dans les fiches produit, les campagnes marketing et le discours des équipes en magasin.`,
      followUpKpi: `Maintien du Score d’aspect « ${topPos.label} » au-dessus de +${Math.max(20, topPos.aspectScore - 5)}.`,
      relatedMetrics: {
        affectedCount: topPos.positiveCount,
        affectedSharePct: (topPos.positiveCount / total) * 100,
        avgRating: topPos.avgRating,
      },
      supportingQuotes: topPos.samplePositive.slice(0, 2).map((q) => ({
        rowIndex: q.rowIndex,
        comment: q.rawComment,
        sentiment: q.sentiment,
        rating: q.rating,
        category: q.category,
      })),
      sourceThemeId: topPos.id,
    });
  }

  // 5. Fallback notice ONLY if negative reviews exist without thematic concentration
  if (recommendations.filter((r) => !r.isPositiveOpportunity).length === 0 && sentiment.negativeCount > 0) {
    recommendations.push({
      id: 'rec_general_negative',
      title: 'Examiner manuellement les avis négatifs isolés',
      category: 'Veille qualitative',
      isPositiveOpportunity: false,
      priority: sentiment.negativeRate >= 25 ? 'medium' : 'low',
      priorityLabel: getPriorityLabel(sentiment.negativeRate >= 25 ? 'medium' : 'low'),
      issueOrOpportunity: `${sentiment.negativeCount} commentaire(s) négatif(s) détecté(s) sans concentration thématique forte.`,
      evidence: `${formatPct(sentiment.negativeRate)} d’avis négatifs sur ${total} commentaires valides.`,
      potentialImpact: 'Permet de repérer tôt des signaux faibles absents des thèmes standards.',
      possibleCauseHypothesis: 'Hypothèse : insatisfactions ponctuelles ou vocabulaire spécifique hors dictionnaires retail.',
      proposedImprovement: `Relire les verbatims concernés pour identifier d’éventuels problèmes émergents.`,
      followUpKpi: 'Part d’avis négatifs non rattachés à un aspect retail.',
      relatedMetrics: {
        affectedCount: sentiment.negativeCount,
        affectedSharePct: sentiment.negativeRate,
        avgRating: quantitative.avgRating,
      },
      supportingQuotes: reviews
        .filter((r) => r.sentiment === 'negative')
        .slice(0, 2)
        .map((q) => ({
          rowIndex: q.rowIndex,
          comment: q.rawComment,
          sentiment: q.sentiment,
          rating: q.rating,
          category: q.category,
        })),
    });
  }

  const priorityOrder: Record<PriorityLevel, number> = {
    high: 0,
    medium: 1,
    low: 2,
  };

  return recommendations.sort(
    (a, b) =>
      Number(a.isPositiveOpportunity) - Number(b.isPositiveOpportunity) ||
      priorityOrder[a.priority] - priorityOrder[b.priority] ||
      b.relatedMetrics.affectedCount - a.relatedMetrics.affectedCount
  );
}

export function generateKeyInsights(
  quantitative: QuantitativeResult,
  sentiment: SentimentResult,
  qualitative: QualitativeResult
): AnalysisInsight[] {
  const insights: AnalysisInsight[] = [];

  const dominant =
    sentiment.positiveRate >= sentiment.negativeRate && sentiment.positiveRate >= sentiment.neutralRate
      ? 'positif'
      : sentiment.negativeRate >= sentiment.positiveRate && sentiment.negativeRate >= sentiment.neutralRate
        ? 'négatif'
        : 'neutre';
  insights.push({
    id: 'ins_sentiment',
    title: `Tonalité dominante : ${dominant} (NSS ${sentiment.netSentimentScore > 0 ? '+' : ''}${sentiment.netSentimentScore.toFixed(1).replace('.', ',')})`,
    description: `Sur ${sentiment.classifiedCount} commentaires analysés textuellement : ${formatPct(sentiment.positiveRate)} positifs, ${formatPct(sentiment.neutralRate)} neutres et ${formatPct(sentiment.negativeRate)} négatifs.`,
    tone: dominant === 'positif' ? 'positive' : dominant === 'négatif' ? 'negative' : 'neutral',
  });

  if (quantitative.csat.satisfiedRate !== null) {
    insights.push({
      id: 'ins_csat',
      title: `Satisfaction estimée : ${formatPct(quantitative.csat.satisfiedRate)}`,
      description: `${quantitative.csat.satisfiedCount} avis notés 4 ou 5 sur ${quantitative.csat.baseCount} évaluations valides (estimation à partir des notes, non un CSAT direct).`,
      tone: quantitative.csat.satisfiedRate >= 75 ? 'positive' : quantitative.csat.satisfiedRate >= 55 ? 'neutral' : 'negative',
    });
  }

  if (qualitative.appreciatedAspects.length > 0) {
    const best = [...qualitative.themes].sort((a, b) => b.aspectScore - a.aspectScore)[0];
    insights.push({
      id: 'ins_strength',
      title: `Aspect le mieux évalué : ${best.label}`,
      description: `Score d’aspect de ${best.aspectScore > 0 ? '+' : ''}${best.aspectScore} sur ${best.count} avis uniques (${best.mentionsCount} mentions).`,
      tone: 'positive',
    });
  }

  if (qualitative.painPoints.length > 0) {
    const worst = [...qualitative.themes].sort((a, b) => a.aspectScore - b.aspectScore)[0];
    insights.push({
      id: 'ins_pain',
      title: `Aspect le plus sensible : ${worst.label}`,
      description: `Score d’aspect de ${worst.aspectScore > 0 ? '+' : ''}${worst.aspectScore} avec ${worst.negativeCount} avis négatifs (${formatPct(worst.negativeRate)}).`,
      tone: 'negative',
    });
  }

  return insights.slice(0, 5);
}
