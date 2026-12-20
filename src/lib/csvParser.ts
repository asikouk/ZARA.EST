import Papa from 'papaparse';
import type {
  ColumnMapping,
  DatasetSourceType,
  ImportMode,
  RawDataset,
} from '../types/analytics';

const REVIEW_TEXT_PATTERNS = [
  /review[_\s-]*text/i,
  /^review$/i,
  /^comment(aire)?s?$/i,
  /^avis$/i,
  /^texte?$/i,
  /^feedback$/i,
  /^message$/i,
  /^body$/i,
  /^description$/i,
  /^verbatims?$/i,
  /customer[_\s-]*comment/i,
];

const RATING_PATTERNS = [
  /^rating$/i,
  /^note$/i,
  /^score$/i,
  /^stars?$/i,
  /^etoiles?$/i,
  /^étoiles?$/i,
  /rating[_\s-]*value/i,
  /overall[_\s-]*rating/i,
];

const CATEGORY_PATTERNS = [
  /^class[_\s-]*name$/i,
  /^categor(y|ie)s?$/i,
  /^catégories?$/i,
  /^product[_\s-]*(type|category|line|name)?$/i,
  /^produit$/i,
  /^type$/i,
  /^collection$/i,
  /^channel$/i,
  /^canal$/i,
];

const DEPARTMENT_PATTERNS = [
  /^department[_\s-]*name$/i,
  /^department$/i,
  /^departement$/i,
  /^département$/i,
  /^rayons?$/i,
];

const DIVISION_PATTERNS = [
  /^division[_\s-]*name$/i,
  /^division$/i,
  /^gamme$/i,
  /^univers$/i,
];

const POSITIVE_FEEDBACK_PATTERNS = [
  /positive[_\s-]*feedback[_\s-]*count/i,
  /helpful[_\s-]*(votes?|count)?/i,
  /votes?[_\s-]*utiles?/i,
  /^likes?$/i,
];

const AGE_PATTERNS = [/^age$/i, /^âge$/i, /customer[_\s-]*age/i];

const CLOTHING_ID_PATTERNS = [
  /clothing[_\s-]*id/i,
  /product[_\s-]*id/i,
  /^sku$/i,
  /^id[_\s-]*produit$/i,
  /^reference$/i,
  /^référence$/i,
];

const RECOMMENDED_PATTERNS = [
  /recommended[_\s-]*ind/i,
  /^recommend(ed|ation)?$/i,
  /^recommand(e|é|ation|er)?$/i,
  /would[_\s-]*recommend/i,
  /nps/i,
];

const DATE_PATTERNS = [
  /^date$/i,
  /review[_\s-]*date/i,
  /created[_\s-]*at/i,
  /posted[_\s-]*at/i,
  /^timestamp$/i,
  /^published$/i,
  /^time$/i,
];

const TITLE_PATTERNS = [
  /^title$/i,
  /^titre$/i,
  /^headline$/i,
  /^subject$/i,
  /^sujet$/i,
  /^summary$/i,
];

const AUTHOR_PATTERNS = [
  /^author$/i,
  /^auteur$/i,
  /^user(name)?$/i,
  /^customer[_\s-]*name$/i,
  /^client$/i,
  /^reviewer$/i,
  /^name$/i,
  /^nom$/i,
];

function matchHeader(
  headers: string[],
  patterns: RegExp[],
  used: Set<string>
): string {
  for (const pattern of patterns) {
    const found = headers.find((h) => !used.has(h) && pattern.test(h.trim()));
    if (found) return found;
  }
  return '';
}

function guessReviewColumnByContent(
  headers: string[],
  rows: Record<string, string>[],
  used: Set<string>
): string {
  const sample = rows.slice(0, 60);
  if (sample.length === 0) return '';

  let bestCol = '';
  let bestAvgLen = 0;

  for (const h of headers) {
    if (used.has(h)) continue;
    let totalLen = 0;
    let nonNumericCount = 0;
    let count = 0;

    for (const row of sample) {
      const val = (row[h] ?? '').trim();
      if (!val) continue;
      count++;
      totalLen += val.length;
      if (isNaN(Number(val.replace(',', '.')))) {
        nonNumericCount++;
      }
    }

    if (count > 0 && nonNumericCount / count > 0.7) {
      const avg = totalLen / count;
      if (avg > bestAvgLen && avg > 18) {
        bestAvgLen = avg;
        bestCol = h;
      }
    }
  }

  return bestCol;
}

