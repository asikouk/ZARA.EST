import React, { useState } from 'react';
import { Lightbulb, ArrowUpRight, FileText, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/EmptyState';
import {
  formatDecimal,
  formatNumber,
  formatPercent,
  getPriorityTextClass,
  getSentimentLabelFr,
  getSentimentTextClass,
} from '../lib/formatters';
import type { PriorityLevel, RecommendationItem } from '../types/analytics';

type RecFilter = 'all' | PriorityLevel | 'opportunities';

export const RecommendationsPage: React.FC = () => {
  const { analysisResult, validatedDataset, setActivePage } = useApp();
  const [filter, setFilter] = useState<RecFilter>('all');

  if (!analysisResult) {
    return (
      <EmptyState
        title="Aucune recommandation générée"
        description="Les recommandations commerciales et opérationnelles sont établies à partir des résultats et des avis clients de votre fichier."
        actionLabel={validatedDataset ? 'Lancer l’analyse' : 'Importer un fichier'}
        actionTarget={validatedDataset ? 'analysis' : 'import'}
        icon={Lightbulb}
      />
    );
  }

  const allRecs = analysisResult.recommendations;
  const correctiveRecs = allRecs.filter((r) => !r.isPositiveOpportunity);
  const opportunityRecs = allRecs.filter((r) => r.isPositiveOpportunity);

  const highCount = correctiveRecs.filter((r) => r.priority === 'high').length;
  const medCount = correctiveRecs.filter((r) => r.priority === 'medium').length;
  const lowCount = allRecs.filter((r) => r.priority === 'low').length;

  const filteredCorrective =
    filter === 'opportunities'
      ? []
      : filter === 'all'
        ? correctiveRecs
        : correctiveRecs.filter((r) => r.priority === filter);

  const filteredOpportunities =
    filter === 'all' || filter === 'opportunities'
      ? opportunityRecs
      : opportunityRecs.filter((r) => r.priority === filter);

  const renderCard = (rec: RecommendationItem, index: number) => (
    <article
      key={rec.id}
      className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5"
    >
      {/* Header: Priority, Category/Aspect, Volume, %, Title */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
            <span className="font-mono text-[#9CA3AF] tabular-nums">
              {String(index + 1).padStart(2, '0')}.
            </span>
            <span
              className={`font-semibold ${
                rec.isPositiveOpportunity
                  ? 'text-[#15803D]'
                  : getPriorityTextClass(rec.priority)
              }`}
            >
              {rec.isPositiveOpportunity ? 'Opportunité positive' : rec.priorityLabel}
            </span>
            {rec.isPositiveOpportunity && (
              <>
                <span className="text-[#D1D5DB]" aria-hidden="true">·</span>
                <span className={`font-medium ${getPriorityTextClass(rec.priority)}`}>
                  {rec.priorityLabel}
                </span>
              </>
            )}
            <span className="text-[#D1D5DB]" aria-hidden="true">·</span>
            <span className="font-medium text-[#374151]">{rec.category}</span>
            <span className="text-[#D1D5DB]" aria-hidden="true">·</span>
            <span className="font-mono text-[#6B7280] tabular-nums">
              {formatNumber(rec.relatedMetrics.affectedCount)} avis ({formatPercent(rec.relatedMetrics.affectedSharePct)})
            </span>
            {rec.relatedMetrics.avgRating !== null &&
              analysisResult.quantitative.ratingScaleMax !== null && (
                <>
                  <span className="text-[#D1D5DB]" aria-hidden="true">·</span>
                  <span className="font-mono text-[#6B7280] tabular-nums">
                    Note moy. {formatDecimal(rec.relatedMetrics.avgRating)}/
                    {analysisResult.quantitative.ratingScaleMax}
                  </span>
                </>
              )}
          </div>
          <h3 className="mt-1.5 font-display text-[17px] font-semibold text-[#141517]">
            {rec.title}
          </h3>
        </div>

        {rec.sourceThemeId && (
          <button
            onClick={() => setActivePage('qualitative')}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
          >
            <span>Explorer l’aspect</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Core 10-field structured grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-t border-[#F3F4F6] pt-4 text-[13px]">
        <div>
          <div className="text-[11.5px] font-semibold text-[#6B7280] mb-1">
            {rec.isPositiveOpportunity ? 'Opportunité identifiée' : 'Problème identifié'}
          </div>
          <p className="text-[#374151] leading-relaxed">{rec.issueOrOpportunity}</p>
        </div>

        <div>
          <div className="text-[11.5px] font-semibold text-[#6B7280] mb-1">
            Preuve issue des données
          </div>
          <p className="text-[#374151] leading-relaxed">{rec.evidence}</p>
        </div>

        <div>
          <div className="text-[11.5px] font-semibold text-[#6B7280] mb-1">
            Impact potentiel
          </div>
          <p className="text-[#374151] leading-relaxed">{rec.potentialImpact}</p>
        </div>

        <div>
          <div className="text-[11.5px] font-semibold text-[#6B7280] mb-1">
            Cause possible (hypothèse)
          </div>
          <p className="text-[#4B5563] italic leading-relaxed">{rec.possibleCauseHypothesis}</p>
        </div>

        <div>
          <div className="text-[11.5px] font-semibold text-[#111214] mb-1">
            Action concrète proposée
          </div>
          <p className="text-[#111214] font-medium leading-relaxed">
            {rec.proposedImprovement}
          </p>
        </div>

        <div>
          <div className="text-[11.5px] font-semibold text-[#2563EB] mb-1">
            KPI de suivi
          </div>
          <p className="text-[#1E3A8A] leading-relaxed">{rec.followUpKpi}</p>
        </div>
      </div>

      {/* Supporting verbatim quotes */}
      {rec.supportingQuotes.length > 0 && (
        <div className="border-t border-[#F3F4F6] pt-4">
          <div className="text-[11.5px] font-semibold text-[#6B7280] mb-2">
            Extraits clients associés (texte original)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rec.supportingQuotes.map((q) => (
              <div
                key={`${rec.id}_${q.rowIndex}`}
                className="rounded-lg bg-[#F9FAFB] border border-[#F3F4F6] p-3 text-[12.5px]"
              >
                <p className="italic text-[#374151] leading-relaxed">
                  « {q.comment.slice(0, 240)}
                  {q.comment.length > 240 ? '…' : ''} »
                </p>
                <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#9CA3AF]">
                  <span>Ligne {q.rowIndex}</span>
                  <span aria-hidden="true">·</span>
                  <span className={getSentimentTextClass(q.sentiment)}>
                    {getSentimentLabelFr(q.sentiment)}
                  </span>
                  {q.rating !== null && analysisResult.quantitative.ratingScaleMax !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {q.rating}/{analysisResult.quantitative.ratingScaleMax}
                      </span>
                    </>
                  )}
                  {q.category && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{q.category}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[20px] font-semibold tracking-[-0.015em] text-[#141517]">
            Recommandations stratégiques et opportunités
          </h2>
          <p className="mt-1 text-[13.5px] text-[#6B7280]">
            Plan d’action structuré fondé exclusivement sur les preuves observées dans «{' '}
            {analysisResult.fileName} ». Les causes évoquées sont explicitement formulées comme des hypothèses à valider terrain.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EBEEF2] p-0.5">
            {[
              { id: 'all' as const, label: `Toutes (${allRecs.length})` },
              { id: 'high' as const, label: `Élevée (${highCount})` },
              { id: 'medium' as const, label: `Moyenne (${medCount})` },
              { id: 'low' as const, label: `Faible (${lowCount})` },
              { id: 'opportunities' as const, label: `Opportunités (${opportunityRecs.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white text-[#141517] shadow-sm'
                    : 'text-[#4B5563] hover:text-[#141517]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setActivePage('reports')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141517] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#2A2D33] transition-colors whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Exporter dans le rapport</span>
          </button>
        </div>
      </div>

      {/* Priority Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Priorité élevée', count: highCount, desc: 'Irritants majeurs ou écarts forts', color: 'text-[#B91C1C]' },
          { label: 'Priorité moyenne', count: medCount, desc: 'Axes d’amélioration récurrents', color: 'text-[#B45309]' },
          { label: 'Priorité faible', count: lowCount, desc: 'Optimisations complémentaires', color: 'text-[#1D4ED8]' },
          { label: 'Opportunités positives', count: opportunityRecs.length, desc: 'Forces clients à capitaliser', color: 'text-[#15803D]' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <div className={`text-[12.5px] font-semibold ${item.color}`}>{item.label}</div>
            <div className="mt-2 font-mono text-[26px] font-semibold text-[#141517] tabular-nums leading-none">
              {formatNumber(item.count)}
            </div>
            <div className="mt-1.5 text-[12px] text-[#6B7280]">{item.desc}</div>
          </div>
        ))}
      </div>

      {/* Empty Filter State */}
      {filteredCorrective.length === 0 && filteredOpportunities.length === 0 ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-10 text-center text-[13.5px] text-[#6B7280]">
          Aucune recommandation dans cette sélection pour le jeu de données analysé.
        </div>
      ) : (
        <div className="space-y-8">
          {/* Corrective Actions */}
          {filteredCorrective.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                <h3 className="font-display text-[15.5px] font-semibold text-[#141517]">
                  Actions correctives priorisées ({filteredCorrective.length})
                </h3>
                <span className="text-[12px] text-[#6B7280]">
                  Classées par niveau de criticité et volume d’avis
                </span>
              </div>
              <div className="space-y-4">
                {filteredCorrective.map((rec, idx) => renderCard(rec, idx))}
              </div>
            </section>
          )}

          {/* Positive Opportunities */}
          {filteredOpportunities.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#BBF7D0] pb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#15803D]" />
                  <h3 className="font-display text-[15.5px] font-semibold text-[#141517]">
                    Opportunités positives à valoriser ({filteredOpportunities.length})
                  </h3>
                </div>
                <span className="text-[12px] text-[#15803D]">
                  Points forts confirmés par les avis clients
                </span>
              </div>
              <div className="space-y-4">
                {filteredOpportunities.map((rec, idx) => renderCard(rec, idx))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

