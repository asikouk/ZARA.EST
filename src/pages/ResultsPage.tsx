import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  Cell as RechartsCell,
} from 'recharts';
import { Filter, RotateCcw, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/EmptyState';
import { runQuantitativeAnalysis } from '../lib/quantitativeEngine';
import { runQualitativeAnalysis } from '../lib/qualitativeEngine';
import {
  formatDecimal,
  formatNumber,
  formatPercent,
  getSentimentLabelFr,
} from '../lib/formatters';
import type { SentimentLabel } from '../types/analytics';

const SENTIMENT_COLORS = {
  Positif: '#16A34A',
  Neutre: '#D97706',
  Négatif: '#DC2626',
};

export const ResultsPage: React.FC = () => {
  const { analysisResult, validatedDataset, settings, setActivePage } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSentiment, setSelectedSentiment] = useState<'all' | SentimentLabel>('all');

  const categories = useMemo(() => {
    if (!analysisResult) return [];
    const set = new Set<string>();
    for (const r of analysisResult.reviews) {
      if (r.category) set.add(r.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [analysisResult]);

  const filteredReviews = useMemo(() => {
    if (!analysisResult) return [];
    return analysisResult.reviews.filter((r) => {
      if (selectedCategory !== 'all' && r.category !== selectedCategory) return false;
      if (selectedSentiment !== 'all' && r.sentiment !== selectedSentiment) return false;
      return true;
    });
  }, [analysisResult, selectedCategory, selectedSentiment]);

  const isFiltered = selectedCategory !== 'all' || selectedSentiment !== 'all';

  const viewQuant = useMemo(() => {
    if (!analysisResult) return null;
    if (!isFiltered) return analysisResult.quantitative;
    return runQuantitativeAnalysis(
      filteredReviews,
      validatedDataset?.hasRecommended ?? analysisResult.quantitative.recommendationAvailable
    );
  }, [analysisResult, filteredReviews, isFiltered, validatedDataset]);

  const viewQual = useMemo(() => {
    if (!analysisResult) return null;
    if (!isFiltered) return analysisResult.qualitative;
    return runQualitativeAnalysis(filteredReviews, settings.minThemeSupportCount);
  }, [analysisResult, filteredReviews, isFiltered, settings.minThemeSupportCount]);

  const viewSentiment = useMemo(() => {
    if (!analysisResult) return null;
    if (!isFiltered) return analysisResult.sentiment;
    const total = filteredReviews.length;
    const pos = filteredReviews.filter((r) => r.sentiment === 'positive').length;
    const neu = filteredReviews.filter((r) => r.sentiment === 'neutral').length;
    const neg = filteredReviews.filter((r) => r.sentiment === 'negative').length;
    const positiveRate = total > 0 ? (pos / total) * 100 : 0;
    const negativeRate = total > 0 ? (neg / total) * 100 : 0;
    const neutralRate = total > 0 ? (neu / total) * 100 : 0;
    return {
      ...analysisResult.sentiment,
      classifiedCount: total,
      positiveCount: pos,
      neutralCount: neu,
      negativeCount: neg,
      positiveRate,
      neutralRate,
      negativeRate,
      netSentimentScore: Math.round((positiveRate - negativeRate) * 10) / 10,
    };
  }, [analysisResult, filteredReviews, isFiltered]);

  if (!analysisResult || !viewQuant || !viewQual || !viewSentiment) {
    return (
      <EmptyState
        title="Aucun résultat d’analyse disponible"
        description="Les résultats apparaîtront ici dès que vous aurez importé, validé et lancé l’analyse d’un fichier d’avis clients."
        actionLabel={validatedDataset ? 'Lancer l’analyse' : 'Importer un fichier'}
        actionTarget={validatedDataset ? 'analysis' : 'import'}
      />
    );
  }

  const sentimentData = [
    { name: 'Positif', value: viewSentiment.positiveCount },
    { name: 'Neutre', value: viewSentiment.neutralCount },
    { name: 'Négatif', value: viewSentiment.negativeCount },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Header + Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[20px] font-semibold tracking-[-0.015em] text-[#141517]">
            Résultats consolidés
          </h2>
          <p className="mt-1 text-[13.5px] text-[#6B7280]">
            Synthèse cohérente des quatre analyses sur{' '}
            <span className="font-mono tabular-nums font-medium text-[#141517]">
              {formatNumber(filteredReviews.length)}
            </span>{' '}
            avis {isFiltered ? '(sélection filtrée)' : `(${analysisResult.fileName})`}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] mr-1">
            <Filter className="h-3.5 w-3.5" />
            <span>Filtres :</span>
          </div>

          {categories.length > 0 && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-[12.5px] text-[#141517] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="all">Toutes les catégories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF2] p-0.5">
            {(['all', 'positive', 'neutral', 'negative'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSelectedSentiment(s)}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                  selectedSentiment === s
                    ? 'bg-white text-[#141517] shadow-sm'
                    : 'text-[#4B5563] hover:text-[#141517]'
                }`}
              >
                {s === 'all' ? 'Tous' : getSentimentLabelFr(s)}
              </button>
            ))}
          </div>

          {isFiltered && (
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSelectedSentiment('all');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#4B5563] hover:text-[#141517]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Réinitialiser</span>
            </button>
          )}
        </div>
      </div>

      {/* Main KPI Strip (only available indicators shown) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'Avis analysés', value: formatNumber(viewQuant.validReviewsCount), sub: 'Base active' },
          ...(viewQuant.avgRating !== null && viewQuant.ratingScaleMax !== null
            ? [
                {
                  label: `Note moy. /${viewQuant.ratingScaleMax}`,
                  value: `${formatDecimal(viewQuant.avgRating)}/${viewQuant.ratingScaleMax}`,
                  sub: `Méd. ${formatDecimal(viewQuant.medianRating, 1)} · [${viewQuant.minRating}–${viewQuant.maxRating}]`,
                },
              ]
            : []),
          {
            label: 'Positif',
            value: formatPercent(viewSentiment.positiveRate),
            sub: `${formatNumber(viewSentiment.positiveCount)} avis`,
            color: 'text-[#15803D]',
          },
          {
            label: 'Négatif',
            value: formatPercent(viewSentiment.negativeRate),
            sub: `${formatNumber(viewSentiment.negativeCount)} avis`,
            color: 'text-[#B91C1C]',
          },
          {
            label: 'NSS',
            value: `${viewSentiment.netSentimentScore > 0 ? '+' : ''}${formatDecimal(viewSentiment.netSentimentScore, 1)}`,
            sub: 'Positif − Négatif',
            color:
              viewSentiment.netSentimentScore >= 20
                ? 'text-[#15803D]'
                : viewSentiment.netSentimentScore <= -5
                  ? 'text-[#B91C1C]'
                  : 'text-[#B45309]',
          },
          ...(viewQuant.recommendationAvailable && viewQuant.recommendationRate !== null
            ? [
                {
                  label: 'Recommandation',
                  value: formatPercent(viewQuant.recommendationRate),
                  sub: `${formatNumber(viewQuant.recommendationYesCount)}/${formatNumber(viewQuant.recommendationBaseCount)}`,
                  color: 'text-[#1D4ED8]',
                },
              ]
            : []),
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
          >
            <div className="text-[12px] text-[#6B7280]">{kpi.label}</div>
            <div
              className={`mt-1.5 font-mono text-[22px] font-semibold tabular-nums leading-none ${
                kpi.color ?? 'text-[#111214]'
              }`}
            >
              {kpi.value}
            </div>
            <div className="mt-1.5 text-[11.5px] text-[#6B7280]">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Quantitative & Sentiment Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="font-display text-[15px] font-semibold text-[#141517]">
            A. Résultats quantitatifs — Distribution des notes
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
            Fréquences et pourcentages calculés uniquement sur les notes valides.
          </p>
          {viewQuant.ratingDistribution.length > 0 ? (
            <div className="mt-4 h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={viewQuant.ratingDistribution} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={{ stroke: '#E5E7EB' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val, _n, item) => {
                      const num = Number(val ?? 0);
                      const pct = (item?.payload as { percentage?: number } | undefined)?.percentage ?? 0;
                      return [`${formatNumber(num)} avis (${formatPercent(pct)})`, 'Fréquence'];
                    }}
                    contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12.5px' }}
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={52} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-4 flex h-[200px] items-center justify-center rounded-lg bg-[#F9FAFB] text-[13px] text-[#6B7280]">
              Aucune note numérique disponible pour cette sélection.
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="font-display text-[15px] font-semibold text-[#141517]">
            B. Répartition des sentiments
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
            {analysisResult.sentiment.methodName}
          </p>
          {sentimentData.length > 0 ? (
            <div className="mt-4 h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sentimentData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={84}
                    paddingAngle={2}
                  >
                    {sentimentData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={SENTIMENT_COLORS[entry.name as keyof typeof SENTIMENT_COLORS]}
                        stroke="none"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => {
                      const num = Number(val ?? 0);
                      return [
                        `${formatNumber(num)} avis (${formatPercent((num / Math.max(1, viewSentiment.classifiedCount)) * 100)})`,
                        String(name ?? ''),
                      ];
                    }}
                    contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12.5px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-4 flex h-[200px] items-center justify-center rounded-lg bg-[#F9FAFB] text-[13px] text-[#6B7280]">
              Aucun avis dans ce filtre.
            </div>
          )}
          <div className="mt-2 flex items-center justify-center gap-5 text-[12px] text-[#4B5563]">
            <span>Positif : {formatPercent(viewSentiment.positiveRate)}</span>
            <span>Neutre : {formatPercent(viewSentiment.neutralRate)}</span>
            <span>Négatif : {formatPercent(viewSentiment.negativeRate)}</span>
          </div>
        </div>
      </div>

      {/* Stacked Sentiment Comparison Chart (when categories/departments exist) */}
      {(viewQuant.departmentStats.length >= 2 || viewQuant.categoryStats.length >= 2) && (
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <h3 className="font-display text-[15px] font-semibold text-[#111214]">
            Comparaison des opinions par segment
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
            {viewQuant.departmentStats.length >= 2
              ? 'Proportion d’avis positifs, neutres et négatifs par département.'
              : 'Proportion d’avis positifs, neutres et négatifs par catégorie.'}
          </p>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={(viewQuant.departmentStats.length >= 2
                  ? viewQuant.departmentStats
                  : viewQuant.categoryStats
                )
                  .slice(0, 8)
                  .map((c) => ({
                    name: c.category.length > 18 ? `${c.category.slice(0, 16)}…` : c.category,
                    fullName: c.category,
                    Positif: Number(c.positiveRate.toFixed(1)),
                    Neutre: Number(c.neutralRate.toFixed(1)),
                    Négatif: Number(c.negativeRate.toFixed(1)),
                    count: c.count,
                  }))}
                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4B5563' }} axisLine={{ stroke: '#E5E7EB' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  formatter={(value, name) => [formatPercent(Number(value ?? 0)), String(name ?? '')]}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12.5px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                <Bar dataKey="Positif" stackId="s" fill="#16A34A" maxBarSize={44} />
                <Bar dataKey="Neutre" stackId="s" fill="#D97706" maxBarSize={44} />
                <Bar dataKey="Négatif" stackId="s" fill="#DC2626" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Category Comparison Table (when available) */}
      {viewQuant.categoryStats.length > 0 && (
        <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
          <div className="border-b border-[#E5E7EB] px-6 py-4">
            <h3 className="font-display text-[15px] font-semibold text-[#141517]">
              Comparaison détaillée par catégorie
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              Indicateurs calculés sur chaque catégorie présente dans la sélection active.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F9FAFB] text-[#6B7280] border-b border-[#E5E7EB]">
                <tr>
                  <th className="px-6 py-2.5 font-medium">Catégorie</th>
                  <th className="px-4 py-2.5 font-medium text-right">Avis</th>
                  <th className="px-4 py-2.5 font-medium text-right">Note moy.</th>
                  <th className="px-4 py-2.5 font-medium text-right">Médiane</th>
                  <th className="px-4 py-2.5 font-medium text-right">Positif</th>
                  <th className="px-4 py-2.5 font-medium text-right">Négatif</th>
                  {viewQuant.recommendationAvailable && (
                    <th className="px-6 py-2.5 font-medium text-right">Recommandé</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {viewQuant.categoryStats.map((cat) => (
                  <tr key={cat.category} className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-2.5 font-medium text-[#141517]">{cat.category}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#374151]">
                      {formatNumber(cat.count)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#141517]">
                      {cat.avgRating !== null && viewQuant.ratingScaleMax !== null
                        ? `${formatDecimal(cat.avgRating)}/${viewQuant.ratingScaleMax}`
                        : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#6B7280]">
                      {cat.medianRating !== null && viewQuant.ratingScaleMax !== null
                        ? `${formatDecimal(cat.medianRating, 1)}/${viewQuant.ratingScaleMax}`
                        : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#15803D]">
                      {formatPercent(cat.positiveRate)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#B91C1C]">
                      {formatPercent(cat.negativeRate)}
                    </td>
                    {viewQuant.recommendationAvailable && (
                      <td className="px-6 py-2.5 text-right font-mono tabular-nums text-[#1D4ED8]">
                        {formatPercent(cat.recommendedRate)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* CSAT / Taux de satisfaction estimée */}
      {viewQuant.csat.satisfiedRate !== null && (
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 text-[15.5px] font-display font-semibold text-[#111214]">
                <CheckCircle2 className="h-4.5 w-4.5 text-[#16A34A]" />
                <h3>{viewQuant.csat.label}</h3>
              </div>
              <p className="mt-1 text-[12.5px] text-[#6B7280] max-w-3xl">
                {viewQuant.csat.methodExplanation}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono text-[26px] font-semibold text-[#111214] tabular-nums leading-none">
                {formatPercent(viewQuant.csat.satisfiedRate)}
              </div>
              <div className="mt-1 text-[11.5px] text-[#6B7280]">
                sur {formatNumber(viewQuant.csat.baseCount)} évaluations notées
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
              <div
                className="bg-[#16A34A] transition-all duration-300"
                style={{ width: `${viewQuant.csat.satisfiedRate}%` }}
                title={`Satisfaits (notes 4–5) : ${formatPercent(viewQuant.csat.satisfiedRate)}`}
              />
              <div
                className="bg-[#DC2626] transition-all duration-300"
                style={{ width: `${viewQuant.csat.unsatisfiedRate ?? 0}%` }}
                title={`Non satisfaits (notes 1–3) : ${formatPercent(viewQuant.csat.unsatisfiedRate ?? 0)}`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
              <span className="text-[#15803D] font-medium">
                Satisfaits (notes 4 et 5) : {formatNumber(viewQuant.csat.satisfiedCount)} avis (
                {formatPercent(viewQuant.csat.satisfiedRate)})
              </span>
              <span className="text-[#B91C1C] font-medium">
                Non satisfaits (notes 1, 2 et 3) : {formatNumber(viewQuant.csat.unsatisfiedCount)}{' '}
                avis ({formatPercent(viewQuant.csat.unsatisfiedRate ?? 0)})
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Retail Aspect Sentiment Score + Heatmap Aspect x Sentiment */}
      {viewQual.themes.length > 0 && (
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-[16px] font-semibold text-[#111214]">
                Retail Aspect Sentiment Score
              </h3>
              <p className="mt-1 text-[12.5px] text-[#6B7280]">
                Indicateur de −100 à +100 mesurant l’équilibre entre avis positifs et avis négatifs sur chaque sujet, calculé uniquement sur les commentaires uniques.
              </p>
            </div>
            <button
              onClick={() => setActivePage('qualitative')}
              className="text-[12.5px] font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap"
            >
              Voir les verbatims →
            </button>
          </div>

          {/* Highlights strip: Best / Worst / Most mentioned */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-[13px]">
            {(() => {
              const best = [...viewQual.themes].sort((a, b) => b.aspectScore - a.aspectScore)[0];
              const worst = [...viewQual.themes].sort((a, b) => a.aspectScore - b.aspectScore)[0];
              const topMention = [...viewQual.themes].sort((a, b) => b.mentionsCount - a.mentionsCount)[0];
              return (
                <>
                  <div className="rounded-lg bg-[#F0FDF4] p-3.5 border border-[#DCFCE7]">
                    <div className="text-[11.5px] font-medium text-[#15803D]">Aspect le mieux évalué</div>
                    <div className="mt-1 font-semibold text-[#111214]">{best.label}</div>
                    <div className="mt-0.5 font-mono text-[12px] text-[#15803D] tabular-nums">
                      Score {best.aspectScore > 0 ? `+${best.aspectScore}` : best.aspectScore} · {best.count} avis
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#FEF2F2] p-3.5 border border-[#FEE2E2]">
                    <div className="text-[11.5px] font-medium text-[#B91C1C]">Aspect le plus problématique</div>
                    <div className="mt-1 font-semibold text-[#111214]">{worst.label}</div>
                    <div className="mt-0.5 font-mono text-[12px] text-[#B91C1C] tabular-nums">
                      Score {worst.aspectScore > 0 ? `+${worst.aspectScore}` : worst.aspectScore} · {worst.negativeCount} nég.
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#EFF6FF] p-3.5 border border-[#DBEAFE]">
                    <div className="text-[11.5px] font-medium text-[#1D4ED8]">Plus fréquemment mentionné</div>
                    <div className="mt-1 font-semibold text-[#111214]">{topMention.label}</div>
                    <div className="mt-0.5 font-mono text-[12px] text-[#1D4ED8] tabular-nums">
                      {topMention.mentionsCount} mentions · {topMention.count} avis uniques
                    </div>
                  </div>
                </>
              );
            })()}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Horizontal Score Bar Chart */}
            <div className="lg:col-span-6">
              <div className="text-[13px] font-semibold text-[#111214] mb-3">
                Classement horizontal des scores d’aspect
              </div>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[...viewQual.themes]
                      .sort((a, b) => b.aspectScore - a.aspectScore)
                      .slice(0, 10)
                      .map((t) => ({
                        name: t.label.length > 20 ? `${t.label.slice(0, 18)}…` : t.label,
                        fullName: t.label,
                        score: t.aspectScore,
                      }))}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F3F4F6" />
                    <XAxis type="number" domain={[-100, 100]} tick={{ fontSize: 11.5, fill: '#6B7280' }} axisLine={{ stroke: '#E5E7EB' }} tickLine={false} />
                    <YAxis type="category" dataKey="name" width={135} tick={{ fontSize: 11.5, fill: '#374151' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(val) => {
                        const n = Number(val ?? 0);
                        return [`${n > 0 ? '+' : ''}${n}`, 'Score d’aspect'];
                      }}
                      labelFormatter={(label, payload) =>
                        String((payload?.[0]?.payload as { fullName?: string } | undefined)?.fullName ?? label ?? '')
                      }
                      contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12.5px' }}
                    />
                    <Bar dataKey="score" radius={[4, 4, 4, 4]} barSize={16}>
                      {[...viewQual.themes]
                        .sort((a, b) => b.aspectScore - a.aspectScore)
                        .slice(0, 10)
                        .map((entry) => (
                          <RechartsCell
                            key={entry.id}
                            fill={entry.aspectScore >= 0 ? '#16A34A' : '#DC2626'}
                          />
                        ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Heatmap Aspect × Sentiment */}
            <div className="lg:col-span-6 overflow-x-auto">
              <div className="text-[13px] font-semibold text-[#111214] mb-3">
                Heatmap Aspect × Sentiment
              </div>
              <table className="w-full text-left text-[12px] border-separate border-spacing-1">
                <thead>
                  <tr className="text-[#6B7280]">
                    <th className="py-1.5 pr-2 font-medium">Aspect</th>
                    <th className="py-1.5 px-2 text-center font-medium">Positif</th>
                    <th className="py-1.5 px-2 text-center font-medium">Neutre</th>
                    <th className="py-1.5 px-2 text-center font-medium">Négatif</th>
                    <th className="py-1.5 pl-2 text-right font-medium">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {viewQual.themes.slice(0, 10).map((t) => (
                    <tr key={t.id}>
                      <td className="py-1.5 pr-2 font-medium text-[#111214] whitespace-nowrap">
                        {t.label}
                        <span className="ml-1.5 font-mono text-[10.5px] text-[#9CA3AF]">
                          ({t.count}/{t.mentionsCount}m)
                        </span>
                      </td>
                      <td
                        className="rounded px-2 py-1.5 text-center font-mono tabular-nums text-[#14532D]"
                        style={{
                          backgroundColor: `rgba(22, 163, 74, ${0.08 + (t.positiveRate / 100) * 0.42})`,
                        }}
                      >
                        {formatPercent(t.positiveRate, 0)}
                      </td>
                      <td
                        className="rounded px-2 py-1.5 text-center font-mono tabular-nums text-[#78350F]"
                        style={{
                          backgroundColor: `rgba(217, 119, 6, ${0.06 + (t.neutralRate / 100) * 0.4})`,
                        }}
                      >
                        {formatPercent(t.neutralRate, 0)}
                      </td>
                      <td
                        className="rounded px-2 py-1.5 text-center font-mono tabular-nums text-[#7F1D1D]"
                        style={{
                          backgroundColor: `rgba(220, 38, 38, ${0.06 + (t.negativeRate / 100) * 0.45})`,
                        }}
                      >
                        {formatPercent(t.negativeRate, 0)}
                      </td>
                      <td
                        className={`py-1.5 pl-2 text-right font-mono font-semibold tabular-nums ${
                          t.aspectScore > 0
                            ? 'text-[#15803D]'
                            : t.aspectScore < 0
                              ? 'text-[#B91C1C]'
                              : 'text-[#6B7280]'
                        }`}
                      >
                        {t.aspectScore > 0 ? `+${t.aspectScore}` : t.aspectScore}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-[11px] text-[#9CA3AF]">
                Légende parenthèses : (commentaires uniques / mentions totales).
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Themes Summary & Qualitative Observations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-[15px] font-semibold text-[#141517]">
                C. Principaux thèmes clients détectés
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                Seuls les thèmes étayés par des commentaires réels sont affichés.
              </p>
            </div>
            <button
              onClick={() => setActivePage('qualitative')}
              className="text-[12px] font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap"
            >
              Ouvrir l’analyse qualitative →
            </button>
          </div>

          {viewQual.themes.length > 0 ? (
            <div className="mt-4 space-y-3">
              {viewQual.themes.slice(0, 7).map((theme) => (
                <div key={theme.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-[#141517]">{theme.label}</span>
                    <span className="font-mono text-[12px] text-[#6B7280] tabular-nums">
                      {formatNumber(theme.count)} avis · {formatPercent(theme.positiveRate, 0)} pos. ·{' '}
                      {formatPercent(theme.negativeRate, 0)} nég.
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                    <div
                      className="bg-[#16A34A]"
                      style={{ width: `${theme.positiveRate}%` }}
                    />
                    <div
                      className="bg-[#D97706]"
                      style={{
                        width: `${Math.max(0, 100 - theme.positiveRate - theme.negativeRate)}%`,
                      }}
                    />
                    <div
                      className="bg-[#DC2626]"
                      style={{ width: `${theme.negativeRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-[13px] text-[#6B7280]">
              Aucun thème ne dépasse le seuil de support minimal pour cette sélection.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-[15px] font-semibold text-[#141517]">
              D. Enseignements et actions recommandées
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              Synthèse issue de l’ensemble du jeu de données analysé.
            </p>

            <ul className="mt-4 space-y-3 divide-y divide-[#F3F4F6]">
              {analysisResult.recommendations.slice(0, 3).map((rec) => (
                <li key={rec.id} className="pt-3 first:pt-0">
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-medium text-[#6B7280]">{rec.category}</span>
                    <span
                      className={`font-medium ${
                        rec.priority === 'high'
                          ? 'text-[#B91C1C]'
                          : rec.priority === 'medium'
                            ? 'text-[#B45309]'
                            : 'text-[#1D4ED8]'
                      }`}
                    >
                      {rec.priorityLabel}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[13.5px] font-semibold text-[#141517]">
                    {rec.title}
                  </div>
                  <p className="mt-1 text-[12.5px] text-[#4B5563] leading-relaxed">
                    {rec.evidence}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => setActivePage('recommendations')}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#141517] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#2A2D33] transition-colors"
          >
            <span>Voir toutes les recommandations</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
