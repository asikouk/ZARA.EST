import React, { useState } from 'react';
import {
  PlayCircle,
  BarChart3,
  SmilePlus,
  MessageSquareText,
  Lightbulb,
  CheckCircle2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/EmptyState';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { formatNumber } from '../lib/formatters';
import { SENTIMENT_NEGATION_NOTES } from '../lib/lexicons';
import type { AnalysisLanguage } from '../types/analytics';

export const AnalysisPage: React.FC = () => {
  const {
    validatedDataset,
    analysisResult,
    isAnalyzing,
    analysisProgress,
    analysisStepLabel,
    runAnalysis,
    settings,
    setActivePage,
  } = useApp();

  const [lang, setLang] = useState<AnalysisLanguage>(settings.analysisLanguage);

  if (!validatedDataset) {
    return (
      <div className="space-y-6">
        <WorkflowStepper />
        <EmptyState
          title="Aucun fichier d’avis validé"
          description="Veuillez d’abord importer votre fichier d’avis clients et valider les informations avant de lancer l’analyse."
          actionLabel="Aller à l’importation"
          actionTarget="import"
        />
      </div>
    );
  }

  const modules = [
    {
      num: 'A',
      title: 'Analyse quantitative & CSAT estimé',
      icon: BarChart3,
      summary:
        'Volumétrie, moyenne, médiane, distribution des notes, taux de satisfaction estimée (notes 4–5 sur 1–5), comparaisons par catégorie et tendance temporelle si des dates valides existent.',
      readyNote: validatedDataset.hasRating
        ? `Notes détectées (échelle jusqu’à ${validatedDataset.ratingScale?.max ?? 5})`
        : 'Aucune note numérique : seule la volumétrie et les catégories seront mesurées',
    },
    {
      num: 'B',
      title: 'Analyse des opinions clients',
      icon: SmilePlus,
      summary: SENTIMENT_NEGATION_NOTES.methodDescription,
      readyNote: `Approche : ${SENTIMENT_NEGATION_NOTES.methodName}`,
    },
    {
      num: 'C',
      title: 'Aspects retail & analyse qualitative',
      icon: MessageSquareText,
      summary:
        'Retail Aspect Sentiment Score (−100 à +100) sur 12 aspects (dont magasin et en ligne séparés), mentions vs avis uniques, heatmap, nuage de mots et explorateur de verbatims.',
      readyNote: `${formatNumber(validatedDataset.validRows.length)} commentaires texte prêts`,
    },
    {
      num: 'D',
      title: 'Recommandations stratégiques',
      icon: Lightbulb,
      summary:
        'Actions structurées en 10 champs (constat, preuve chiffrée, impact potentiel, hypothèse de cause, action concrète, priorité, KPI de suivi) et opportunités positives.',
      readyNote: 'Générées uniquement lorsqu’un seuil de preuve est atteint',
    },
  ];

  return (
    <div className="space-y-6">
      <WorkflowStepper />

      {/* Control Panel */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="text-[12px] font-medium text-[#6B7280]">
              Fichier validé · Prêt à analyser
            </div>
            <h2 className="mt-1 font-display text-[20px] font-semibold tracking-[-0.015em] text-[#141517]">
              {validatedDataset.fileName}
            </h2>
            <p className="mt-1 text-[13.5px] text-[#4B5563]">
              <span className="font-mono tabular-nums font-medium text-[#141517]">
                {formatNumber(validatedDataset.validRows.length)}
              </span>{' '}
              avis valides ·{' '}
              <span className="font-mono tabular-nums">
                {formatNumber(validatedDataset.categories.length)}
              </span>{' '}
              catégorie(s) détectée(s) · Langue estimée :{' '}
              <span className="font-medium text-[#141517]">
                {validatedDataset.detectedLanguage === 'fr'
                  ? 'Français'
                  : validatedDataset.detectedLanguage === 'en'
                    ? 'Anglais'
                    : 'Mixte (FR / EN)'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="block text-[11.5px] font-medium text-[#6B7280] mb-1">
                Langue des avis clients
              </span>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as AnalysisLanguage)}
                disabled={isAnalyzing}
                className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13px] text-[#141517] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="auto">Détection automatique (FR/EN)</option>
                <option value="fr">Français</option>
                <option value="en">Anglais</option>
              </select>
            </label>

            <button
              onClick={() => void runAnalysis(lang)}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 rounded-lg bg-[#141517] px-5 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#2A2D33] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {isAnalyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PlayCircle className="h-4 w-4" />
              )}
              <span>
                {isAnalyzing
                  ? 'Analyse en cours…'
                  : analysisResult
                    ? 'Relancer l’analyse'
                    : 'Lancer l’analyse'}
              </span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {(isAnalyzing || analysisProgress === 100) && (
          <div className="mt-6 border-t border-[#F3F4F6] pt-4">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-[#374151]">{analysisStepLabel}</span>
              <span className="font-mono tabular-nums text-[#6B7280]">
                {analysisProgress} %
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                style={{ width: `${analysisProgress}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Four Essential Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {modules.map((mod) => {
          const Icon = mod.icon;
          const isDone = Boolean(analysisResult);
          return (
            <div
              key={mod.num}
              className="rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[12px] font-semibold text-[#6B7280]">
                      {mod.num}.
                    </span>
                    <h3 className="font-display text-[15px] font-semibold text-[#141517]">
                      {mod.title}
                    </h3>
                  </div>
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                  ) : (
                    <Icon className="h-4 w-4 text-[#6B7280]" />
                  )}
                </div>
                <p className="mt-2.5 text-[13px] leading-relaxed text-[#4B5563]">
                  {mod.summary}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
                {mod.readyNote}
              </div>
            </div>
          );
        })}
      </div>

      {/* Completion Shortcut Banner */}
      {analysisResult && (
        <section className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-semibold text-[#15803D]">
              Analyses complétées en {analysisResult.durationMs} ms
            </div>
            <p className="mt-0.5 text-[13px] text-[#166534]">
              {formatNumber(analysisResult.quantitative.validReviewsCount)} avis traités ·{' '}
              {analysisResult.qualitative.themes.length} thèmes identifiés ·{' '}
              {analysisResult.recommendations.length} recommandations générées.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => setActivePage('results')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141517] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#2A2D33] transition-colors whitespace-nowrap"
            >
              <span>Résultats</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setActivePage('qualitative')}
              className="rounded-lg border border-[#BBF7D0] bg-white px-3.5 py-2 text-[13px] font-medium text-[#15803D] hover:bg-[#DCFCE7]/50 transition-colors whitespace-nowrap"
            >
              Qualitatif
            </button>
            <button
              onClick={() => setActivePage('recommendations')}
              className="rounded-lg border border-[#BBF7D0] bg-white px-3.5 py-2 text-[13px] font-medium text-[#15803D] hover:bg-[#DCFCE7]/50 transition-colors whitespace-nowrap"
            >
              Recommandations
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
