import React, { useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  X,
  MessageSquareText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/EmptyState';
import {
  formatDecimal,
  formatNumber,
  formatPercent,
  getSentimentLabelFr,
  getSentimentTextClass,
} from '../lib/formatters';
import type { SentimentLabel } from '../types/analytics';

export const QualitativePage: React.FC = () => {
  const { analysisResult, validatedDataset } = useApp();

  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedThemeId, setSelectedThemeId] = useState<string>('all');
  const [sentimentFilter, setSentimentFilter] = useState<'all' | SentimentLabel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const filteredReviews = useMemo(() => {
    if (!analysisResult) return [];
    const q = searchQuery.trim().toLowerCase();
    const word = selectedWord?.toLowerCase() ?? null;

    return analysisResult.reviews.filter((r) => {
      if (sentimentFilter !== 'all' && r.sentiment !== sentimentFilter) return false;
      if (selectedThemeId !== 'all' && !r.themes.includes(selectedThemeId)) return false;
      if (word) {
        const regex = new RegExp(`(^|[^\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'iu');
        if (!regex.test(r.cleanedComment)) return false;
      }
      if (q) {
        const haystack = `${r.rawComment} ${r.category ?? ''} ${r.themeLabels.join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [analysisResult, sentimentFilter, selectedThemeId, selectedWord, searchQuery]);

  if (!analysisResult) {
    return (
      <EmptyState
        title="Analyse qualitative non disponible"
        description="Lancez l’analyse d’un fichier validé pour explorer les termes clés, les sujets abordés par vos clients, les expressions récurrentes et les commentaires originaux."
        actionLabel={validatedDataset ? 'Lancer l’analyse' : 'Importer un fichier'}
        actionTarget={validatedDataset ? 'analysis' : 'import'}
        icon={MessageSquareText}
      />
    );
  }

  const { qualitative, quantitative } = analysisResult;
  const maxFreq = qualitative.wordCloud[0]?.count ?? 1;
  const minFreq = qualitative.wordCloud[qualitative.wordCloud.length - 1]?.count ?? 1;

  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleReviews = filteredReviews.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleWordClick = (word: string) => {
    setSelectedWord((prev) => (prev === word ? null : word));
    setPage(1);
    const explorer = document.getElementById('review-explorer');
    if (explorer && selectedWord !== word) {
      explorer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-[20px] font-semibold tracking-[-0.015em] text-[#141517]">
          Analyse qualitative et verbatim clients
        </h2>
        <p className="mt-1 text-[13.5px] text-[#6B7280]">
          <span className="font-mono tabular-nums font-medium text-[#141517]">
            {formatNumber(qualitative.totalTokensAnalyzed)}
          </span>{' '}
          mots clés analysés ·{' '}
          <span className="font-mono tabular-nums">
            {formatNumber(qualitative.uniqueTermsCount)}
          </span>{' '}
          termes différents ·{' '}
          <span className="font-mono tabular-nums">
            {formatNumber(qualitative.themes.length)}
          </span>{' '}
          sujets identifiés.
        </p>
      </div>

      {/* 1. Global Interactive Word Cloud */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-[15px] font-semibold text-[#141517]">
              Nuage de mots global interactif
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              La taille est proportionnelle à la fréquence. Cliquez sur un mot pour afficher les
              commentaires clients associés.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[12px] text-[#6B7280] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#16A34A]" /> Positif
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#D97706]" /> Neutre
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#DC2626]" /> Négatif
            </span>
          </div>
        </div>

        {qualitative.wordCloud.length > 0 ? (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5 rounded-lg bg-[#F9FAFB] border border-[#F3F4F6] px-6 py-8 min-h-[220px]">
            {qualitative.wordCloud.map((item) => {
              const ratio =
                maxFreq === minFreq ? 0.5 : (item.count - minFreq) / (maxFreq - minFreq);
              const fontSize = Math.round(13 + ratio * 26); // 13px to 39px
              const isSelected = selectedWord === item.word;
              const colorClass =
                item.dominantSentiment === 'positive'
                  ? 'text-[#15803D] hover:text-[#14532D]'
                  : item.dominantSentiment === 'negative'
                    ? 'text-[#B91C1C] hover:text-[#7F1D1D]'
                    : 'text-[#B45309] hover:text-[#78350F]';

              return (
                <button
                  key={item.word}
                  type="button"
                  onClick={() => handleWordClick(item.word)}
                  title={`${item.word} — ${item.count} occurrences (Pos. ${item.positiveCount}, Nég. ${item.negativeCount}, Neu. ${item.neutralCount})`}
                  style={{ fontSize: `${fontSize}px`, lineHeight: 1.15 }}
                  className={`rounded-md px-1.5 py-0.5 transition-all duration-150 ${
                    isSelected
                      ? 'bg-[#141517] text-white font-semibold'
                      : `${colorClass} ${ratio > 0.55 ? 'font-semibold' : 'font-medium'} hover:bg-white`
                  }`}
                >
                  {item.word}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg bg-[#F9FAFB] p-8 text-center text-[13px] text-[#6B7280]">
            Pas assez de termes significatifs pour générer le nuage de mots.
          </div>
        )}

        {selectedWord && (
          <div className="mt-3 flex items-center justify-between text-[12.5px] text-[#374151]">
            <span>
              Filtre mot actif : <strong className="text-[#141517]">« {selectedWord} »</strong> (
              <span className="font-mono tabular-nums">{formatNumber(filteredReviews.length)}</span>{' '}
              commentaire(s) correspondant(s))
            </span>
            <button
              onClick={() => setSelectedWord(null)}
              className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:text-[#1D4ED8]"
            >
              <X className="h-3.5 w-3.5" />
              Effacer
            </button>
          </div>
        )}
      </section>

      {/* 2. Top 10 Frequent Words & Expressions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
            Top 10 des mots les plus fréquents
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
            Mots les plus cités par vos clients en français et en anglais. Cliquez sur un mot pour voir les avis concernés.
          </p>
          <div className="mt-4 space-y-2.5">
            {qualitative.topWords.slice(0, 10).map((item, idx) => {
              const barPct = (item.count / Math.max(1, maxFreq)) * 100;
              const barColor =
                item.dominantSentiment === 'positive'
                  ? 'bg-[#16A34A]'
                  : item.dominantSentiment === 'negative'
                    ? 'bg-[#DC2626]'
                    : 'bg-[#D97706]';
              return (
                <button
                  key={item.word}
                  onClick={() => handleWordClick(item.word)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-[#F9FAFB] transition-colors"
                >
                  <span className="w-5 font-mono text-[11.5px] text-[#9CA3AF] tabular-nums">
                    {idx + 1}.
                  </span>
                  <span className="w-28 truncate text-[13px] font-medium text-[#111214]">
                    {item.word}
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-[#F3F4F6] overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${barPct}%` }} />
                  </div>
                  <span className="w-12 text-right font-mono text-[12px] text-[#6B7280] tabular-nums">
                    {formatNumber(item.count)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="font-display text-[15px] font-semibold text-[#141517]">
            Expressions fréquentes
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
            Associations de deux mots récurrentes dans les commentaires.
          </p>
          {qualitative.topExpressions.length > 0 ? (
            <ul className="mt-4 divide-y divide-[#F3F4F6]">
              {qualitative.topExpressions.slice(0, 12).map((expr) => (
                <li
                  key={expr.expression}
                  className="flex items-center justify-between py-2 text-[13px]"
                >
                  <span className="font-medium text-[#141517]">{expr.expression}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`text-[11.5px] ${getSentimentTextClass(expr.dominantSentiment)}`}>
                      {getSentimentLabelFr(expr.dominantSentiment)}
                    </span>
                    <span className="font-mono text-[12px] text-[#6B7280] tabular-nums">
                      {formatNumber(expr.count)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-[13px] text-[#6B7280]">
              Aucune expression répétée suffisamment fréquemment dans ce jeu de données.
            </p>
          )}
        </div>
      </div>

      {/* 3. Bar Chart: Principaux thèmes et aspects + Classement des problèmes */}
      {qualitative.themes.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
              Principaux thèmes et aspects des avis
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              Volume d’avis mentionnant chaque aspect détecté dans le texte.
            </p>
            <div className="mt-4 h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={qualitative.themes.slice(0, 8).map((t) => ({
                    name: t.label.length > 22 ? `${t.label.slice(0, 20)}…` : t.label,
                    fullName: t.label,
                    count: t.count,
                    sharePct: Number(t.sharePct.toFixed(1)),
                  }))}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F3F4F6" />
                  <XAxis type="number" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={{ stroke: '#E5E7EB' }} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={145} tick={{ fontSize: 12, fill: '#374151' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val, _n, item) => {
                      const pct = (item?.payload as { sharePct?: number } | undefined)?.sharePct ?? 0;
                      return [`${formatNumber(Number(val ?? 0))} avis (${formatPercent(pct)})`, 'Volume'];
                    }}
                    labelFormatter={(label, payload) =>
                      String((payload?.[0]?.payload as { fullName?: string } | undefined)?.fullName ?? label ?? '')
                    }
                    contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12.5px' }}
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[0, 6, 6, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
              Classement des problèmes les plus fréquents
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              Thèmes classés par nombre de commentaires négatifs.
            </p>
            {qualitative.painPoints.length > 0 ? (
              <ol className="mt-4 space-y-3">
                {qualitative.painPoints.map((p, idx) => {
                  const maxNeg = qualitative.painPoints[0]?.negativeCount ?? 1;
                  const pct = (p.negativeCount / Math.max(1, maxNeg)) * 100;
                  return (
                    <li key={p.id}>
                      <button
                        onClick={() => {
                          setSelectedThemeId(selectedThemeId === p.id ? 'all' : p.id);
                          setSentimentFilter('negative');
                          setPage(1);
                          document.getElementById('review-explorer')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="w-full text-left group"
                      >
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-medium text-[#111214] group-hover:text-[#B91C1C] transition-colors">
                            <span className="font-mono text-[11.5px] text-[#9CA3AF] mr-2">0{idx + 1}</span>
                            {p.label}
                          </span>
                          <span className="font-mono text-[12px] text-[#B91C1C] tabular-nums">
                            {formatNumber(p.negativeCount)} nég. ({formatPercent(p.negativeRate, 0)})
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full rounded-full bg-[#FEF2F2] overflow-hidden">
                          <div className="h-full rounded-full bg-[#DC2626]" style={{ width: `${pct}%` }} />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-6 text-[13px] text-[#6B7280]">
                Aucun problème récurrent détecté dans ce jeu de données.
              </p>
            )}
          </div>
        </div>
      )}

      {/* 4. Customer Themes Table */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="border-b border-[#E5E7EB] px-6 py-4">
          <h3 className="font-display text-[15px] font-semibold text-[#141517]">
            Aspects retail et thèmes clients identifiés
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
            Distinction entre le nombre d’avis clients différents abordant un sujet et le nombre total de citations. Score d’aspect sur −100 à +100.
          </p>
        </div>

        {qualitative.themes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F9FAFB] text-[#6B7280] border-b border-[#E5E7EB]">
                <tr>
                  <th className="px-6 py-2.5 font-medium">Aspect / Sujet</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Avis uniques</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Citations</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Part des avis</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Pos.</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Neu.</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Nég.</th>
                  <th className="px-3.5 py-2.5 font-medium text-right">Score d’aspect</th>
                  <th className="px-6 py-2.5 font-medium text-right">Note moy.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {qualitative.themes.map((t) => {
                  const active = selectedThemeId === t.id;
                  const scoreColor =
                    t.aspectScore > 0
                      ? 'text-[#15803D]'
                      : t.aspectScore < 0
                        ? 'text-[#B91C1C]'
                        : 'text-[#6B7280]';
                  return (
                    <tr
                      key={t.id}
                      onClick={() => {
                        setSelectedThemeId(active ? 'all' : t.id);
                        setPage(1);
                      }}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-[#EFF6FF]' : 'hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <td className="px-6 py-2.5 font-medium text-[#141517]">{t.label}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#141517] font-medium">
                        {formatNumber(t.count)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#6B7280]">
                        {formatNumber(t.mentionsCount)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#6B7280]">
                        {formatPercent(t.sharePct)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#15803D]">
                        {formatNumber(t.positiveCount)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#B45309]">
                        {formatNumber(t.neutralCount)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#B91C1C]">
                        {formatNumber(t.negativeCount)}
                      </td>
                      <td className={`px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold ${scoreColor}`}>
                        {t.aspectScore > 0 ? `+${t.aspectScore}` : t.aspectScore}
                      </td>
                      <td className="px-6 py-2.5 text-right font-mono tabular-nums text-[#141517]">
                        {t.avgRating !== null && quantitative.ratingScaleMax !== null
                          ? `${formatDecimal(t.avgRating)}/${quantitative.ratingScaleMax}`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-[13px] text-[#6B7280]">
            Aucun thème prédéfini n’est suffisamment représenté dans ce fichier.
          </div>
        )}
      </section>

      {/* Positive vs Negative Verbatim Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#15803D]">
            <CheckCircle2 className="h-4 w-4" />
            <span>Aspects les plus appréciés</span>
          </div>
          {qualitative.appreciatedAspects.length > 0 ? (
            <div className="mt-4 space-y-4 divide-y divide-[#F3F4F6]">
              {qualitative.appreciatedAspects.slice(0, 3).map((t) => (
                <div key={t.id} className="pt-4 first:pt-0">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-semibold text-[#141517]">{t.label}</span>
                    <span className="font-mono text-[12px] text-[#15803D] tabular-nums shrink-0">
                      {formatNumber(t.positiveCount)} pos. · score {t.aspectScore > 0 ? `+${t.aspectScore}` : t.aspectScore}
                    </span>
                  </div>
                  {t.samplePositive[0] && (
                    <p className="mt-1.5 text-[12.5px] italic text-[#4B5563] leading-relaxed">
                      « {t.samplePositive[0].rawComment.slice(0, 220)}
                      {t.samplePositive[0].rawComment.length > 220 ? '…' : ''} »
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-[13px] text-[#6B7280]">Aucun thème positif dominant détecté.</p>
          )}
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#B91C1C]">
            <AlertTriangle className="h-4 w-4" />
            <span>Problèmes les plus fréquemment signalés</span>
          </div>
          {qualitative.painPoints.length > 0 ? (
            <div className="mt-4 space-y-4 divide-y divide-[#F3F4F6]">
              {qualitative.painPoints.slice(0, 3).map((t) => (
                <div key={t.id} className="pt-4 first:pt-0">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-semibold text-[#141517]">{t.label}</span>
                    <span className="font-mono text-[12px] text-[#B91C1C] tabular-nums shrink-0">
                      {formatNumber(t.negativeCount)} nég. · score {t.aspectScore > 0 ? `+${t.aspectScore}` : t.aspectScore}
                    </span>
                  </div>
                  {t.sampleNegative[0] && (
                    <p className="mt-1.5 text-[12.5px] italic text-[#4B5563] leading-relaxed">
                      « {t.sampleNegative[0].rawComment.slice(0, 220)}
                      {t.sampleNegative[0].rawComment.length > 220 ? '…' : ''} »
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-[13px] text-[#6B7280]">Aucun problème récurrent détecté.</p>
          )}
        </div>
      </div>

      {/* 5. Customer Review Explorer */}
      <section
        id="review-explorer"
        className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden scroll-mt-20"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#E5E7EB] px-6 py-4">
          <div>
            <h3 className="font-display text-[15px] font-semibold text-[#141517]">
              Explorateur des avis clients
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              <span className="font-mono tabular-nums">{formatNumber(filteredReviews.length)}</span>{' '}
              commentaire(s) affiché(s) · texte d’origine intégralement préservé.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9CA3AF]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Rechercher un mot…"
                className="w-48 sm:w-56 rounded-lg border border-[#D1D5DB] pl-8 pr-3 py-1.5 text-[12.5px] text-[#141517] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <select
              value={selectedThemeId}
              onChange={(e) => {
                setSelectedThemeId(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-[12.5px] text-[#141517] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="all">Tous les thèmes</option>
              {qualitative.themes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} ({t.count})
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 rounded-lg bg-[#EBEEF2] p-0.5">
              {(['all', 'positive', 'neutral', 'negative'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setSentimentFilter(s);
                    setPage(1);
                  }}
                  className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                    sentimentFilter === s
                      ? 'bg-white text-[#141517] shadow-sm'
                      : 'text-[#4B5563] hover:text-[#141517]'
                  }`}
                >
                  {s === 'all' ? 'Tous' : getSentimentLabelFr(s)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#F9FAFB] text-[#6B7280] border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-2.5 font-medium">Commentaire original</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Sentiment</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Thèmes détectés</th>
                <th className="px-6 py-2.5 font-medium text-right whitespace-nowrap">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {visibleReviews.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-[#6B7280]">
                    Aucun avis ne correspond aux filtres sélectionnés.
                  </td>
                </tr>
              ) : (
                visibleReviews.map((review) => (
                  <tr key={review.rowIndex} className="align-top hover:bg-[#F9FAFB]">
                    <td className="px-6 py-3 max-w-2xl">
                      <p className="text-[13px] leading-relaxed text-[#1F2937]">
                        {review.rawComment}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#9CA3AF]">
                        <span>Ligne {review.rowIndex}</span>
                        {review.category && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{review.category}</span>
                          </>
                        )}
                        {(review.positiveHits.length > 0 || review.negativeHits.length > 0) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              Indices :{' '}
                              {[...review.positiveHits, ...review.negativeHits]
                                .slice(0, 4)
                                .join(', ')}
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className={`text-[12.5px] font-semibold ${getSentimentTextClass(review.sentiment)}`}>
                        {getSentimentLabelFr(review.sentiment)}
                      </div>
                      <div className="font-mono text-[11px] text-[#9CA3AF] tabular-nums">
                        score {review.sentimentScore > 0 ? `+${review.sentimentScore}` : review.sentimentScore}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[#4B5563] max-w-[220px]">
                      {review.themeLabels.length > 0
                        ? review.themeLabels.join(' · ')
                        : <span className="text-[#9CA3AF]">Non classé</span>}
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-[12.5px] text-[#141517] tabular-nums whitespace-nowrap">
                      {review.rating !== null && quantitative.ratingScaleMax !== null
                        ? `${review.rating}/${quantitative.ratingScaleMax}`
                        : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E5E7EB] px-6 py-3 text-[12.5px] text-[#6B7280]">
            <span>
              Page <span className="font-mono tabular-nums text-[#141517]">{safePage}</span> sur{' '}
              <span className="font-mono tabular-nums text-[#141517]">{totalPages}</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1 text-[12px] font-medium text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-40"
              >
                Précédent
              </button>
              <button
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1 text-[12px] font-medium text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-40"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
