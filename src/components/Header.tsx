import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageId } from '../types/analytics';

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  import: 'Importation',
  analysis: 'Analyse',
  results: 'Résultats',
  qualitative: 'Analyse qualitative',
  recommendations: 'Recommandations',
  reports: 'Rapports / Historique',
  settings: 'Paramètres',
  help: 'Aide / Support',
  account: 'Compte / Déconnexion',
};

const WORKFLOW_LABELS = {
  empty: { label: 'En attente de données', className: 'text-[#6B7280]' },
  imported: { label: 'Importé — à valider', className: 'text-[#B45309]' },
  validated: { label: 'Validé — prêt à analyser', className: 'text-[#1D4ED8]' },
  analyzed: { label: 'Analyse terminée', className: 'text-[#15803D]' },
};

const AVATAR_URL = '/src/assets/images/analyst_male_avatar_1797804652140.jpg';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const { activePage, setActivePage, rawDataset, workflowStatus, profile } = useApp();
  const [imgError, setImgError] = useState(false);

  const statusMeta = WORKFLOW_LABELS[workflowStatus];
  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between gap-4 border-b border-[#E5E7EB]/90 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      {/* Left: Mobile toggle + current page title + active dataset metadata */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          aria-label="Ouvrir le menu"
          className="lg:hidden rounded-lg p-2 text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#141517] transition-colors shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#141517] truncate">
            {PAGE_TITLES[activePage]}
          </h1>
          <div className="hidden sm:flex items-center gap-2 text-[12px] text-[#6B7280] truncate">
            <span className="truncate max-w-[240px]">
              {rawDataset ? rawDataset.fileName : 'Aucun jeu de données actif'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium whitespace-nowrap ${statusMeta.className}`}>
              {statusMeta.label}
            </span>
          </div>
        </div>
      </div>

      {/* Right: User profile button */}
      <button
        onClick={() => setActivePage('account')}
        className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-[#F3F4F6] transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        title="Voir le profil"
      >
        <div className="hidden md:flex flex-col items-end leading-tight">
          <span className="text-[13px] font-medium text-[#141517] whitespace-nowrap">
            {profile.name}
          </span>
          <span className="text-[11.5px] text-[#6B7280] whitespace-nowrap">
            {profile.role}
          </span>
        </div>
        {!imgError ? (
          <img
            src={AVATAR_URL}
            alt={profile.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-9 w-9 rounded-full object-cover object-top ring-1 ring-[#E5E7EB] shadow-sm"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#141517] text-[11px] font-semibold text-white">
            {initials}
          </div>
        )}
      </button>
    </header>
  );
};
