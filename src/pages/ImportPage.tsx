import React, { useMemo, useRef, useState } from 'react';
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Trash2,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WorkflowStepper } from '../components/WorkflowStepper';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  detectColumns,
  downloadCsvTemplate,
  formatFileSize,
  parseCsvFile,
} from '../lib/csvParser';
import { cleanAndAuditDataset } from '../lib/dataCleaner';
import { formatNumber, formatPercent } from '../lib/formatters';
import type {
  CleaningOptions,
  ColumnMapping,
  DatasetSourceType,
  ImportMode,
} from '../types/analytics';

const CLEANED_VISUAL = '/src/assets/images/import_cleaned_visual_1797804651072.jpg';
const RAW_VISUAL = '/src/assets/images/import_raw_visual_1797804652207.jpg';

const EMPTY_MAPPING: ColumnMapping = {
  reviewText: '',
  rating: '',
  category: '',
  department: '',
  division: '',
  recommended: '',
  positiveFeedbackCount: '',
  age: '',
  clothingId: '',
  date: '',
  title: '',
  author: '',
};

export const ImportPage: React.FC = () => {
  const {
    rawDataset,
    setRawDataset,
    validatedDataset,
    validateDataset,
    setActivePage,
    settings,
    pushToast,
    resetActiveDataset,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<ImportMode>(
    rawDataset?.importMode ?? 'cleaned'
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [showAdvancedMapping, setShowAdvancedMapping] = useState(
    rawDataset?.importMode === 'raw'
  );
  const [cleanedImgErr, setCleanedImgErr] = useState(false);
  const [rawImgErr, setRawImgErr] = useState(false);

  const [sourceType, setSourceType] = useState<DatasetSourceType>(
    rawDataset?.sourceType ?? 'sector'
  );
  const [sourceNote, setSourceNote] = useState<string>(rawDataset?.sourceNote ?? '');

  const [mapping, setMapping] = useState<ColumnMapping>(() =>
    rawDataset ? detectColumns(rawDataset.headers, rawDataset.rows) : EMPTY_MAPPING
  );

  const [cleaningOptions, setCleaningOptions] = useState<CleaningOptions>(() => ({
    removeDuplicates:
      rawDataset?.importMode === 'cleaned' ? false : settings.defaultRemoveDuplicates,
    removeEmptyReviews: true,
    normalizeWhitespace: true,
    stripHtmlTags: rawDataset?.importMode === 'cleaned' ? false : settings.defaultStripHtml,
  }));

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<'preview' | 'missing' | 'rejected'>('preview');

  const selectMode = (mode: ImportMode) => {
    setImportMode(mode);
    setShowAdvancedMapping(mode === 'raw');
    if (mode === 'cleaned') {
      setCleaningOptions({
        removeDuplicates: false,
        removeEmptyReviews: true,
        normalizeWhitespace: true,
        stripHtmlTags: false,
      });
    } else {
      setCleaningOptions({
        removeDuplicates: settings.defaultRemoveDuplicates,
        removeEmptyReviews: true,
        normalizeWhitespace: true,
        stripHtmlTags: settings.defaultStripHtml,
      });
    }
  };

  const triggerUploadForMode = (mode: ImportMode) => {
    selectMode(mode);
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 0);
  };

  const handleFile = async (file: File, modeOverride?: ImportMode) => {
    const activeMode = modeOverride ?? importMode;
    setParseError(null);
    setIsParsing(true);
    try {
      const ds = await parseCsvFile(file, sourceType, sourceNote, activeMode);
      setRawDataset(ds);
      const detected = detectColumns(ds.headers, ds.rows);
      setMapping(detected);
      setPreviewTab('preview');
      setShowAdvancedMapping(activeMode === 'raw' || !detected.reviewText);
      pushToast(
        'success',
        `Fichier « ${ds.fileName} » importé (${formatNumber(ds.rows.length)} avis · ${activeMode === 'cleaned' ? 'déjà préparé' : 'à préparer'}).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Impossible de lire ce fichier.';
      setParseError(msg);
      pushToast('error', msg);
    } finally {
      setIsParsing(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = '';
  };

  const auditPreview = useMemo(() => {
    if (!rawDataset || !mapping.reviewText) return null;
    return cleanAndAuditDataset(
      { ...rawDataset, sourceType, sourceNote, importMode },
      mapping,
      cleaningOptions
    );
  }, [rawDataset, mapping, cleaningOptions, sourceType, sourceNote, importMode]);

  const totalMissingCells = useMemo(() => {
    if (!auditPreview) return 0;
    return auditPreview.missingByColumn.reduce((acc, col) => acc + col.missingCount, 0);
  }, [auditPreview]);

  const readinessStatus = useMemo(() => {
    if (!auditPreview) {
      return { label: 'Colonne commentaire à sélectionner', tone: 'text-[#B91C1C]' };
    }
    if (auditPreview.validRows.length === 0) {
      return { label: 'Aucun avis exploitable', tone: 'text-[#B91C1C]' };
    }
    if (auditPreview.duplicateCount > 0 || auditPreview.emptyReviewCount > 0 || totalMissingCells > 0) {
      return { label: 'Vérification recommandée', tone: 'text-[#B45309]' };
    }
    return { label: 'Prêt pour l’analyse', tone: 'text-[#15803D]' };
  }, [auditPreview, totalMissingCells]);

  const handleValidate = () => {
    if (!auditPreview) {
      pushToast('error', 'Veuillez sélectionner la colonne contenant les commentaires clients.');
      return;
    }
    if (auditPreview.validRows.length === 0) {
      pushToast('error', 'Aucun avis exploitable après vérification.');
      return;
    }
    validateDataset(auditPreview);
  };

  const detectedKeyColumns = useMemo(() => {
    const entries: Array<{ label: string; col: string }> = [
      { label: 'Commentaire', col: mapping.reviewText },
      { label: 'Note', col: mapping.rating },
      { label: 'Recommandation', col: mapping.recommended },
      { label: 'Département', col: mapping.department },
      { label: 'Division', col: mapping.division },
      { label: 'Catégorie', col: mapping.category },
      { label: 'Votes utiles', col: mapping.positiveFeedbackCount },
      { label: 'Âge', col: mapping.age },
      { label: 'Référence article', col: mapping.clothingId },
      { label: 'Titre', col: mapping.title },
    ];
    return entries.filter((e) => Boolean(e.col));
  }, [mapping]);

  return (
    <div className="space-y-6">
      <WorkflowStepper />

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={onFileSelect}
        className="hidden"
      />

      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#111214]">
            Importer vos avis clients
          </h2>
          <p className="mt-1 text-[13.5px] text-[#6B7280]">
            Sélectionnez votre mode d’importation, déposez votre fichier puis validez avant de lancer l’analyse.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={downloadCsvTemplate}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Modèle de fichier</span>
          </button>
          {rawDataset && (
            <button
              onClick={() =>
                settings.confirmBeforeReset ? setConfirmResetOpen(true) : resetActiveDataset()
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" />
              <span>Réinitialiser</span>
            </button>
          )}
        </div>
      </div>

      {/* TWO LARGE VISUAL IMPORT CARDS ONLY */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Option 1: Already prepared */}
        <button
          type="button"
          onClick={() => selectMode('cleaned')}
          className={`group flex flex-col overflow-hidden rounded-xl border bg-white text-left transition-all duration-200 hover:-translate-y-[1px] ${
            importMode === 'cleaned'
              ? 'border-[#111214] shadow-[0_10px_30px_rgba(16,24,40,0.08)]'
              : 'border-[#E5E7EB] shadow-[0_1px_2px_rgba(16,24,40,0.03)] hover:border-[#9CA3AF]'
          }`}
        >
          <div className="relative h-44 w-full overflow-hidden bg-[#F6F7F9] border-b border-[#E5E7EB]">
            {!cleanedImgErr ? (
              <img
                src={CLEANED_VISUAL}
                alt="Couches de verre organisées illustrant un fichier d’avis déjà préparé"
                referrerPolicy="no-referrer"
                onError={() => setCleanedImgErr(true)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Sparkles className="h-10 w-10 text-[#16A34A]" />
              </div>
            )}
          </div>
          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="font-mono text-[#15803D] font-medium">Option 01</span>
                {importMode === 'cleaned' && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#111214]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                    Sélectionnée
                  </span>
                )}
              </div>
              <h3 className="mt-2 font-display text-[17px] font-semibold text-[#111214]">
                Importer un fichier déjà préparé
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
                Importez directement votre fichier d’avis clients pour commencer l’analyse.
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between pt-3.5 border-t border-[#F3F4F6]">
              <span className="text-[12px] text-[#6B7280]">Démarrage rapide</span>
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  triggerUploadForMode('cleaned');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#111214] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#2A2D33] transition-colors"
              >
                <Upload className="h-3.5 w-3.5" />
                Importer le fichier
              </span>
            </div>
          </div>
        </button>

        {/* Option 2: Needs preparation */}
        <button
          type="button"
          onClick={() => selectMode('raw')}
          className={`group flex flex-col overflow-hidden rounded-xl border bg-white text-left transition-all duration-200 hover:-translate-y-[1px] ${
            importMode === 'raw'
              ? 'border-[#111214] shadow-[0_10px_30px_rgba(16,24,40,0.08)]'
              : 'border-[#E5E7EB] shadow-[0_1px_2px_rgba(16,24,40,0.03)] hover:border-[#9CA3AF]'
          }`}
        >
          <div className="relative h-44 w-full overflow-hidden bg-[#F6F7F9] border-b border-[#E5E7EB]">
            {!rawImgErr ? (
              <img
                src={RAW_VISUAL}
                alt="Feuilles en tri prismatique illustrant un fichier d’avis à vérifier"
                referrerPolicy="no-referrer"
                onError={() => setRawImgErr(true)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <SlidersHorizontal className="h-10 w-10 text-[#D97706]" />
              </div>
            )}
          </div>
          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="font-mono text-[#B45309] font-medium">Option 02</span>
                {importMode === 'raw' && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#111214]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                    Sélectionnée
                  </span>
                )}
              </div>
              <h3 className="mt-2 font-display text-[17px] font-semibold text-[#111214]">
                Importer un fichier à préparer
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
                Importez vos avis clients et vérifiez leur qualité avant de lancer l’analyse.
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between pt-3.5 border-t border-[#F3F4F6]">
              <span className="text-[12px] text-[#6B7280]">Vérification guidée</span>
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  triggerUploadForMode('raw');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#111214] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#2A2D33] transition-colors"
              >
                <Upload className="h-3.5 w-3.5" />
                Importer le fichier
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={`rounded-xl border-2 border-dashed px-6 py-7 text-center transition-colors ${
          isDragging
            ? 'border-[#2563EB] bg-[#EFF6FF]/60'
            : 'border-[#D1D5DB] bg-white hover:border-[#9CA3AF]'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F3F4F6] text-[#111214] shrink-0">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div className="text-center sm:text-left">
            <div className="text-[14px] font-medium text-[#111214]">
              {isParsing ? 'Chargement de votre fichier en cours…' : 'Déposer votre fichier ici'}
            </div>
            <p className="text-[12.5px] text-[#6B7280]">
              Formats acceptés : fichier tableur CSV
            </p>
          </div>
          <div className="flex items-center gap-2.5 sm:ml-auto shrink-0">
            <button
              disabled={isParsing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-4 py-2 text-[13px] font-medium text-[#111214] hover:bg-[#F9FAFB] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <span>Parcourir</span>
            </button>
            <button
              disabled={isParsing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#111214] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#2A2D33] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{rawDataset ? 'Remplacer le fichier' : 'Importer le fichier'}</span>
            </button>
          </div>
        </div>

        {parseError && (
          <div className="mx-auto mt-4 max-w-lg rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B91C1C]">
            {parseError}
          </div>
        )}
      </div>

      {/* Clear Business Summary after import */}
      {rawDataset && (
        <>
          <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
                  Résumé de votre fichier
                </h3>
                <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                  {rawDataset.fileName} · {formatFileSize(rawDataset.fileSizeBytes)} ·{' '}
                  {importMode === 'cleaned' ? 'Fichier déjà préparé' : 'Fichier à préparer'}
                </p>
              </div>
              <div className="text-[12.5px] font-medium">
                <span className="text-[#6B7280]">État de préparation du fichier : </span>
                <span className={readinessStatus.tone}>{readinessStatus.label}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-lg bg-[#F9FAFB] px-4 py-3 border border-[#F3F4F6]">
                <div className="text-[12px] text-[#6B7280]">Nombre d’avis importés</div>
                <div className="mt-1 font-mono text-[22px] font-semibold text-[#111214] tabular-nums">
                  {formatNumber(auditPreview?.importedRows ?? rawDataset.rows.length)}
                </div>
              </div>
              <div className="rounded-lg bg-[#F9FAFB] px-4 py-3 border border-[#F3F4F6]">
                <div className="text-[12px] text-[#6B7280]">Informations manquantes</div>
                <div className="mt-1 font-mono text-[22px] font-semibold text-[#B45309] tabular-nums">
                  {formatNumber(totalMissingCells)}
                </div>
              </div>
              <div className="rounded-lg bg-[#F9FAFB] px-4 py-3 border border-[#F3F4F6]">
                <div className="text-[12px] text-[#6B7280]">Avis répétés</div>
                <div className="mt-1 font-mono text-[22px] font-semibold text-[#1D4ED8] tabular-nums">
                  {formatNumber(auditPreview?.duplicateCount ?? 0)}
                </div>
              </div>
              <div className="rounded-lg bg-[#F0FDF4] px-4 py-3 border border-[#DCFCE7]">
                <div className="text-[12px] text-[#15803D]">Avis exploitables</div>
                <div className="mt-1 font-mono text-[22px] font-semibold text-[#15803D] tabular-nums">
                  {formatNumber(auditPreview?.validRows.length ?? 0)}
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Columns & Source Qualification */}
            <div className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
                    Informations identifiées
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                    Vérifiez que les colonnes de votre fichier correspondent aux bons indicateurs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdvancedMapping((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{showAdvancedMapping ? 'Masquer le détail' : 'Ajuster les colonnes'}</span>
                </button>
              </div>

              <div className="rounded-lg bg-[#F9FAFB] border border-[#F3F4F6] p-4">
                <div className="text-[12px] font-medium text-[#6B7280] mb-2">
                  Rubriques reconnues ({detectedKeyColumns.length})
                </div>
                {detectedKeyColumns.length > 0 ? (
                  <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-[12.5px] text-[#111214]">
                    {detectedKeyColumns.map((item) => (
                      <span key={item.label} className="whitespace-nowrap">
                        <span className="text-[#6B7280]">{item.label} :</span>{' '}
                        <span className="font-medium">{item.col}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12.5px] text-[#B91C1C]">
                    La colonne contenant les commentaires clients n’a pas encore été sélectionnée.
                  </p>
                )}
              </div>

              {showAdvancedMapping && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
                  <label className="block sm:col-span-2 lg:col-span-3">
                    <span className="text-[12px] font-medium text-[#374151]">
                      Commentaire client (obligatoire)
                    </span>
                    <select
                      value={mapping.reviewText}
                      onChange={(e) => setMapping({ ...mapping, reviewText: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[13px] text-[#111214] focus:border-[#2563EB] focus:outline-none"
                    >
                      <option value="">— Sélectionner une colonne —</option>
                      {rawDataset.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </label>

                  {[
                    { key: 'rating', label: 'Note attribuée' },
                    { key: 'recommended', label: 'Recommandation client' },
                    { key: 'department', label: 'Département' },
                    { key: 'division', label: 'Division' },
                    { key: 'category', label: 'Catégorie produit' },
                    { key: 'positiveFeedbackCount', label: 'Votes utiles' },
                    { key: 'age', label: 'Âge client' },
                    { key: 'clothingId', label: 'Référence article' },
                    { key: 'title', label: 'Titre de l’avis' },
                  ].map((field) => (
                    <label key={field.key} className="block">
                      <span className="text-[11.5px] font-medium text-[#4B5563]">
                        {field.label}
                      </span>
                      <select
                        value={mapping[field.key as keyof ColumnMapping]}
                        onChange={(e) =>
                          setMapping({ ...mapping, [field.key]: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-[12.5px] text-[#111214] focus:border-[#2563EB] focus:outline-none"
                      >
                        <option value="">Non utilisée</option>
                        {rawDataset.headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}

              {/* Honest Source Qualification */}
              <div className="border-t border-[#F3F4F6] pt-4 space-y-2.5">
                <span className="block text-[12.5px] font-medium text-[#374151]">
                  Origine des avis importés
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    {
                      id: 'sector' as DatasetSourceType,
                      label: 'Mode / Retail général',
                      sub: 'Étude sectorielle',
                    },
                    {
                      id: 'zara' as DatasetSourceType,
                      label: 'Avis ZARA collectés',
                      sub: 'Base fournie par vous',
                    },
                    {
                      id: 'other' as DatasetSourceType,
                      label: 'Autre source',
                      sub: 'Enquête, test interne',
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSourceType(opt.id)}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        sourceType === opt.id
                          ? 'border-[#111214] bg-[#F9FAFB] text-[#111214]'
                          : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold">{opt.label}</div>
                      <div className="text-[11px] text-[#6B7280]">{opt.sub}</div>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={sourceNote}
                  onChange={(e) => setSourceNote(e.target.value)}
                  placeholder="Précision sur la source (facultatif)"
                  className="w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] text-[#111214] placeholder:text-[#9CA3AF] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>

            {/* Right: Preparation options & Validation */}
            <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between space-y-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-[15.5px] font-semibold text-[#111214]">
                    {importMode === 'raw' ? 'Préparation et validation' : 'Validation avant analyse'}
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                    {importMode === 'raw'
                      ? 'Choisissez les vérifications à appliquer avant de lancer l’analyse.'
                      : 'Les commentaires originaux sont intégralement conservés.'}
                  </p>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      key: 'removeEmptyReviews' as const,
                      label: 'Exclure les commentaires vides',
                      count: auditPreview?.emptyReviewCount ?? 0,
                    },
                    {
                      key: 'removeDuplicates' as const,
                      label: 'Exclure les avis répétés',
                      count: auditPreview?.duplicateCount ?? 0,
                    },
                    {
                      key: 'normalizeWhitespace' as const,
                      label: 'Uniformiser la présentation des textes',
                      count: null,
                    },
                    {
                      key: 'stripHtmlTags' as const,
                      label: 'Retirer les résidus de mise en forme',
                      count: null,
                    },
                  ].map((opt) => (
                    <label
                      key={opt.key}
                      className="flex items-start justify-between gap-3 rounded-lg border border-[#F3F4F6] bg-[#F9FAFB] px-3 py-2.5 cursor-pointer"
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={cleaningOptions[opt.key]}
                          onChange={(e) =>
                            setCleaningOptions({
                              ...cleaningOptions,
                              [opt.key]: e.target.checked,
                            })
                          }
                          className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#111214] focus:ring-[#2563EB]"
                        />
                        <span className="text-[12.5px] text-[#374151] leading-snug">
                          {opt.label}
                        </span>
                      </div>
                      {opt.count !== null && (
                        <span className="font-mono text-[12px] text-[#6B7280] tabular-nums shrink-0">
                          {formatNumber(opt.count)}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>

              {/* Validation CTA */}
              <div className="space-y-2.5 pt-2">
                {validatedDataset && (
                  <div className="flex items-center gap-2 rounded-lg bg-[#F0FDF4] px-3 py-2 text-[12.5px] font-medium text-[#15803D]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Fichier validé. Vous pouvez lancer l’analyse.</span>
                  </div>
                )}
                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={handleValidate}
                    disabled={!auditPreview || auditPreview.validRows.length === 0}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#111214] px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#2A2D33] disabled:opacity-40 transition-colors whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Valider le fichier</span>
                  </button>
                  {validatedDataset && (
                    <button
                      onClick={() => setActivePage('analysis')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                    >
                      <span>Analyser</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Preview / Missing / Rejected Table */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-3">
              <div className="flex items-center gap-1 rounded-lg bg-[#F3F4F6] p-1">
                {[
                  { id: 'preview' as const, label: 'Aperçu des avis (15 lignes)' },
                  { id: 'missing' as const, label: 'Informations manquantes' },
                  {
                    id: 'rejected' as const,
                    label: `Avis écartés (${auditPreview?.rejectedRows.length ?? 0})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setPreviewTab(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                      previewTab === tab.id
                        ? 'bg-white text-[#111214] shadow-sm'
                        : 'text-[#6B7280] hover:text-[#111214]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {previewTab === 'preview' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[12.5px]">
                  <thead className="bg-[#F9FAFB] text-[#6B7280] border-b border-[#E5E7EB]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium whitespace-nowrap">#</th>
                      {rawDataset.headers.slice(0, 8).map((h) => (
                        <th key={h} className="px-4 py-2.5 font-medium whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {rawDataset.rows.slice(0, 15).map((row, idx) => (
                      <tr key={idx} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#9CA3AF] tabular-nums">
                          {idx + 1}
                        </td>
                        {rawDataset.headers.slice(0, 8).map((h) => (
                          <td
                            key={h}
                            className="px-4 py-2.5 text-[#374151] max-w-[260px] truncate"
                            title={row[h]}
                          >
                            {row[h] ? row[h] : <span className="text-[#D1D5DB]">—</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {previewTab === 'missing' && auditPreview && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-[#F9FAFB] text-[#6B7280] border-b border-[#E5E7EB]">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Rubrique</th>
                      <th className="px-5 py-2.5 font-medium text-right">Informations manquantes</th>
                      <th className="px-5 py-2.5 font-medium text-right">Part</th>
                      <th className="px-5 py-2.5 font-medium">État</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {auditPreview.missingByColumn.map((col) => (
                      <tr key={col.column} className="hover:bg-[#F9FAFB]">
                        <td className="px-5 py-2.5 font-medium text-[#111214]">{col.column}</td>
                        <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#374151]">
                          {formatNumber(col.missingCount)}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#6B7280]">
                          {formatPercent(col.missingPct)}
                        </td>
                        <td className="px-5 py-2.5 text-[12px]">
                          {col.missingCount === 0 ? (
                            <span className="text-[#15803D]">Complet</span>
                          ) : col.missingPct >= 30 ? (
                            <span className="inline-flex items-center gap-1 text-[#B91C1C]">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              À compléter
                            </span>
                          ) : (
                            <span className="text-[#B45309]">Partiel</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {previewTab === 'rejected' && auditPreview && (
              <div className="overflow-x-auto">
                {auditPreview.rejectedRows.length === 0 ? (
                  <div className="p-8 text-center text-[13px] text-[#6B7280]">
                    Aucun avis écarté avec vos réglages actuels.
                  </div>
                ) : (
                  <table className="w-full text-left text-[12.5px]">
                    <thead className="bg-[#F9FAFB] text-[#6B7280] border-b border-[#E5E7EB]">
                      <tr>
                        <th className="px-5 py-2.5 font-medium whitespace-nowrap">Ligne</th>
                        <th className="px-5 py-2.5 font-medium">Motif</th>
                        <th className="px-5 py-2.5 font-medium">Commentaire d’origine</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {auditPreview.rejectedRows.slice(0, 50).map((rej) => (
                        <tr key={`${rej.rowIndex}_${rej.reason}`} className="hover:bg-[#F9FAFB]">
                          <td className="px-5 py-2.5 font-mono tabular-nums text-[#6B7280]">
                            {rej.rowIndex}
                          </td>
                          <td className="px-5 py-2.5 text-[#B91C1C] font-medium whitespace-nowrap">
                            {rej.reasonLabel}
                          </td>
                          <td className="px-5 py-2.5 text-[#4B5563] max-w-xl truncate">
                            {rej.rawComment || <span className="text-[#9CA3AF]">(vide)</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <ConfirmModal
        open={confirmResetOpen}
        title="Réinitialiser le fichier actif ?"
        description="Le fichier importé, la vérification et les résultats en cours seront effacés. Votre historique enregistré restera intact."
        confirmLabel="Réinitialiser"
        destructive
        onConfirm={() => {
          setConfirmResetOpen(false);
          resetActiveDataset();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
