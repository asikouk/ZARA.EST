import React from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageId } from '../types/analytics';

const STEPS: Array<{ key: string; label: string; page: PageId }> = [
  { key: 'import', label: 'Importation', page: 'import' },
  { key: 'analyze', label: 'Analyse', page: 'analysis' },
  { key: 'results', label: 'Résultats', page: 'results' },
  { key: 'qualitative', label: 'Analyse qualitative', page: 'qualitative' },
  { key: 'recommendations', label: 'Recommandations', page: 'recommendations' },
];

export const WorkflowStepper: React.FC = () => {
  const { workflowStatus, setActivePage } = useApp();

  const completedIndex =
    workflowStatus === 'analyzed'
      ? 4
      : workflowStatus === 'validated'
        ? 0
        : -1;

  return (
    <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1">
      {STEPS.map((step, idx) => {
        const isDone = idx <= completedIndex;
        const isNext = idx === completedIndex + 1;
        return (
          <React.Fragment key={step.key}>
            <button
              onClick={() => setActivePage(step.page)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                isDone
                  ? 'text-[#15803D] hover:bg-[#F0FDF4]'
                  : isNext
                    ? 'bg-white border border-[#E5E7EB] text-[#141517] hover:bg-[#F9FAFB]'
                    : 'text-[#9CA3AF] hover:text-[#4B5563]'
              }`}
            >
              {isDone ? (
                <Check className="h-3.5 w-3.5 text-[#16A34A]" />
              ) : (
                <span className="font-mono text-[11px] tabular-nums">{idx + 1}.</span>
              )}
              <span>{step.label}</span>
            </button>
            {idx < STEPS.length - 1 && (
              <span className="text-[#D1D5DB] text-xs shrink-0" aria-hidden="true">
                /
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
