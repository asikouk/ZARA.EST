import type { PriorityLevel, SentimentLabel } from '../types/analytics';

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('fr-FR').format(n);
}

export function formatDecimal(n: number | null, digits = 2): string {
  if (n === null || !Number.isFinite(n)) return '—';
  return n.toFixed(digits).replace('.', ',');
}

export function formatPercent(n: number | null, digits = 1): string {
  if (n === null || !Number.isFinite(n)) return '—';
  return `${n.toFixed(digits).replace('.', ',')} %`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function getSentimentLabelFr(sentiment: SentimentLabel): string {
  if (sentiment === 'positive') return 'Positif';
  if (sentiment === 'negative') return 'Négatif';
  return 'Neutre';
}

export function getSentimentColor(sentiment: SentimentLabel): string {
  if (sentiment === 'positive') return '#16A34A';
  if (sentiment === 'negative') return '#DC2626';
  return '#D97706';
}

export function getSentimentTextClass(sentiment: SentimentLabel): string {
  if (sentiment === 'positive') return 'text-[#15803D]';
  if (sentiment === 'negative') return 'text-[#B91C1C]';
  return 'text-[#B45309]';
}

export function getPriorityColor(priority: PriorityLevel): string {
  if (priority === 'high') return '#DC2626';
  if (priority === 'medium') return '#D97706';
  return '#2563EB';
}

export function getPriorityTextClass(priority: PriorityLevel): string {
  if (priority === 'high') return 'text-[#B91C1C]';
  if (priority === 'medium') return 'text-[#B45309]';
  return 'text-[#1D4ED8]';
}
