import React, { useState } from 'react';
import { Menu, Settings } from 'lucide-react';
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
  account: 'Compte',
};

const AVATAR_URL = '/src/assets/images/analyst_male_avatar_1797804652140.jpg';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const { activePage, setActivePage, rawDataset, profile } = useApp();
  const [imgError, setImgError] = useState(false);

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-[64px] items-center justify-between gap-4 border-b border-[#E5E7EB]/90 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      {/* Left: Mobile toggle + page title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          aria-label="Ouvrir le menu"
          className="lg:hidden rounded-lg p-2 text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111214] transition-colors shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-baseline gap-3">
          <h1 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#111214] truncate">
            {PAGE_TITLES[activePage]}
          </h1>
          <span className="hidden md:inline text-[12px] text-[#9CA3AF] truncate max-w-[260px]">
            {rawDataset ? rawDataset.fileName : 'ZARA Customer Intelligence'}
          </span>
        </div>
      </div>

      {/* Right: Settings shortcut + user profile */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => setActivePage('settings')}
          aria-label="Paramètres"
          title="Paramètres"
          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
            activePage === 'settings'
              ? 'border-[#111214] bg-[#111214] text-white'
              : 'border-transparent text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111214]'
          }`}
        >
          <Settings className="h-[18px] w-[18px]" />
        </button>

        <div className="h-5 w-px bg-[#E5E7EB]" aria-hidden="true" />

        <button
          onClick={() => setActivePage('account')}
          className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-[#F3F4F6] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          title="Voir le profil"
        >
          <div className="hidden sm:flex flex-col items-end leading-tight">
            <span className="text-[13px] font-medium text-[#111214] whitespace-nowrap">
              {profile.name}
            </span>
          </div>
          {!imgError ? (
            <img
              src={AVATAR_URL}
              alt={profile.name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-8 w-8 rounded-full object-cover object-top ring-1 ring-[#E5E7EB]"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111214] text-[11px] font-semibold text-white">
              {initials}
            </div>
          )}
        </button>
      </div>
    </header>
  );
};

