import React from 'react';

interface KpiCardProps {
  title: string;
  value: string;
  description: string;
  icon: React.FC<{ className?: string }>;
  tone?: 'default' | 'positive' | 'negative' | 'neutral' | 'analytical';
  progressPct?: number | null;
}

const TONE_MAP = {
  default: { icon: 'text-[#4B5563] bg-[#F3F4F6]', bar: 'bg-[#141517]' },
  positive: { icon: 'text-[#15803D] bg-[#F0FDF4]', bar: 'bg-[#16A34A]' },
  negative: { icon: 'text-[#B91C1C] bg-[#FEF2F2]', bar: 'bg-[#DC2626]' },
  neutral: { icon: 'text-[#B45309] bg-[#FFFBEB]', bar: 'bg-[#D97706]' },
  analytical: { icon: 'text-[#1D4ED8] bg-[#EFF6FF]', bar: 'bg-[#2563EB]' },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  description,
  icon: Icon,
  tone = 'default',
  progressPct = null,
}) => {
  const colors = TONE_MAP[tone];

  return (
    <div className="flex flex-col justify-between rounded-xl border border-[#E5E7EB]/90 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-all duration-200 hover:-translate-y-[1px] hover:shadow-[0_10px_28px_rgba(16,24,40,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[12.5px] font-medium text-[#6B7280] leading-snug">
          {title}
        </span>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ${colors.icon}`}
        >
          <Icon className="h-[17px] w-[17px]" />
        </div>
      </div>

      <div className="mt-3.5">
        <div className="font-mono text-[27px] font-semibold tracking-[-0.025em] text-[#111214] tabular-nums leading-none">
          {value}
        </div>
        <p className="mt-2 text-[12px] text-[#6B7280] leading-relaxed">
          {description}
        </p>
      </div>

      {progressPct !== null && (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${colors.bar}`}
            style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
          />
        </div>
      )}
    </div>
  );
};
