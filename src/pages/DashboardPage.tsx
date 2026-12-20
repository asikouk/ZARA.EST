import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  MessageSquareText,
  SmilePlus,
  Frown,
  MinusCircle,
  Star,
  ThumbsUp,
  Upload,
  Gauge,
  Info,
  Lightbulb,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { KpiCard } from '../components/KpiCard';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { getSourceTypeLabel } from '../lib/csvParser';
import {
  formatDateTime,
  formatDecimal,
  formatNumber,
  formatPercent,
} from '../lib/formatters';

const HERO_IMAGE = '/src/assets/images/fashion_editorial_hero_1797804649926.jpg';

const SENTIMENT_COLORS = {
  Positif: '#16A34A',
  Neutre: '#D97706',
  Négatif: '#DC2626',
};

type CompareDimension = 'department' | 'category' | 'division';

export const DashboardPage: React.FC = () => {
  const {
    analysisResult,
    validatedDataset,
    rawDataset,
    setActivePage,
    workflowStatus,
  } = useApp();
  const [heroError, setHeroError] = useState(false);
  const [compareDim, setCompareDim] = useState<CompareDimension>('department');

  const availableDimensions = useMemo(() => {
    if (!analysisResult) return [] as Array<{ id: CompareDimension; label: string }>;
    const dims: Array<{ id: CompareDimension; label: string }> = [];
    if (analysisResult.quantitative.departmentStats.length >= 2) {
      dims.push({ id: 'department', label: 'Départements' });
    }
    if (analysisResult.quantitative.categoryStats.length >= 2) {
      dims.push({ id: 'category', label: 'Catégories' });
    }
    if (analysisResult.quantitative.divisionStats.length >= 2) {
      dims.push({ id: 'division', label: 'Divisions' });
    }
    return dims;
  }, [analysisResult]);

  const activeDim: CompareDimension | null = useMemo(() => {
    if (availableDimensions.length === 0) return null;
    if (availableDimensions.some((d) => d.id === compareDim)) return compareDim;
    return availableDimensions[0].id;
  }, [availableDimensions, compareDim]);

  if (!analysisResult) {
    const primaryCta =
      workflowStatus === 'validated'
        ? { label: 'Lancer l’analyse', page: 'analysis' as const }
        : workflowStatus === 'imported'
          ? { label: 'Finaliser la validation', page: 'import' as const }
          : { label: 'Importer un fichier', page: 'import' as const };

    return (
      <div className="space-y-8">
        <WorkflowStepper />

        {/* Fashion-inspired Executive Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_12px_rgba(16,24,40,0.04)]">
          <div className="lg:col-span-6 flex flex-col justify-between p-8 sm:p-11">
            <div>
              <div className="text-[12px] font-medium text-[#6B7280]">
                Intelligence client mode & retail · Projet académique indépendant
              </div>
              <h2 className="mt-3 font-display text-[30px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-[1.12] text-[#111214] [text-wrap:balance]">
                L’élégance de la donnée au service de l’expérience client.
              </h2>
              <p className="mt-4 text-[14.5px] leading-relaxed text-[#4B5563] max-w-[54ch]">
                Importez votre fichier d’avis clients (déjà préparé ou à préparer) pour révéler la
                tonalité des retours, les sujets déterminants et des recommandations concrètes, prêtes à présenter.
              </p>

              {rawDataset && (
                <div className="mt-6 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-[13px] text-[#374151]">
                  <span className="font-medium text-[#111214]">Fichier actif :</span>{' '}
                  {rawDataset.fileName} ·{' '}
                  <span className="font-mono tabular-nums">
                    {formatNumber(
                      validatedDataset ? validatedDataset.validRows.length : rawDataset.rows.length
                    )}
                  </span>{' '}
                  {validatedDataset ? 'avis validés prêts à analyser' : 'lignes à valider'}
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setActivePage(primaryCta.page)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#111214] px-5 py-2.5 text-[13.5px] font-medium text-white shadow-[0_4px_14px_rgba(17,18,20,0.18)] hover:bg-[#24262B] transition-all duration-150 whitespace-nowrap"
              >
                {workflowStatus === 'empty' && <Upload className="h-4 w-4" />}
                <span>{primaryCta.label}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => setActivePage('help')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-[13.5px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors whitespace-nowrap"
              >
                Guide et formats acceptés
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[410px] bg-[#ECEEF1] border-t lg:border-t-0 lg:border-l border-[#E5E7EB]">
            {!heroError ? (
              <img
                src={HERO_IMAGE}
                alt="Composition éditoriale minimaliste mêlant textile mode et géométrie analytique"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center p-10 bg-[#F3F4F6]">
                <BarChart3 className="h-14 w-14 text-[#9CA3AF]" />
              </div>
            )}
          </div>
        </section>

        {/* Four Complementary Analyses Strip */}
        <section>
          <h3 className="font-display text-[15.5px] font-semibold text-[#111214] mb-3.5">
            Quatre analyses complémentaires, claires et défendables à l’oral
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                num: '01',
                title: 'Analyse quantitative',
                desc: 'Notes sur 5, fréquences, moyennes et répartitions par catégorie ou département.',
                icon: BarChart3,
              },
              {
                num: '02',
                title: 'Analyse des sentiments',
                desc: 'Polarité positive, négative et neutre calculée depuis le texte réel et indicateur NSS.',
                icon: SmilePlus,
              },
              {
                num: '03',
                title: 'Analyse qualitative',
                desc: 'Nuage de mots, Top 10 fréquences, principaux thèmes et classement des problèmes.',
                icon: MessageSquareText,
              },
              {
                num: '04',
                title: 'Recommandations',
                desc: 'Constats, preuves chiffrées, actions concrètes et niveaux de priorité.',
                icon: Lightbulb,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.num}
                  className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-all duration-200 hover:-translate-y-[1px] hover:shadow-[0_8px_22px_rgba(16,24,40,0.05)]"
                >
                  <div className="flex items-center justify-between text-[#6B7280]">
                    <span className="font-mono text-[12px] font-medium tabular-nums">
                      {item.num}
                    </span>
                    <Icon className="h-4 w-4 text-[#4B5563]" />
                  </div>
                  <h4 className="mt-3 font-display text-[14.5px] font-semibold text-[#111214]">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Data Integrity Banner */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 text-[#2563EB] shrink-0" />
            <p className="text-[13px] leading-relaxed text-[#4B5563]">
              Aucun avis fictif n’est affiché. Tous les indicateurs, graphiques et recommandations sont
              calculés uniquement à partir du fichier que vous importez.
            </p>
          </div>
          <button
            onClick={() => setActivePage('import')}
            className="text-[13px] font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Importer un fichier →
          </button>
        </section>
      </div>
    );
  }

  const { quantitative, sentiment, qualitative, insights, recommendations } =
    analysisResult;

  const sentimentDonutData = [
    { name: 'Positif', value: sentiment.positiveCount, pct: sentiment.positiveRate },
    { name: 'Neutre', value: sentiment.neutralCount, pct: sentiment.neutralRate },
    { name: 'Négatif', value: sentiment.negativeCount, pct: sentiment.negativeRate },
  ].filter((d) => d.value > 0);

  const ratingChartData = quantitative.ratingDistribution.map((d) => ({
    label: d.label,
    count: d.count,
    percentage: Number(d.percentage.toFixed(1)),
  }));

  const rawDimStats =
    activeDim === 'department'
      ? quantitative.departmentStats
      : activeDim === 'division'
        ? quantitative.divisionStats
        : activeDim === 'category'
          ? quantitative.categoryStats
          : [];

  const comparisonData = rawDimStats.slice(0, 8).map((c) => ({
    name: c.category.length > 20 ? `${c.category.slice(0, 18)}…` : c.category,
    fullName: c.category,
    Positif: Number(c.positiveRate.toFixed(1)),
    Neutre: Number(c.neutralRate.toFixed(1)),
    Négatif: Number(c.negativeRate.toFixed(1)),
    count: c.count,
    avgRating: c.avgRating,
  }));

  const nssVal = sentiment.netSentimentScore;
  const nssFormatted = `${nssVal > 0 ? '+' : ''}${formatDecimal(nssVal, 1)}`;
  const nssTone = nssVal >= 20 ? 'positive' : nssVal <= -5 ? 'negative' : 'neutral';

  // Only render KPIs that are actually available in the dataset!
  const kpiCards = [
    {
      key: 'total',
      title: 'Avis analysés',
      value: formatNumber(quantitative.validReviewsCount),
      description: validatedDataset
        ? `Sur ${formatNumber(validatedDataset.importedRows)} lignes importées (${formatNumber(validatedDataset.rejectedRows.length)} exclues).`
        : 'Commentaires valides analysés.',
      icon: MessageSquareText,
      tone: 'analytical' as const,
      progressPct: null,
    },
    ...(quantitative.avgRating !== null && quantitative.ratingScaleMax !== null
      ? [
          {
            key: 'rating',
            title: `Note moyenne sur ${quantitative.ratingScaleMax}`,
            value: `${formatDecimal(quantitative.avgRating)}/${quantitative.ratingScaleMax}`,
            description: `Médiane : ${formatDecimal(quantitative.medianRating, 1)}/${quantitative.ratingScaleMax} (${formatNumber(quantitative.ratedReviewsCount)} notes).`,
            icon: Star,
            tone: 'default' as const,
            progressPct: (quantitative.avgRating / quantitative.ratingScaleMax) * 100,
          },
        ]
      : []),
    {
      key: 'pos',
      title: 'Taux d’avis positifs',
      value: formatPercent(sentiment.positiveRate),
      description: `${formatNumber(sentiment.positiveCount)} commentaires positifs.`,
      icon: SmilePlus,
      tone: 'positive' as const,
      progressPct: sentiment.positiveRate,
    },
    {
      key: 'neg',
      title: 'Taux d’avis négatifs',
      value: formatPercent(sentiment.negativeRate),
      description: `${formatNumber(sentiment.negativeCount)} commentaires négatifs.`,
      icon: Frown,
      tone: 'negative' as const,
      progressPct: sentiment.negativeRate,
    },
    {
      key: 'neu',
      title: 'Taux d’avis neutres',
      value: formatPercent(sentiment.neutralRate),
      description: `${formatNumber(sentiment.neutralCount)} commentaires factuels ou nuancés.`,
      icon: MinusCircle,
      tone: 'neutral' as const,
      progressPct: sentiment.neutralRate,
    },
    {
      key: 'nss',
      title: 'NSS (Net Sentiment Score)',
      value: nssFormatted,
      description: `Équilibre entre avis positifs et négatifs (−100 à +100).`,
      icon: Gauge,
      tone: nssTone as 'positive' | 'negative' | 'neutral',
      progressPct: (nssVal + 100) / 2,
    },
    ...(quantitative.csat.satisfiedRate !== null
      ? [
          {
            key: 'csat',
            title: 'Taux de satisfaction estimée',
            value: formatPercent(quantitative.csat.satisfiedRate),
            description: `Notes 4 et 5 sur ${formatNumber(quantitative.csat.baseCount)} évaluations (non un CSAT direct).`,
            icon: CheckCircle2,
            tone:
              quantitative.csat.satisfiedRate >= 75
                ? ('positive' as const)
                : quantitative.csat.satisfiedRate >= 55
                  ? ('neutral' as const)
                  : ('negative' as const),
            progressPct: quantitative.csat.satisfiedRate,
          },
        ]
      : []),
    ...(quantitative.recommendationAvailable && quantitative.recommendationRate !== null
      ? [
          {
            key: 'rec',
            title: 'Taux de recommandation',
            value: formatPercent(quantitative.recommendationRate),
            description: `${formatNumber(quantitative.recommendationYesCount)} oui sur ${formatNumber(quantitative.recommendationBaseCount)} réponses valides.`,
            icon: ThumbsUp,
            tone: 'analytical' as const,
            progressPct: quantitative.recommendationRate,
          },
        ]
      : []),
    {
      key: 'aspects',
      title: 'Aspects retail identifiés',
      value: formatNumber(qualitative.themes.length),
      description: `Thèmes réellement détectés dans les commentaires clients.`,
      icon: Layers,
      tone: 'default' as const,
      progressPct: null,
    },
  ];

  return (
    <div className="space-y-6">
      <WorkflowStepper />

      {/* Active Dataset Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white px-5 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#374151]">
            <span className="font-semibold text-[#111214] truncate">
              {analysisResult.fileName}
            </span>
            <span className="text-[#D1D5DB]" aria-hidden="true">·</span>
            <span className="text-[#6B7280]">{getSourceTypeLabel(analysisResult.sourceType)}</span>
            <span className="text-[#D1D5DB]" aria-hidden="true">·</span>
            <span className="text-[#6B7280] tabular-nums">
              {formatDateTime(analysisResult.completedAt)}
            </span>
          </div>
          {analysisResult.sourceType === 'sector' && (
            <p className="mt-0.5 text-[12px] text-[#B45309]">
              Jeu de données sectoriel mode/e-commerce : ne constitue pas une base authentifiée
              d’avis ZARA.
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActivePage('results')}
            className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors whitespace-nowrap"
          >
            Résultats détaillés
          </button>
          <button
            onClick={() => setActivePage('reports')}
            className="rounded-lg bg-[#111214] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#24262B] transition-colors whitespace-nowrap"
          >
            Exporter
          </button>
        </div>
      </div>

      {/* Essential KPIs (only available metrics rendered) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <KpiCard
            key={card.key}
            title={card.title}
            value={card.value}
            description={card.description}
            icon={card.icon}
            tone={card.tone}
            progressPct={card.progressPct}
          />
        ))}
      </div>

      {/* A. Vue d'ensemble : Donut Sentiment + Bar Distribution des notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className={`${ratingChartData.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'} rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col shadow-[0_1px_2px_rgba(16,24,40,0.03)]`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
                Répartition des sentiments
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                {sentiment.methodName}
              </p>
            </div>
            <button
              onClick={() => setActivePage('qualitative')}
              className="text-[12px] font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap"
            >
              Explorer
            </button>
          </div>

          <div className="mt-4 h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sentimentDonutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={64}
                  outerRadius={94}
                  paddingAngle={2.5}
                >
                  {sentimentDonutData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={SENTIMENT_COLORS[entry.name as keyof typeof SENTIMENT_COLORS]}
                      stroke="none"
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => {
                    const num = Number(value ?? 0);
                    return [
                      `${formatNumber(num)} avis (${formatPercent((num / Math.max(1, sentiment.classifiedCount)) * 100)})`,
                      String(name ?? ''),
                    ];
                  }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12.5px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#F3F4F6] pt-3.5 text-center">
            {[
              { label: 'Positif', count: sentiment.positiveCount, pct: sentiment.positiveRate, color: '#16A34A' },
              { label: 'Neutre', count: sentiment.neutralCount, pct: sentiment.neutralRate, color: '#D97706' },
              { label: 'Négatif', count: sentiment.negativeCount, pct: sentiment.negativeRate, color: '#DC2626' },
            ].map((item) => (
              <div key={item.label}>
                <div className="inline-flex items-center gap-1.5 text-[12px] text-[#6B7280]">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span>{item.label}</span>
                </div>
                <div className="mt-0.5 font-mono text-[14.5px] font-semibold text-[#111214] tabular-nums">
                  {formatPercent(item.pct)}
                </div>
                <div className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                  {formatNumber(item.count)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {ratingChartData.length > 0 && (
          <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
              Distribution des notes
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              {formatNumber(quantitative.ratedReviewsCount)} notes valides (étendue{' '}
              {quantitative.minRating} à {quantitative.maxRating}).
            </p>
            <div className="mt-4 h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ratingChartData} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#6B7280' }}
                    axisLine={{ stroke: '#E5E7EB' }}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value, _n, item) => {
                      const num = Number(value ?? 0);
                      const pct =
                        (item?.payload as { percentage?: number } | undefined)?.percentage ?? 0;
                      return [`${formatNumber(num)} avis (${formatPercent(pct)})`, 'Fréquence'];
                    }}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E5E7EB',
                      fontSize: '12.5px',
                    }}
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={56} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* B. Comparaison : Horizontal Sentiment + Stacked Bar Chart */}
      {comparisonData.length >= 2 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-[16px] font-semibold text-[#111214]">
                Comparaison du sentiment par{' '}
                {activeDim === 'department'
                  ? 'département'
                  : activeDim === 'division'
                    ? 'division'
                    : 'catégorie'}
              </h3>
              <p className="text-[12.5px] text-[#6B7280]">
                Analyse comparative issue des colonnes disponibles dans votre jeu de données.
              </p>
            </div>

            {availableDimensions.length >= 2 && (
              <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF2] p-0.5">
                {availableDimensions.map((dim) => (
                  <button
                    key={dim.id}
                    onClick={() => setCompareDim(dim.id)}
                    className={`rounded-md px-3 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                      activeDim === dim.id
                        ? 'bg-white text-[#111214] shadow-sm'
                        : 'text-[#4B5563] hover:text-[#111214]'
                    }`}
                  >
                    {dim.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Horizontal Bar Chart: Positive Sentiment Rate */}
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <h4 className="font-display text-[14.5px] font-semibold text-[#111214]">
                Taux de sentiment positif (%)
              </h4>
              <p className="mt-0.5 text-[12px] text-[#6B7280]">
                Comparaison horizontale des segments les plus volumineux.
              </p>
              <div className="mt-4 h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparisonData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F3F4F6" />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: '#6B7280' }}
                      axisLine={{ stroke: '#E5E7EB' }}
                      tickLine={false}
                      unit="%"
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={125}
                      tick={{ fontSize: 12, fill: '#374151' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [formatPercent(Number(value ?? 0)), 'Sentiment positif']}
                      labelFormatter={(label, payload) => {
                        const row = payload?.[0]?.payload as
                          | { fullName?: string; count?: number }
                          | undefined;
                        return row?.fullName
                          ? `${row.fullName} (${formatNumber(row.count ?? 0)} avis)`
                          : String(label ?? '');
                      }}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #E5E7EB',
                        fontSize: '12.5px',
                      }}
                    />
                    <Bar dataKey="Positif" fill="#16A34A" radius={[0, 6, 6, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Stacked Bar Chart: Positive / Neutral / Negative */}
            <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <h4 className="font-display text-[14.5px] font-semibold text-[#111214]">
                Répartition empilée (Positif / Neutre / Négatif)
              </h4>
              <p className="mt-0.5 text-[12px] text-[#6B7280]">
                Proportion exacte d’avis positifs, neutres et négatifs sur chaque segment.
              </p>
              <div className="mt-4 h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparisonData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11.5, fill: '#4B5563' }}
                      axisLine={{ stroke: '#E5E7EB' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: '#6B7280' }}
                      axisLine={false}
                      tickLine={false}
                      unit="%"
                    />
                    <Tooltip
                      formatter={(value, name) => [
                        formatPercent(Number(value ?? 0)),
                        String(name ?? ''),
                      ]}
                      labelFormatter={(label, payload) => {
                        const row = payload?.[0]?.payload as
                          | { fullName?: string; count?: number }
                          | undefined;
                        return row?.fullName
                          ? `${row.fullName} (${formatNumber(row.count ?? 0)} avis)`
                          : String(label ?? '');
                      }}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #E5E7EB',
                        fontSize: '12.5px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                    <Bar dataKey="Positif" stackId="s" fill="#16A34A" maxBarSize={42} />
                    <Bar dataKey="Neutre" stackId="s" fill="#D97706" maxBarSize={42} />
                    <Bar
                      dataKey="Négatif"
                      stackId="s"
                      fill="#DC2626"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Real Temporal Evolution — ONLY if dataset has >= 2 real date periods */}
      {quantitative.temporalTrend.length >= 2 && (
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="mb-4">
            <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
              Évolution temporelle du sentiment
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              Calculée à partir des dates réelles présentes dans le fichier ({quantitative.temporalTrend.length} périodes).
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={quantitative.temporalTrend} margin={{ top: 8, right: 20, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={{ stroke: '#E5E7EB' }} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  formatter={(value, name) => [formatPercent(Number(value ?? 0)), String(name ?? '')]}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12.5px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="positiveRate" name="Positif (%)" stroke="#16A34A" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="negativeRate" name="Négatif (%)" stroke="#DC2626" strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Top 5 Aspects (full-width balanced panel) */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
              Top 5 des aspects les plus mentionnés
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              Commentaires uniques, mentions totales, répartition des sentiments et Retail Aspect Sentiment Score (−100 à +100).
            </p>
          </div>
          <button
            onClick={() => setActivePage('results')}
            className="text-[12.5px] font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
          >
            Heatmap complète →
          </button>
        </div>

        {qualitative.themes.length > 0 ? (
          <div className="overflow-x-auto">
            <ul className="divide-y divide-[#F3F4F6] min-w-[540px]">
              {qualitative.themes.slice(0, 5).map((t, idx) => (
                <li
                  key={t.id}
                  className="grid grid-cols-12 items-center gap-4 py-3 text-[13px]"
                >
                  <div className="col-span-4 flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[11.5px] text-[#9CA3AF] tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="font-medium text-[#111214] truncate">{t.label}</span>
                  </div>
                  <div className="col-span-4 flex items-center gap-3">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                      <div
                        className="bg-[#16A34A]"
                        style={{ width: `${t.positiveRate}%` }}
                        title={`Positif : ${formatPercent(t.positiveRate, 0)}`}
                      />
                      <div
                        className="bg-[#D97706]"
                        style={{ width: `${t.neutralRate}%` }}
                        title={`Neutre : ${formatPercent(t.neutralRate, 0)}`}
                      />
                      <div
                        className="bg-[#DC2626]"
                        style={{ width: `${t.negativeRate}%` }}
                        title={`Négatif : ${formatPercent(t.negativeRate, 0)}`}
                      />
                    </div>
                  </div>
                  <div className="col-span-2 text-right font-mono text-[12px] text-[#6B7280] tabular-nums whitespace-nowrap">
                    {formatNumber(t.count)} avis · {formatNumber(t.mentionsCount)} m.
                  </div>
                  <div
                    className={`col-span-2 text-right font-mono text-[12.5px] font-semibold tabular-nums whitespace-nowrap ${
                      t.aspectScore > 0
                        ? 'text-[#15803D]'
                        : t.aspectScore < 0
                          ? 'text-[#B91C1C]'
                          : 'text-[#B45309]'
                    }`}
                  >
                    Score {t.aspectScore > 0 ? `+${t.aspectScore}` : t.aspectScore}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-[13px] text-[#6B7280]">
            Aucun aspect retail récurrent identifié dans ce jeu de données.
          </p>
        )}
      </section>

      {/* Key Insights */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
              Enseignements clés
            </h3>
            <p className="text-[12.5px] text-[#6B7280]">
              Synthèse directe des faits marquants calculés sur le dataset actif.
            </p>
          </div>
          <button
            onClick={() => setActivePage('recommendations')}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap"
          >
            <span>Voir les {recommendations.length} recommandations</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {insights.map((ins) => {
            const labelColor =
              ins.tone === 'positive'
                ? 'text-[#15803D]'
                : ins.tone === 'negative'
                  ? 'text-[#B91C1C]'
                  : ins.tone === 'neutral'
                    ? 'text-[#B45309]'
                    : 'text-[#1D4ED8]';
            return (
              <div
                key={ins.id}
                className="rounded-lg bg-[#F9FAFB] p-4 border border-[#F3F4F6]"
              >
                <div className={`text-[13px] font-semibold ${labelColor}`}>
                  {ins.title}
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4B5563]">
                  {ins.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