export function detectColumns(
  headers: string[],
  rows: Record<string, string>[]
): ColumnMapping {
  const used = new Set<string>();

  let reviewText = matchHeader(headers, REVIEW_TEXT_PATTERNS, used);
  if (!reviewText) {
    reviewText = guessReviewColumnByContent(headers, rows, used);
  }
  if (reviewText) used.add(reviewText);

  const rating = matchHeader(headers, RATING_PATTERNS, used);
  if (rating) used.add(rating);

  const category = matchHeader(headers, CATEGORY_PATTERNS, used);
  if (category) used.add(category);

  const department = matchHeader(headers, DEPARTMENT_PATTERNS, used);
  if (department) used.add(department);

  const division = matchHeader(headers, DIVISION_PATTERNS, used);
  if (division) used.add(division);

  const recommended = matchHeader(headers, RECOMMENDED_PATTERNS, used);
  if (recommended) used.add(recommended);

  const positiveFeedbackCount = matchHeader(headers, POSITIVE_FEEDBACK_PATTERNS, used);
  if (positiveFeedbackCount) used.add(positiveFeedbackCount);

  const age = matchHeader(headers, AGE_PATTERNS, used);
  if (age) used.add(age);

  const clothingId = matchHeader(headers, CLOTHING_ID_PATTERNS, used);
  if (clothingId) used.add(clothingId);

  const date = matchHeader(headers, DATE_PATTERNS, used);
  if (date) used.add(date);

  const title = matchHeader(headers, TITLE_PATTERNS, used);
  if (title) used.add(title);

  const author = matchHeader(headers, AUTHOR_PATTERNS, used);
  if (author) used.add(author);

  return {
    reviewText,
    rating,
    category,
    department,
    division,
    recommended,
    positiveFeedbackCount,
    age,
    clothingId,
    date,
    title,
    author,
  };
}

export async function parseCsvFile(
  file: File,
  sourceType: DatasetSourceType = 'sector',
  sourceNote = '',
  importMode: ImportMode = 'raw'
): Promise<RawDataset> {
  return new Promise((resolve, reject) => {
    if (!file.name.toLowerCase().endsWith('.csv') && !file.type.includes('csv') && !file.type.includes('text')) {
      reject(new Error('Format de fichier non accepté. Veuillez sélectionner un fichier CSV.'));
      return;
    }

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
      transformHeader: (header) => header.replace(/^\uFEFF/, '').trim(),
      complete: (results) => {
        const headers = (results.meta.fields ?? []).filter((h) => h.length > 0);
        if (headers.length === 0) {
          reject(new Error('Le fichier ne contient aucun titre de colonne exploitable.'));
          return;
        }

        const rows = results.data.filter((row) =>
          headers.some((h) => String(row[h] ?? '').trim().length > 0)
        );

        if (rows.length === 0) {
          reject(new Error('Le fichier ne contient aucun avis client exploitable.'));
          return;
        }

        const dataset: RawDataset = {
          id: `ds_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          fileName: file.name,
          fileSizeBytes: file.size,
          importedAt: new Date().toISOString(),
          delimiter: results.meta.delimiter || ',',
          headers,
          rows,
          sourceType,
          sourceNote: sourceNote.trim(),
          importMode,
        };

        resolve(dataset);
      },
      error: (err) => {
        reject(new Error(`Impossible de lire ce fichier : ${err.message}`));
      },
    });
  });
}

export function downloadCsvTemplate(): void {
  const headers = [
    'Clothing ID',
    'Age',
    'Title',
    'Review Text',
    'Rating',
    'Recommended IND',
    'Positive Feedback Count',
    'Division Name',
    'Department Name',
    'Class Name',
  ];
  const csvContent = `\uFEFF${headers.join(',')}\n`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'modele_import_avis_clients.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`;
}

export function getSourceTypeLabel(sourceType: DatasetSourceType): string {
  if (sourceType === 'zara') return 'Données spécifiques ZARA (déclarées par l’utilisateur)';
  if (sourceType === 'sector') return 'Données sectorielles mode / retail (non spécifiques à ZARA)';
  return 'Autre jeu de données client';
}
