import React from 'react';
import { Upload, ArrowRight, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageId } from '../types/analytics';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionTarget?: PageId;
  secondaryLabel?: string;
  secondaryTarget?: PageId;
  compact?: boolean;
  icon?: React.FC<{ className?: string }>;
}

const WORKFLOW_STEPS = [
  { id: 1, label: 'Importer un fichier' },
  { id: 2, label: 'Valider les avis' },
  { id: 3, label: 'Lancer l’analyse' },
  { id: 4, label: 'Exporter les rapports' },
];

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel = 'Importer un fichier',
  actionTarget = 'import',
  secondaryLabel,
  secondaryTarget,
  compact = false,
  icon: CustomIcon,
}) => {
  const { setActivePage, workflowStatus } = useApp();
  const Icon = CustomIcon ?? Upload;

  const currentStep =
    workflowStatus === 'analyzed'
      ? 4
      : workflowStatus === 'validated'
        ? 3
        : workflowStatus === 'imported'
          ? 2
          : 1;

  if (compact) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-6 py-12 text-center">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[#F3F4F6] text-[#4B5563]">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="font-display text-[15px] font-semibold text-[#141517]">
          {title}
        </h3>
        <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-[#6B7280]">
          {description}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => setActivePage(actionTarget)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#141517] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#2A2D33] transition-colors whitespace-nowrap"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          {secondaryLabel && secondaryTarget && (
            <button
              onClick={() => setActivePage(secondaryTarget)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors whitespace-nowrap"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 sm:p-12 text-center">
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3F4F6] text-[#141517]">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="font-display text-[20px] font-semibold tracking-[-0.015em] text-[#141517]">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-lg text-[14px] leading-relaxed text-[#6B7280]">
        {description}
      </p>

      {/* Subtle Workflow Indicator */}
      <div className="mx-auto mt-7 flex max-w-2xl flex-wrap items-center justify-center gap-x-4 gap-y-2 border-y border-[#F3F4F6] py-4 text-[12.5px]">
        {WORKFLOW_STEPS.map((step, idx) => {
          const done = step.id < currentStep;
          const active = step.id === currentStep;
          return (
            <React.Fragment key={step.id}>
              <div
                className={`inline-flex items-center gap-2 whitespace-nowrap ${
                  active
                    ? 'font-semibold text-[#141517]'
                    : done
                      ? 'font-medium text-[#15803D]'
                      : 'text-[#9CA3AF]'
                }`}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                ) : (
                  <span className="font-mono text-[11px] tabular-nums">0{step.id}</span>
                )}
                <span>{step.label}</span>
              </div>
              {idx < WORKFLOW_STEPS.length - 1 && (
                <span className="text-[#D1D5DB] hidden sm:inline" aria-hidden="true">
                  →
                </span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => setActivePage(actionTarget)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#141517] px-5 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#2A2D33] transition-colors whitespace-nowrap"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
        {secondaryLabel && secondaryTarget && (
          <button
            onClick={() => setActivePage(secondaryTarget)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-5 py-2.5 text-[13.5px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors whitespace-nowrap"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
};
