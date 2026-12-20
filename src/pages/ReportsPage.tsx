import React, { useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  Download,
  Trash2,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  exportExcelReport,
  exportPdfReport,
  exportResultsCsv,
} from '../lib/exporters';
import { getSourceTypeLabel } from '../lib/csvParser';
import {
  formatDateTime,
  formatDecimal,
  formatNumber,
  formatPercent,
} from '../lib/formatters';

export const ReportsPage: React.FC = () => {
  const {
    analysisResult,
    validatedDataset,
    history,
    deleteHistoryEntry,
    clearHistory,
    setActivePage,
    pushToast,
  } = useApp();

  const [exportingType, setExportingType] = useState<'pdf' | 'xlsx' | 'csv' | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleExport = (type: 'pdf' | 'xlsx' | 'csv') => {
    if (!analysisResult) {
      pushToast('error', 'Aucune analyse terminée à exporter pour le moment.');
      return;
    }
    setExportingType(type);
    try {
      if (type === 'pdf') {
        exportPdfReport(analysisResult, validatedDataset);
        pushToast('success', 'Rapport de synthèse PDF téléchargé.');
      } else if (type === 'xlsx') {
        exportExcelReport(analysisResult, validatedDataset);
        pushToast('success', 'Rapport détaillé Excel téléchargé.');
      } else {
        exportResultsCsv(analysisResult);
        pushToast('success', 'Tableau complet des avis téléchargé.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de la génération du rapport.';
      pushToast('error', msg);
    } finally {
      setTimeout(() => setExportingType(null), 350);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-[20px] font-semibold tracking-[-0.015em] text-[#141517]">
          Rapports et historique des analyses
        </h2>
        <p className="mt-1 text-[13.5px] text-[#6B7280]">
          Exportez les résultats réels de l’analyse active au format PDF, Excel ou CSV, et consultez
          l’historique local de vos exécutions.
        </p>
      </div>

      {/* Export Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            type: 'pdf' as const,
            title: 'Rapport de synthèse PDF',
            desc: 'Document prêt à présenter à la direction : indicateurs clés, opinions clients, scores par aspect et plan d’action.',
            icon: FileText,
            cta: 'Télécharger le PDF',
          },
          {
            type: 'xlsx' as const,
            title: 'Rapport détaillé Excel',
            desc: 'Classeur structuré regroupant la synthèse, les chiffres clés, les opinions, les aspects clients, les recommandations et les avis.',
            icon: FileSpreadsheet,
            cta: 'Télécharger Excel',
          },
          {
            type: 'csv' as const,
            title: 'Export tableur CSV',
            desc: 'Tableau complet des avis clients enrichi du ressenti détecté et des sujets abordés.',
            icon: Download,
            cta: 'Télécharger CSV',
          },
        ].map((card) => {
          const Icon = card.icon;
          const disabled = !analysisResult || exportingType === card.type;
          return (
            <div
              key={card.type}
              className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-6"
            >
              <div>
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#F3F4F6] text-[#141517]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-[15px] font-semibold text-[#141517]">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
                  {card.desc}
                </p>
              </div>
              <button
                disabled={disabled}
                onClick={() => handleExport(card.type)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#141517] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#2A2D33] disabled:opacity-40 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {exportingType === card.type ? 'Génération…' : card.cta}
                </span>
              </button>
            </div>
          );
        })}
      </section>

      {!analysisResult && (
        <div className="rounded-xl border border-[#E5E7EB] bg-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-[13px] text-[#4B5563]">
            Les exports sont activés dès qu’une analyse est terminée sur votre jeu de données actif.
          </span>
          <button
            onClick={() => setActivePage(validatedDataset ? 'analysis' : 'import')}
            className="text-[13px] font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap"
          >
            {validatedDataset ? 'Lancer l’analyse →' : 'Importer un fichier →'}
          </button>
        </div>
      )}

      {/* Active Analysis Export Preview */}
      {analysisResult && (
        <section className="rounded-xl border border-[#E5E7EB] bg-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="flex items-center gap-2.5 text-[#15803D] font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Prêt à exporter : <strong className="text-[#141517]">{analysisResult.fileName}</strong>{' '}
              ({formatNumber(analysisResult.quantitative.validReviewsCount)} avis ·{' '}
              {analysisResult.recommendations.length} recommandations)
            </span>
          </div>
          <span className="text-[12px] text-[#6B7280] tabular-nums">
            Analysé le {formatDateTime(analysisResult.completedAt)}
          </span>
        </section>
      )}

      {/* Real Analysis History */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-6 py-4">
          <div>
            <h3 className="font-display text-[15px] font-semibold text-[#141517]">
              Historique des analyses réalisées
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
              Enregistré sur cet appareil. Aucune analyse fictive n’est créée.
            </p>
          </div>
          {history.length > 0 && (
            <button
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-[12px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Effacer l’historique</span>
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Clock className="mx-auto h-7 w-7 text-[#9CA3AF]" />
            <div className="mt-3 text-[14px] font-medium text-[#141517]">
              Aucune analyse enregistrée
            </div>
            <p className="mt-1 text-[13px] text-[#6B7280]">
              Chaque analyse exécutée apparaîtra automatiquement ici avec son fichier source, sa
              date et ses indicateurs réels.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F9FAFB] text-[#6B7280] border-b border-[#E5E7EB]">
                <tr>
                  <th className="px-6 py-2.5 font-medium">Fichier source</th>
                  <th className="px-4 py-2.5 font-medium whitespace-nowrap">Date</th>
                  <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Avis</th>
                  <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Note moy.</th>
                  <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Pos. / Nég.</th>
                  <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Recos</th>
                  <th className="px-6 py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {history.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-6 py-3">
                      <div className="font-medium text-[#141517]">{entry.fileName}</div>
                      <div className="text-[11.5px] text-[#6B7280]">
                        {getSourceTypeLabel(entry.sourceType)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-[#6B7280] whitespace-nowrap tabular-nums">
                      {formatDateTime(entry.completedAt)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#374151]">
                      {formatNumber(entry.validRowsCount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#141517]">
                      {entry.avgRating !== null && entry.ratingScaleMax !== null
                        ? `${formatDecimal(entry.avgRating)}/${entry.ratingScaleMax}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[12px] tabular-nums whitespace-nowrap">
                      <span className="text-[#15803D]">{formatPercent(entry.positiveRate, 0)}</span>
                      <span className="mx-1 text-[#D1D5DB]">/</span>
                      <span className="text-[#B91C1C]">{formatPercent(entry.negativeRate, 0)}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#374151]">
                      {formatNumber(entry.recommendationsCount)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        onClick={() => deleteHistoryEntry(entry.id)}
                        title="Supprimer cette entrée"
                        className="rounded p-1.5 text-[#9CA3AF] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={confirmClearOpen}
        title="Effacer tout l’historique ?"
        description="Toutes les entrées d’historique stockées localement dans votre navigateur seront définitivement supprimées."
        confirmLabel="Effacer l’historique"
        destructive
        onConfirm={() => {
          setConfirmClearOpen(false);
          clearHistory();
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
};
