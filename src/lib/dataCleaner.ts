import type {
  CleanedRow,
  CleaningOptions,
  ColumnMapping,
  ColumnMissingStat,
  RawDataset,
  RejectedRow,
  ValidatedDataset,
} from '../types/analytics';

const HTML_TAG_REGEX = /<[^>]+>/g;
const MULTI_SPACE_REGEX = /\s+/g;

const FR_STOP_MARKERS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'et', 'est', 'en', 'pour',
  'que', 'qui', 'dans', 'pas', 'très', 'mais', 'avec', 'sur', 'plus', 'bien',
  'cette', 'mon', 'ma', 'mes', 'jai', 'ce', 'trop', 'vraiment', 'tout', 'sont',
]);

const EN_STOP_MARKERS = new Set([
  'the', 'and', 'is', 'it', 'to', 'of', 'a', 'in', 'for', 'this', 'that', 'with',
  'was', 'but', 'very', 'my', 'on', 'not', 'are', 'have', 'great', 'love', 'wear',
  'fit', 'so', 'be', 'as', 'at', 'good', 'size', 'just', 'like', 'dress', 'shirt',
]);

export function detectTextLanguage(text: string): 'fr' | 'en' {
  const words = text
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-zàâäéèêëîïôöùûüÿç]+/i)
    .filter((w) => w.length >= 2);

  let frHits = 0;
  let enHits = 0;
  for (const w of words) {
    if (FR_STOP_MARKERS.has(w)) frHits++;
    if (EN_STOP_MARKERS.has(w)) enHits++;
  }

  if (/[àâäéèêëîïôöùûüÿç]/i.test(text)) frHits += 2;
  return frHits >= enHits && frHits > 0 ? 'fr' : 'en';
}

function parseRating(raw: string | null): { value: number | null; invalid: boolean } {
  if (!raw) return { value: null, invalid: false };
  const cleaned = raw.trim().replace(',', '.').replace(/\/(5|10)$/, '');
  if (!cleaned) return { value: null, invalid: false };
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0 || num > 10) {
    return { value: null, invalid: true };
  }
  return { value: num, invalid: false };
}

function parseRecommended(raw: string | null): boolean | null {
  if (!raw) return null;
  const val = raw.trim().toLowerCase();
  if (['1', 'true', 'yes', 'oui', 'y', 'o', 'vrai', 'recommended', 'recommandé', 'recommande'].includes(val)) {
    return true;
  }
  if (['0', 'false', 'no', 'non', 'n', 'faux', 'not recommended', 'non recommandé'].includes(val)) {
    return false;
  }
  return null;
}

