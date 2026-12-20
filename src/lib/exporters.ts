import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { AnalysisResult, ValidatedDataset } from '../types/analytics';
import { getSourceTypeLabel } from './csvParser';
import {
  formatDateTime,
  formatDecimal,
  formatNumber,
  formatPercent,
  getSentimentLabelFr,
} from './formatters';

function safeFileSlug(name: string): string {
  return name
    .replace(/\.csv$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 40) || 'dataset';
}

export function exportResultsCsv(analysis: AnalysisResult): void {
  const headers = [
    'ligne_source',
    'commentaire_original',
    'note',
    'categorie',
    'recommande',
    'date',
    'sentiment_textuel',
    'score_sentiment',
    'termes_positifs',
    'termes_negatifs',
    'themes_identifies',
    'langue_detectee',
  ];

  const escapeCsv = (value: string | number | null | undefined): string => {
    const str = value === null || value === undefined ? '' : String(value);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const lines = [headers.join(';')];
  for (const r of analysis.reviews) {
    lines.push(
      [
        r.rowIndex,
        r.rawComment,
        r.rating ?? '',
        r.category ?? '',
        r.recommended === null ? '' : r.recommended ? 'Oui' : 'Non',
        r.date ?? '',
        getSentimentLabelFr(r.sentiment),
        String(r.sentimentScore).replace('.', ','),
        r.positiveHits.join(', '),
        r.negativeHits.join(', '),
        r.themeLabels.join(', '),
        r.detectedLang.toUpperCase(),
      ]
        .map(escapeCsv)
        .join(';')
    );
  }

  const csvContent = `\uFEFF${lines.join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `zara_ci_resultats_${safeFileSlug(analysis.fileName)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportExcelReport(
  analysis: AnalysisResult,
  validated: ValidatedDataset | null
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Synthèse exécutive
  const summaryRows: (string | number)[][] = [
    ['ZARA Customer Intelligence — Rapport Analytique'],
    ['Mention académique', 'Projet académique indépendant — non affilié à ZARA / Inditex'],
    ['Fichier analysé', analysis.fileName],
    ['Type de source', getSourceTypeLabel(analysis.sourceType)],
    ['Précision source', analysis.sourceNote || 'Non renseignée'],
    ['Date d’analyse', formatDateTime(analysis.completedAt)],
  ];
  if (analysis.quantitative.dateRange) {
    summaryRows.push([
      'Période couverte (dates réelles)',
      `${analysis.quantitative.dateRange.start} → ${analysis.quantitative.dateRange.end}`,
    ]);
  }
  summaryRows.push(
    ['Approche d’analyse', analysis.sentiment.methodName],
    [''],
    ['INDICATEURS CLÉS', 'VALEUR'],
    ['Lignes importées (brut)', validated?.importedRows ?? analysis.reviews.length],
    ['Avis valides analysés', analysis.quantitative.validReviewsCount],
    ['Lignes rejetées', validated?.rejectedRows.length ?? 0],
    ['Lignes nettoyées', validated?.cleanedRowsCount ?? 0],
    [
      'Note moyenne',
      analysis.quantitative.avgRating !== null && analysis.quantitative.ratingScaleMax !== null
        ? `${formatDecimal(analysis.quantitative.avgRating)}/${analysis.quantitative.ratingScaleMax}`
        : 'Non disponible',
    ],
    [
      'Note médiane',
      analysis.quantitative.medianRating !== null && analysis.quantitative.ratingScaleMax !== null
        ? `${formatDecimal(analysis.quantitative.medianRating)}/${analysis.quantitative.ratingScaleMax}`
        : 'Non disponible',
    ],
    [
      analysis.quantitative.csat.label,
      analysis.quantitative.csat.satisfiedRate !== null
        ? `${formatDecimal(analysis.quantitative.csat.satisfiedRate, 1)} % (${analysis.quantitative.csat.satisfiedCount}/${analysis.quantitative.csat.baseCount})`
        : 'Non disponible',
    ],
    ['Sentiment positif (%)', Number(analysis.sentiment.positiveRate.toFixed(1))],
    ['Sentiment neutre (%)', Number(analysis.sentiment.neutralRate.toFixed(1))],
    ['Sentiment négatif (%)', Number(analysis.sentiment.negativeRate.toFixed(1))],
    ['NSS (Net Sentiment Score)', Number(analysis.sentiment.netSentimentScore.toFixed(1))],
    [
      'Taux de recommandation (%)',
      analysis.quantitative.recommendationAvailable && analysis.quantitative.recommendationRate !== null
        ? Number(analysis.quantitative.recommendationRate.toFixed(1))
        : 'Non disponible',
    ]
  );
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 36 }, { wch: 52 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Synthèse');

  // Sheet 2: Quantitative
  const quantData: (string | number)[][] = [['DISTRIBUTION DES NOTES', 'Nombre', 'Pourcentage (%)']];
  if (analysis.quantitative.ratingDistribution.length > 0) {
    for (const d of analysis.quantitative.ratingDistribution) {
      quantData.push([d.label, d.count, Number(d.percentage.toFixed(1))]);
    }
  } else {
    quantData.push(['Aucune note numérique disponible', 0, 0]);
  }
  quantData.push(['']);
  quantData.push([
    analysis.quantitative.csat.label.toUpperCase(),
    'Base',
    'Satisfaits',
    'Non satisfaits',
    'Taux (%)',
  ]);
  if (analysis.quantitative.csat.satisfiedRate !== null) {
    quantData.push([
      'Global',
      analysis.quantitative.csat.baseCount,
      analysis.quantitative.csat.satisfiedCount,
      analysis.quantitative.csat.unsatisfiedCount,
      Number(analysis.quantitative.csat.satisfiedRate.toFixed(1)),
    ]);
    for (const c of analysis.quantitative.csat.byCategory) {
      quantData.push([c.name, c.baseCount, '', '', Number(c.satisfiedRate.toFixed(1))]);
    }
  } else {
    quantData.push(['Non calculable (notes 1–5 absentes)']);
  }
  quantData.push(['']);
  quantData.push([
    'COMPARAISON PAR CATÉGORIE',
    'Avis',
    'Note moyenne',
    'Positif (%)',
    'Neutre (%)',
    'Négatif (%)',
    'Recommandation (%)',
  ]);
  if (analysis.quantitative.categoryStats.length > 0) {
    for (const c of analysis.quantitative.categoryStats) {
      quantData.push([
        c.category,
        c.count,
        c.avgRating !== null ? Number(c.avgRating.toFixed(2)) : 'N/A',
        Number(c.positiveRate.toFixed(1)),
        Number(c.neutralRate.toFixed(1)),
        Number(c.negativeRate.toFixed(1)),
        c.recommendedRate !== null ? Number(c.recommendedRate.toFixed(1)) : 'N/A',
      ]);
    }
  } else {
    quantData.push(['Aucune colonne de catégorie disponible']);
  }
  const wsQuant = XLSX.utils.aoa_to_sheet(quantData);
  wsQuant['!cols'] = [{ wch: 28 }, { wch: 10 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsQuant, 'Quantitative');

  // Sheet 3: Sentiment
  const sentData = [
    ['Indicateur', 'Nombre', 'Pourcentage (%)'],
    ['Positif', analysis.sentiment.positiveCount, Number(analysis.sentiment.positiveRate.toFixed(1))],
    ['Neutre', analysis.sentiment.neutralCount, Number(analysis.sentiment.neutralRate.toFixed(1))],
    ['Négatif', analysis.sentiment.negativeCount, Number(analysis.sentiment.negativeRate.toFixed(1))],
    ['NSS (% Positif - % Négatif)', '', Number(analysis.sentiment.netSentimentScore.toFixed(1))],
    ['Total classifiés', analysis.sentiment.classifiedCount, 100],
    [''],
    ['Méthode', analysis.sentiment.methodName],
    ['Détails', analysis.sentiment.methodDescription],
  ];
  const wsSent = XLSX.utils.aoa_to_sheet(sentData);
  wsSent['!cols'] = [{ wch: 26 }, { wch: 18 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, wsSent, 'Sentiment');

  // Sheet 4: Qualitatif (Aspects Retail & Mots-clés)
  const qualData: (string | number)[][] = [
    [
      'ASPECTS RETAIL / THÈMES',
      'Avis uniques',
      'Mentions totales',
      'Part (%)',
      'Positifs',
      'Neutres',
      'Négatifs',
      '% Négatif',
      'Score aspect (-100 à +100)',
      'Note moyenne',
    ],
  ];
  for (const t of analysis.qualitative.themes) {
    qualData.push([
      t.label,
      t.count,
      t.mentionsCount,
      Number(t.sharePct.toFixed(1)),
      t.positiveCount,
      t.neutralCount,
      t.negativeCount,
      Number(t.negativeRate.toFixed(1)),
      t.aspectScore,
      t.avgRating !== null ? Number(t.avgRating.toFixed(2)) : 'N/A',
    ]);
  }
  qualData.push(['']);
  qualData.push(['MOTS FRÉQUENTS', 'Occurrences', 'Sentiment dominant', 'Avis positifs', 'Avis négatifs']);
  for (const w of analysis.qualitative.topWords) {
    qualData.push([
      w.word,
      w.count,
      getSentimentLabelFr(w.dominantSentiment),
      w.positiveCount,
      w.negativeCount,
    ]);
  }
  qualData.push(['']);
  qualData.push(['EXPRESSIONS FRÉQUENTES', 'Occurrences', 'Sentiment dominant']);
  for (const e of analysis.qualitative.topExpressions) {
    qualData.push([e.expression, e.count, getSentimentLabelFr(e.dominantSentiment)]);
  }
  const wsQual = XLSX.utils.aoa_to_sheet(qualData);
  wsQual['!cols'] = [
    { wch: 30 },
    { wch: 13 },
    { wch: 16 },
    { wch: 11 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 11 },
    { wch: 24 },
    { wch: 13 },
  ];
  XLSX.utils.book_append_sheet(wb, wsQual, 'Aspects & Qualitatif');

  // Sheet 5: Recommandations (10 champs)
  const recData = [
    [
      'Type',
      'Priorité',
      'Titre',
      'Aspect / Catégorie',
      'Avis concernés',
      'Part (%)',
      'Problème / Opportunité',
      'Preuve issue des données',
      'Impact potentiel',
      'Cause possible (hypothèse)',
      'Action concrète proposée',
      'KPI de suivi',
    ],
    ...analysis.recommendations.map((r) => [
      r.isPositiveOpportunity ? 'Opportunité positive' : 'Action corrective',
      r.priorityLabel,
      r.title,
      r.category,
      r.relatedMetrics.affectedCount,
      Number(r.relatedMetrics.affectedSharePct.toFixed(1)),
      r.issueOrOpportunity,
      r.evidence,
      r.potentialImpact,
      r.possibleCauseHypothesis,
      r.proposedImprovement,
      r.followUpKpi,
    ]),
  ];
  const wsRec = XLSX.utils.aoa_to_sheet(recData);
  wsRec['!cols'] = [
    { wch: 20 },
    { wch: 16 },
    { wch: 32 },
    { wch: 22 },
    { wch: 14 },
    { wch: 10 },
    { wch: 38 },
    { wch: 38 },
    { wch: 34 },
    { wch: 36 },
    { wch: 44 },
    { wch: 34 },
  ];
  XLSX.utils.book_append_sheet(wb, wsRec, 'Recommandations');

  // Sheet 6: Avis analysés
  const reviewRows = [
    ['Ligne', 'Commentaire original', 'Note', 'Catégorie', 'Recommandé', 'Sentiment', 'Score', 'Thèmes'],
    ...analysis.reviews.map((r) => [
      r.rowIndex,
      r.rawComment,
      r.rating ?? '',
      r.category ?? '',
      r.recommended === null ? '' : r.recommended ? 'Oui' : 'Non',
      getSentimentLabelFr(r.sentiment),
      r.sentimentScore,
      r.themeLabels.join(', '),
    ]),
  ];
  const wsReviews = XLSX.utils.aoa_to_sheet(reviewRows);
  wsReviews['!cols'] = [{ wch: 8 }, { wch: 64 }, { wch: 8 }, { wch: 18 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, wsReviews, 'Avis analysés');

  XLSX.writeFile(wb, `zara_ci_rapport_${safeFileSlug(analysis.fileName)}.xlsx`);
}

function drawPdfSentimentBar(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  posPct: number,
  neuPct: number,
  negPct: number
): number {
  const barH = 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  doc.text('Répartition visuelle du sentiment textuel', x, y);

  const barY = y + 3;
  const total = Math.max(0.01, posPct + neuPct + negPct);
  const wPos = (posPct / total) * width;
  const wNeu = (neuPct / total) * width;
  const wNeg = Math.max(0, width - wPos - wNeu);

  doc.setFillColor(22, 163, 74);
  if (wPos > 0) doc.rect(x, barY, wPos, barH, 'F');
  doc.setFillColor(217, 119, 6);
  if (wNeu > 0) doc.rect(x + wPos, barY, wNeu, barH, 'F');
  doc.setFillColor(220, 38, 38);
  if (wNeg > 0) doc.rect(x + wPos + wNeu, barY, wNeg, barH, 'F');

  // Legend below
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const legY = barY + barH + 4.5;
  doc.setFillColor(22, 163, 74);
  doc.rect(x, legY - 2.3, 2.6, 2.6, 'F');
  doc.setTextColor(31, 41, 55);
  doc.text(`Positif : ${formatPercent(posPct)}`, x + 4, legY);

  doc.setFillColor(217, 119, 6);
  doc.rect(x + 42, legY - 2.3, 2.6, 2.6, 'F');
  doc.text(`Neutre : ${formatPercent(neuPct)}`, x + 46, legY);

  doc.setFillColor(220, 38, 38);
  doc.rect(x + 84, legY - 2.3, 2.6, 2.6, 'F');
  doc.text(`Négatif : ${formatPercent(negPct)}`, x + 88, legY);

  return legY + 5;
}

function drawPdfAspectScoreChart(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  themes: AnalysisResult['qualitative']['themes']
): number {
  const items = themes.slice(0, 8);
  if (items.length === 0) return y;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  doc.text('Graphique — Retail Aspect Sentiment Score (-100 à +100)', x, y);

  const labelW = 48;
  const chartX = x + labelW;
  const chartW = width - labelW - 14;
  const zeroX = chartX + chartW / 2;
  let rowY = y + 6;
  const rowH = 5.6;

  // Axis center line
  doc.setDrawColor(209, 213, 219);
  doc.setLineWidth(0.3);
  doc.line(zeroX, rowY - 1.5, zeroX, rowY + items.length * rowH - 1.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  for (const t of items) {
    const cleanLabel = t.label.length > 26 ? `${t.label.slice(0, 24)}…` : t.label;
    doc.setTextColor(31, 41, 55);
    doc.text(cleanLabel, x, rowY + 2.8);

    const barMax = chartW / 2;
    const barW = (Math.min(100, Math.abs(t.aspectScore)) / 100) * barMax;
    if (t.aspectScore >= 0) {
      doc.setFillColor(22, 163, 74);
      if (barW > 0) doc.rect(zeroX, rowY, barW, 3.6, 'F');
    } else {
      doc.setFillColor(220, 38, 38);
      if (barW > 0) doc.rect(zeroX - barW, rowY, barW, 3.6, 'F');
    }

    doc.setTextColor(t.aspectScore >= 0 ? 21 : 185, t.aspectScore >= 0 ? 128 : 28, t.aspectScore >= 0 ? 61 : 28);
    doc.text(
      t.aspectScore > 0 ? `+${t.aspectScore}` : String(t.aspectScore),
      x + width - 1,
      rowY + 2.8,
      { align: 'right' }
    );
    rowY += rowH;
  }

  return rowY + 4;
}

export function exportPdfReport(
  analysis: AnalysisResult,
  validated: ValidatedDataset | null
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - 28;

  // Header band
  doc.setFillColor(20, 21, 23);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('ZARA Customer Intelligence', 14, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(209, 213, 219);
  doc.text('Rapport exécutif d’analyse de l’expérience client', 14, 22);
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text(
    'Projet académique indépendant — non affilié à ZARA / Inditex',
    14,
    28.5
  );

  // Dataset metadata
  doc.setTextColor(20, 21, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Aperçu du jeu de données', 14, 44);

  const metaBody: string[][] = [
    ['Fichier source', analysis.fileName],
    ['Nature des données', getSourceTypeLabel(analysis.sourceType)],
    ['Date d’exécution', formatDateTime(analysis.completedAt)],
  ];
  if (analysis.quantitative.dateRange) {
    metaBody.push([
      'Période couverte (dates réelles)',
      `${analysis.quantitative.dateRange.start} -> ${analysis.quantitative.dateRange.end}`,
    ]);
  }
  metaBody.push(
    [
      'Avis importés / exploitables / écartés',
      `${formatNumber(validated?.importedRows ?? analysis.reviews.length)} / ${formatNumber(analysis.quantitative.validReviewsCount)} / ${formatNumber(validated?.rejectedRows.length ?? 0)}`,
    ],
    ['Approche d’analyse', analysis.sentiment.methodName]
  );

  autoTable(doc, {
    startY: 47,
    theme: 'grid',
    headStyles: { fillColor: [243, 244, 246], textColor: [20, 21, 23], fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.8, textColor: [31, 41, 55] },
    head: [['Paramètre', 'Valeur']],
    body: metaBody,
  });

  // KPIs
  let currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Indicateurs clés, CSAT estimé et sentiment textuel', 14, currentY);

  autoTable(doc, {
    startY: currentY + 3,
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.6, textColor: [31, 41, 55] },
    head: [['Indicateur', 'Résultat', 'Détail']],
    body: [
      ['Avis valides analysés', formatNumber(analysis.quantitative.validReviewsCount), 'Base réelle après validation'],
      [
        'Note moyenne',
        analysis.quantitative.avgRating !== null && analysis.quantitative.ratingScaleMax !== null
          ? `${formatDecimal(analysis.quantitative.avgRating)} / ${analysis.quantitative.ratingScaleMax}`
          : 'Non disponible',
        analysis.quantitative.medianRating !== null && analysis.quantitative.ratingScaleMax !== null
          ? `Médiane : ${formatDecimal(analysis.quantitative.medianRating)} / ${analysis.quantitative.ratingScaleMax}`
          : 'Aucune note numérique valide',
      ],
      [
        analysis.quantitative.csat.label,
        analysis.quantitative.csat.satisfiedRate !== null
          ? formatPercent(analysis.quantitative.csat.satisfiedRate)
          : 'Non disponible',
        analysis.quantitative.csat.satisfiedRate !== null
          ? `${formatNumber(analysis.quantitative.csat.satisfiedCount)} satisfaits (notes 4-5) / ${formatNumber(analysis.quantitative.csat.baseCount)} notes`
          : 'Nécessite une échelle 1-5',
      ],
      ['Sentiment positif', formatPercent(analysis.sentiment.positiveRate), `${formatNumber(analysis.sentiment.positiveCount)} commentaires`],
      ['Sentiment neutre', formatPercent(analysis.sentiment.neutralRate), `${formatNumber(analysis.sentiment.neutralCount)} commentaires`],
      ['Sentiment négatif', formatPercent(analysis.sentiment.negativeRate), `${formatNumber(analysis.sentiment.negativeCount)} commentaires`],
      [
        'NSS (Net Sentiment Score)',
        `${analysis.sentiment.netSentimentScore > 0 ? '+' : ''}${formatDecimal(analysis.sentiment.netSentimentScore, 1)}`,
        '% positif moins % négatif (-100 à +100)',
      ],
      [
        'Taux de recommandation',
        analysis.quantitative.recommendationAvailable
          ? formatPercent(analysis.quantitative.recommendationRate)
          : 'Non disponible',
        analysis.quantitative.recommendationAvailable
          ? `${formatNumber(analysis.quantitative.recommendationYesCount)} / ${formatNumber(analysis.quantitative.recommendationBaseCount)} réponses`
          : 'Colonne absente ou non renseignée',
      ],
    ],
  });

  currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
  if (currentY > 250) {
    doc.addPage();
    currentY = 18;
  }
  currentY = drawPdfSentimentBar(
    doc,
    14,
    currentY,
    contentWidth,
    analysis.sentiment.positiveRate,
    analysis.sentiment.neutralRate,
    analysis.sentiment.negativeRate
  );

  // Rating distribution mini bar chart if ratings exist
  if (analysis.quantitative.ratingDistribution.length > 0) {
    if (currentY > 240) {
      doc.addPage();
      currentY = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(55, 65, 81);
    doc.text('Distribution des notes', 14, currentY + 2);
    const baseY = currentY + 6;
    const dist = analysis.quantitative.ratingDistribution;
    const maxPct = Math.max(1, ...dist.map((d) => d.percentage));
    const colW = Math.min(24, (contentWidth - 10) / Math.max(1, dist.length));
    const maxH = 18;
    dist.forEach((d, idx) => {
      const bx = 14 + idx * (colW + 4);
      const bh = (d.percentage / maxPct) * maxH;
      doc.setFillColor(37, 99, 235);
      doc.rect(bx, baseY + (maxH - bh), colW - 2, bh, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(31, 41, 55);
      doc.text(`${formatPercent(d.percentage, 0)}`, bx + (colW - 2) / 2, baseY + maxH - bh - 1.2, { align: 'center' });
      doc.setTextColor(107, 114, 128);
      doc.text(d.label, bx + (colW - 2) / 2, baseY + maxH + 3.5, { align: 'center' });
    });
    currentY = baseY + maxH + 9;
  }

  // Page break if needed before Section 3
  if (currentY > 205) {
    doc.addPage();
    currentY = 18;
  }

  // Section 3: Retail Aspect Sentiment Score
  doc.setTextColor(20, 21, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Retail Aspect Sentiment Score & thèmes détectés', 14, currentY);

  autoTable(doc, {
    startY: currentY + 3,
    theme: 'striped',
    headStyles: { fillColor: [20, 21, 23], textColor: [255, 255, 255], fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.2, textColor: [31, 41, 55] },
    head: [['Aspect', 'Avis uniques', 'Mentions', 'Pos.', 'Neu.', 'Nég.', 'Score aspect']],
    body:
      analysis.qualitative.themes.length > 0
        ? analysis.qualitative.themes.slice(0, 12).map((t) => [
            t.label,
            formatNumber(t.count),
            formatNumber(t.mentionsCount),
            formatNumber(t.positiveCount),
            formatNumber(t.neutralCount),
            formatNumber(t.negativeCount),
            t.aspectScore > 0 ? `+${t.aspectScore}` : String(t.aspectScore),
          ])
        : [['Aucun aspect récurrent détecté', '0', '0', '0', '0', '0', '—']],
  });

  currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
  if (analysis.qualitative.themes.length > 0) {
    if (currentY > 225) {
      doc.addPage();
      currentY = 18;
    }
    currentY = drawPdfAspectScoreChart(doc, 14, currentY, contentWidth, analysis.qualitative.themes);
  }

  // Section 4: Recommendations
  if (currentY > 220) {
    doc.addPage();
    currentY = 18;
  }
  doc.setTextColor(20, 21, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('4. Recommandations stratégiques et opportunités', 14, currentY);

  autoTable(doc, {
    startY: currentY + 3,
    theme: 'grid',
    headStyles: { fillColor: [20, 21, 23], textColor: [255, 255, 255], fontStyle: 'bold' },
    bodyStyles: { fontSize: 7.6, textColor: [31, 41, 55] },
    columnStyles: {
      0: { cellWidth: 23 },
      1: { cellWidth: 36 },
      2: { cellWidth: 36 },
      3: { cellWidth: 36 },
      4: { cellWidth: 51 },
    },
    head: [['Priorité', 'Sujet & volume', 'Preuve', 'Impact & hypothèse', 'Action & KPI de suivi']],
    body:
      analysis.recommendations.length > 0
        ? analysis.recommendations.map((r) => [
            r.isPositiveOpportunity ? `Opportunité\n(${r.priorityLabel})` : r.priorityLabel,
            `${r.title}\n${formatNumber(r.relatedMetrics.affectedCount)} avis (${formatPercent(r.relatedMetrics.affectedSharePct)})`,
            r.evidence,
            `${r.potentialImpact}\n${r.possibleCauseHypothesis}`,
            `${r.proposedImprovement}\nKPI : ${r.followUpKpi}`,
          ])
        : [['—', 'Aucune recommandation générée', 'Seuil de preuve insuffisant', '—', 'Importer un volume d’avis plus important.']],
  });

  // Footer pagination
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(156, 163, 175);
    doc.text(
      `ZARA Customer Intelligence (projet académique indépendant) — Page ${i} / ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  doc.save(`zara_ci_synthese_${safeFileSlug(analysis.fileName)}.pdf`);
}
