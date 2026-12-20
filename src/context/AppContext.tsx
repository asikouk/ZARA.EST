import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { executeFullAnalysis } from '../lib/analysisPipeline';
import {
  clearAllStoredHistory,
  loadHistory,
  loadProfile,
  loadSettings,
  saveHistory,
  saveProfile,
  saveSettings,
} from '../lib/storage';
import type {
  AnalysisLanguage,
  AnalysisResult,
  AppSettings,
  HistoryEntry,
  PageId,
  RawDataset,
  UserProfile,
  ValidatedDataset,
  WorkflowStatus,
} from '../types/analytics';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  rawDataset: RawDataset | null;
  setRawDataset: (ds: RawDataset | null) => void;
  validatedDataset: ValidatedDataset | null;
  validateDataset: (ds: ValidatedDataset) => void;
  analysisResult: AnalysisResult | null;
  isAnalyzing: boolean;
  analysisProgress: number;
  analysisStepLabel: string;
  runAnalysis: (languageOverride?: AnalysisLanguage) => Promise<void>;
  workflowStatus: WorkflowStatus;
  history: HistoryEntry[];
  deleteHistoryEntry: (id: string) => void;
  clearHistory: () => void;
  settings: AppSettings;
  updateSettings: (next: Partial<AppSettings>) => void;
  profile: UserProfile;
  updateProfile: (next: Partial<UserProfile>) => void;
  resetActiveDataset: () => void;
  toasts: ToastMessage[];
  pushToast: (tone: ToastMessage['tone'], text: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [rawDataset, setRawDatasetState] = useState<RawDataset | null>(null);
  const [validatedDataset, setValidatedDataset] = useState<ValidatedDataset | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStepLabel, setAnalysisStepLabel] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], text: string) => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, tone, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const setRawDataset = useCallback((ds: RawDataset | null) => {
    setRawDatasetState(ds);
    // Strict workflow: importing resets validation and analysis — never auto-analyzes!
    setValidatedDataset(null);
    setAnalysisResult(null);
    setAnalysisProgress(0);
    setAnalysisStepLabel('');
  }, []);

  const validateDataset = useCallback(
    (ds: ValidatedDataset) => {
      setValidatedDataset(ds);
      setAnalysisResult(null);
      pushToast(
        'success',
        `Jeu de données validé : ${ds.validRows.length} avis exploitables prêts pour l’analyse.`
      );
    },
    [pushToast]
  );

  const runAnalysis = useCallback(
    async (languageOverride?: AnalysisLanguage) => {
      if (!validatedDataset || validatedDataset.validRows.length === 0) {
        pushToast('error', 'Veuillez d’abord importer et valider un jeu de données CSV.');
        return;
      }

      const lang = languageOverride ?? settings.analysisLanguage;
      setIsAnalyzing(true);
      setAnalysisProgress(12);
      setAnalysisStepLabel('Préparation des commentaires validés…');

      const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

      try {
        await pause(180);
        setAnalysisProgress(32);
        setAnalysisStepLabel('Analyse de sentiment textuelle (lexique FR/EN)…');

        await pause(220);
        setAnalysisProgress(58);
        setAnalysisStepLabel('Calculs quantitatifs et comparaisons par catégorie…');

        await pause(220);
        setAnalysisProgress(80);
        setAnalysisStepLabel('Extraction des thèmes, expressions et nuage de mots…');

        await pause(180);
        const result = executeFullAnalysis(
          validatedDataset,
          lang,
          settings.minThemeSupportCount
        );

        setAnalysisProgress(100);
        setAnalysisStepLabel('Génération des recommandations priorisées terminée.');
        setAnalysisResult(result);

        const newEntry: HistoryEntry = {
          id: result.id,
          datasetId: result.datasetId,
          fileName: result.fileName,
          sourceType: result.sourceType,
          sourceNote: result.sourceNote,
          completedAt: result.completedAt,
          languageSetting: result.languageSetting,
          importedRows: validatedDataset.importedRows,
          validRowsCount: result.quantitative.validReviewsCount,
          rejectedRowsCount: validatedDataset.rejectedRows.length,
          avgRating: result.quantitative.avgRating,
          ratingScaleMax: result.quantitative.ratingScaleMax,
          positiveRate: result.sentiment.positiveRate,
          negativeRate: result.sentiment.negativeRate,
          neutralRate: result.sentiment.neutralRate,
          netSentimentScore: result.sentiment.netSentimentScore,
          recommendationRate: result.quantitative.recommendationRate,
          topThemes: result.qualitative.themes.slice(0, 4).map((t) => t.label),
          recommendationsCount: result.recommendations.length,
          highPriorityCount: result.recommendations.filter((r) => r.priority === 'high').length,
        };

        setHistory((prev) => {
          const updated = [newEntry, ...prev].slice(0, 50);
          saveHistory(updated);
          return updated;
        });

        await pause(220);
        pushToast(
          'success',
          `Analyse terminée en ${result.durationMs} ms sur ${result.quantitative.validReviewsCount} avis.`
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erreur inattendue lors de l’analyse.';
        pushToast('error', message);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [validatedDataset, settings.analysisLanguage, settings.minThemeSupportCount, pushToast]
  );

  const deleteHistoryEntry = useCallback(
    (id: string) => {
      setHistory((prev) => {
        const updated = prev.filter((item) => item.id !== id);
        saveHistory(updated);
        return updated;
      });
      pushToast('info', 'Entrée supprimée de l’historique.');
    },
    [pushToast]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    clearAllStoredHistory();
    pushToast('info', 'Historique des analyses effacé.');
  }, [pushToast]);

  const updateSettings = useCallback(
    (next: Partial<AppSettings>) => {
      setSettings((prev) => ({ ...prev, ...next }));
      pushToast('success', 'Paramètres enregistrés.');
    },
    [pushToast]
  );

  const updateProfile = useCallback(
    (next: Partial<UserProfile>) => {
      setProfile((prev) => ({ ...prev, ...next }));
      pushToast('success', 'Profil mis à jour.');
    },
    [pushToast]
  );

  const resetActiveDataset = useCallback(() => {
    setRawDatasetState(null);
    setValidatedDataset(null);
    setAnalysisResult(null);
    setAnalysisProgress(0);
    setAnalysisStepLabel('');
    setActivePage('import');
    pushToast('info', 'Jeu de données actif réinitialisé.');
  }, [pushToast]);

  const workflowStatus: WorkflowStatus = analysisResult
    ? 'analyzed'
    : validatedDataset
      ? 'validated'
      : rawDataset
        ? 'imported'
        : 'empty';

  return (
    <AppContext.Provider
      value={{
        activePage,
        setActivePage,
        rawDataset,
        setRawDataset,
        validatedDataset,
        validateDataset,
        analysisResult,
        isAnalyzing,
        analysisProgress,
        analysisStepLabel,
        runAnalysis,
        workflowStatus,
        history,
        deleteHistoryEntry,
        clearHistory,
        settings,
        updateSettings,
        profile,
        updateProfile,
        resetActiveDataset,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé à l’intérieur de AppProvider');
  return ctx;
}