export function cleanAndAuditDataset(
  raw: RawDataset,
  mapping: ColumnMapping,
  options: CleaningOptions
): ValidatedDataset {
  const importedRows = raw.rows.length;
  const validRows: CleanedRow[] = [];
  const rejectedRows: RejectedRow[] = [];
  const seenNormalized = new Set<string>();

  let duplicateCount = 0;
  let emptyReviewCount = 0;
  let invalidRatingCount = 0;
  let cleanedRowsCount = 0;
  let minRating: number | null = null;
  let maxRating: number | null = null;

  let frCount = 0;
  let enCount = 0;
  const categorySet = new Set<string>();
  const departmentSet = new Set<string>();
  const divisionSet = new Set<string>();

  // Missing values audit across all headers
  const missingByColumn: ColumnMissingStat[] = raw.headers.map((column) => {
    let missingCount = 0;
    for (const row of raw.rows) {
      const value = String(row[column] ?? '').trim();
      if (!value || value.toLowerCase() === 'null' || value.toLowerCase() === 'na' || value.toLowerCase() === 'n/a') {
        missingCount++;
      }
    }
    return {
      column,
      missingCount,
      missingPct: importedRows > 0 ? (missingCount / importedRows) * 100 : 0,
      totalCount: importedRows,
    };
  });

  raw.rows.forEach((row, index) => {
    const rowIndex = index + 1;
    const rawComment = mapping.reviewText ? String(row[mapping.reviewText] ?? '') : '';
    const rawTrimmed = rawComment.trim();

    if (!rawTrimmed || ['null', 'na', 'n/a', 'none', '-'].includes(rawTrimmed.toLowerCase())) {
      emptyReviewCount++;
      if (options.removeEmptyReviews) {
        rejectedRows.push({
          rowIndex,
          reason: 'empty_review',
          reasonLabel: 'Commentaire vide ou manquant',
          rawComment: rawComment,
        });
        return;
      }
    }

    let cleanedComment = rawComment;
    let wasCleaned = false;
    const cleaningNotes: string[] = [];

    if (options.stripHtmlTags && HTML_TAG_REGEX.test(cleanedComment)) {
      cleanedComment = cleanedComment.replace(HTML_TAG_REGEX, ' ');
      wasCleaned = true;
      cleaningNotes.push('Mise en forme ajustée');
    }

    if (options.normalizeWhitespace) {
      const normalized = cleanedComment.replace(MULTI_SPACE_REGEX, ' ').trim();
      if (normalized !== rawComment) {
        cleanedComment = normalized;
        wasCleaned = true;
        cleaningNotes.push('Présentation uniformisée');
      }
    } else {
      cleanedComment = cleanedComment.trim();
    }

    // Duplicate check on normalized text + rating/category combo to avoid dropping unrelated empty strings
    const dupKey = cleanedComment.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (dupKey.length > 0 && seenNormalized.has(dupKey)) {
      duplicateCount++;
      if (options.removeDuplicates) {
        rejectedRows.push({
          rowIndex,
          reason: 'duplicate',
          reasonLabel: 'Avis répété',
          rawComment,
        });
        return;
      } else {
        cleaningNotes.push('Avis répété (conservé)');
      }
    } else if (dupKey.length > 0) {
      seenNormalized.add(dupKey);
    }

    const ratingRaw = mapping.rating ? String(row[mapping.rating] ?? '').trim() || null : null;
    const parsedRating = parseRating(ratingRaw);
    if (parsedRating.invalid) {
      invalidRatingCount++;
      cleaningNotes.push(`Note invalide ignorée (${ratingRaw})`);
      wasCleaned = true;
    }

    if (parsedRating.value !== null) {
      if (minRating === null || parsedRating.value < minRating) minRating = parsedRating.value;
      if (maxRating === null || parsedRating.value > maxRating) maxRating = parsedRating.value;
    }

    const categoryRaw = mapping.category ? String(row[mapping.category] ?? '').trim() || null : null;
    if (categoryRaw) categorySet.add(categoryRaw);

    const departmentRaw = mapping.department ? String(row[mapping.department] ?? '').trim() || null : null;
    if (departmentRaw) departmentSet.add(departmentRaw);

    const divisionRaw = mapping.division ? String(row[mapping.division] ?? '').trim() || null : null;
    if (divisionRaw) divisionSet.add(divisionRaw);

    const recommendedRaw = mapping.recommended ? String(row[mapping.recommended] ?? '').trim() || null : null;
    const recommended = parseRecommended(recommendedRaw);

    const pfcRaw = mapping.positiveFeedbackCount
      ? String(row[mapping.positiveFeedbackCount] ?? '').trim()
      : '';
    const pfcNum = pfcRaw ? Number(pfcRaw.replace(',', '.')) : NaN;
    const positiveFeedbackCount = Number.isFinite(pfcNum) && pfcNum >= 0 ? Math.round(pfcNum) : null;

    const ageRaw = mapping.age ? String(row[mapping.age] ?? '').trim() : '';
    const ageNum = ageRaw ? Number(ageRaw) : NaN;
    const age = Number.isFinite(ageNum) && ageNum >= 10 && ageNum <= 110 ? Math.round(ageNum) : null;

    const clothingId = mapping.clothingId ? String(row[mapping.clothingId] ?? '').trim() || null : null;

    const dateRaw = mapping.date ? String(row[mapping.date] ?? '').trim() || null : null;
    const titleRaw = mapping.title ? String(row[mapping.title] ?? '').trim() || null : null;
    const authorRaw = mapping.author ? String(row[mapping.author] ?? '').trim() || null : null;

    if (wasCleaned) cleanedRowsCount++;

    if (cleanedComment.length > 0) {
      const lang = detectTextLanguage(cleanedComment);
      if (lang === 'fr') frCount++;
      else enCount++;
    }

    validRows.push({
      rowIndex,
      rawComment,
      cleanedComment,
      rating: parsedRating.value,
      ratingRaw,
      category: categoryRaw,
      department: departmentRaw,
      division: divisionRaw,
      recommended,
      recommendedRaw,
      positiveFeedbackCount,
      age,
      clothingId,
      date: dateRaw,
      title: titleRaw,
      author: authorRaw,
      wasCleaned,
      cleaningNotes,
    });
  });

  const totalLang = frCount + enCount;
  let detectedLanguage: 'fr' | 'en' | 'mixed' = 'fr';
  if (totalLang > 0) {
    const frShare = frCount / totalLang;
    if (frShare >= 0.72) detectedLanguage = 'fr';
    else if (frShare <= 0.28) detectedLanguage = 'en';
    else detectedLanguage = 'mixed';
  }

  let ratingScale: { min: number; max: number } | null = null;
  if (minRating !== null && maxRating !== null) {
    ratingScale = {
      min: minRating,
      max: maxRating <= 5 ? 5 : 10,
    };
  }

  const hasRating = validRows.some((r) => r.rating !== null);
  const hasCategory = categorySet.size > 0;
  const hasDepartment = departmentSet.size > 0;
  const hasDivision = divisionSet.size > 0;
  const hasRecommended = validRows.some((r) => r.recommended !== null);
  const hasPositiveFeedback = validRows.some((r) => r.positiveFeedbackCount !== null);
  const hasAge = validRows.some((r) => r.age !== null);
  const hasClothingId = validRows.some((r) => r.clothingId !== null);
  const hasDate = validRows.some((r) => r.date !== null);

  return {
    datasetId: raw.id,
    fileName: raw.fileName,
    sourceType: raw.sourceType,
    sourceNote: raw.sourceNote,
    importMode: raw.importMode,
    mapping,
    cleaningOptions: options,
    validatedAt: new Date().toISOString(),
    importedRows,
    validRows,
    cleanedRowsCount,
    rejectedRows,
    duplicateCount,
    emptyReviewCount,
    invalidRatingCount,
    ratingScale,
    missingByColumn,
    availableColumns: raw.headers,
    hasCategory,
    hasDepartment,
    hasDivision,
    hasRating,
    hasRecommended,
    hasPositiveFeedback,
    hasAge,
    hasClothingId,
    hasDate,
    detectedLanguage,
    categories: Array.from(categorySet).sort((a, b) => a.localeCompare(b, 'fr')),
    departments: Array.from(departmentSet).sort((a, b) => a.localeCompare(b, 'fr')),
    divisions: Array.from(divisionSet).sort((a, b) => a.localeCompare(b, 'fr')),
  };
}
