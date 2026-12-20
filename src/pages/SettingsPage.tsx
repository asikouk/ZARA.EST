import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ConfirmModal } from '../components/ConfirmModal';
import type { AnalysisLanguage } from '../types/analytics';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, history, clearHistory } = useApp();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-[20px] font-semibold tracking-[-0.015em] text-[#141517]">
          Paramètres de la plateforme
        </h2>
        <p className="mt-1 text-[13.5px] text-[#6B7280]">
          Configurez vos préférences de préparation des fichiers, d’analyse des opinions et d’historique.
        </p>
      </div>

      {/* Analysis Preferences */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
        <h3 className="font-display text-[15px] font-semibold text-[#141517]">
          Préférences d’analyse des opinions
        </h3>

        <label className="block">
          <span className="text-[13px] font-medium text-[#374151]">
            Langue principale des avis clients
          </span>
          <select
            value={settings.analysisLanguage}
            onChange={(e) =>
              updateSettings({ analysisLanguage: e.target.value as AnalysisLanguage })
            }
            className="mt-1.5 w-full sm:w-80 rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13px] text-[#141517] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="auto">Détection automatique (Français / Anglais)</option>
            <option value="fr">Français uniquement</option>
            <option value="en">Anglais uniquement</option>
          </select>
          <p className="mt-1 text-[12px] text-[#6B7280]">
            Analyse réalisée directement sur votre appareil pour préserver la confidentialité des avis.
          </p>
        </label>

        <label className="block">
          <span className="text-[13px] font-medium text-[#374151]">
            Nombre minimal d’avis pour retenir un sujet client
          </span>
          <select
            value={settings.minThemeSupportCount}
            onChange={(e) =>
              updateSettings({ minThemeSupportCount: Number(e.target.value) })
            }
            className="mt-1.5 w-full sm:w-80 rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13px] text-[#141517] focus:border-[#2563EB] focus:outline-none"
          >
            <option value={1}>1 avis (petits échantillons)</option>
            <option value={2}>2 avis (recommandé)</option>
            <option value={3}>3 avis</option>
            <option value={5}>5 avis (volumes importants)</option>
          </select>
        </label>
      </section>

      {/* Cleaning defaults */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
        <h3 className="font-display text-[15px] font-semibold text-[#141517]">
          Préférences lors de l’importation
        </h3>

        {[
          {
            key: 'defaultRemoveDuplicates' as const,
            title: 'Retirer automatiquement les avis répétés',
            desc: 'Active cette vérification par défaut lorsqu’un fichier est importé en mode « à préparer ».',
          },
          {
            key: 'defaultStripHtml' as const,
            title: 'Nettoyer la présentation des textes',
            desc: 'Retire les résidus de mise en forme éventuels tout en conservant le commentaire d’origine.',
          },
          {
            key: 'confirmBeforeReset' as const,
            title: 'Demander confirmation avant réinitialisation',
            desc: 'Affiche un message de confirmation avant d’effacer le fichier actif.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-start justify-between gap-4 rounded-lg border border-[#F3F4F6] bg-[#F9FAFB] px-4 py-3 cursor-pointer"
          >
            <div>
              <div className="text-[13.5px] font-medium text-[#141517]">{item.title}</div>
              <div className="mt-0.5 text-[12px] text-[#6B7280]">{item.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={settings[item.key]}
              onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
              className="mt-1 h-4 w-4 rounded border-[#D1D5DB] text-[#141517] focus:ring-[#2563EB]"
            />
          </label>
        ))}
      </section>

      {/* Confidentiality & History */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-[15px] font-semibold text-[#141517]">
            Historique enregistré sur cet appareil
          </h3>
          <p className="mt-1 text-[13px] text-[#6B7280]">
            {history.length} analyse(s) enregistrée(s). Vos fichiers d’avis clients ne quittent jamais votre appareil.
          </p>
        </div>
        <button
          disabled={history.length === 0}
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEE2E2] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
        >
          <Trash2 className="h-4 w-4" />
          <span>Vider l’historique</span>
        </button>
      </section>

      <ConfirmModal
        open={confirmOpen}
        title="Vider l’historique ?"
        description="Cette action supprimera définitivement les résumés d’analyses enregistrés sur cet appareil."
        confirmLabel="Supprimer"
        destructive
        onConfirm={() => {
          setConfirmOpen(false);
          clearHistory();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
