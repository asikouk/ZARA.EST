import React from 'react';
import {
  LayoutDashboard,
  Upload,
  PlayCircle,
  BarChart3,
  MessageSquareText,
  Lightbulb,
  FileText,
  Settings,
  HelpCircle,
  LogOut,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageId } from '../types/analytics';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const MAIN_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'import', label: 'Importation', icon: Upload },
  { id: 'analysis', label: 'Analyse', icon: PlayCircle },
  { id: 'results', label: 'Résultats', icon: BarChart3 },
  { id: 'qualitative', label: 'Analyse qualitative', icon: MessageSquareText },
  { id: 'recommendations', label: 'Recommandations', icon: Lightbulb },
  { id: 'reports', label: 'Rapports / Historique', icon: FileText },
];

const SECONDARY_NAV: NavItem[] = [
  { id: 'settings', label: 'Paramètres', icon: Settings },
  { id: 'help', label: 'Aide / Support', icon: HelpCircle },
  { id: 'account', label: 'Compte / Déconnexion', icon: LogOut },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activePage, setActivePage, workflowStatus } = useApp();

  const handleSelect = (id: PageId) => {
    setActivePage(id);
    onCloseMobile();
  };

  const renderContent = () => (
    <div className="flex h-full flex-col bg-[#111214] text-[#E5E7EB] border-r border-white/[0.06]">
      {/* Brand Lockup */}
      <div className="flex h-[68px] items-center justify-between border-b border-white/[0.07] px-5">
        <button
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-3 text-left focus:outline-none group"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#111214] font-display text-[13px] font-bold tracking-tight shadow-[0_2px_10px_rgba(255,255,255,0.12)] transition-transform duration-150 group-hover:scale-[1.03]">
            Z
          </div>
          <div className="flex flex-col">
            <span className="font-display text-[15.5px] font-semibold tracking-[0.14em] text-white leading-none whitespace-nowrap">
              ZARA
            </span>
            <span className="mt-1 text-[10.5px] font-medium tracking-[0.03em] text-[#9CA3AF] whitespace-nowrap">
              Customer Intelligence
            </span>
          </div>
        </button>
        <button
          onClick={onCloseMobile}
          aria-label="Fermer le menu"
          className="lg:hidden rounded-lg p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 py-5">
        <div className="px-3 pb-2.5 text-[11px] font-medium tracking-[0.01em] text-[#717680]">
          Navigation principale
        </div>
        <ul className="space-y-1">
          {MAIN_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const showStepHint =
              (item.id === 'analysis' && workflowStatus === 'validated') ||
              (item.id === 'import' && workflowStatus === 'empty');

            return (
              <li key={item.id}>
                <button
                  onClick={() => handleSelect(item.id)}
                  className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                    isActive
                      ? 'bg-[#22242A] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'text-[#A1A7B3] hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-[17px] w-[17px] shrink-0 transition-colors duration-150 ${
                      isActive
                        ? 'text-white'
                        : 'text-[#717680] group-hover:text-[#D1D5DB]'
                    }`}
                  />
                  <span className="truncate flex-1 text-left">{item.label}</span>
                  {showStepHint && !isActive && (
                    <span className="text-[11px] font-normal text-[#60A5FA] shrink-0">
                      À faire
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="my-6 border-t border-white/[0.07]" />

        <div className="px-3 pb-2.5 text-[11px] font-medium tracking-[0.01em] text-[#717680]">
          Espace de travail
        </div>
        <ul className="space-y-1">
          {SECONDARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <li key={item.id}>
                <button
                  onClick={() => handleSelect(item.id)}
                  className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                    isActive
                      ? 'bg-[#22242A] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'text-[#A1A7B3] hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-[17px] w-[17px] shrink-0 transition-colors duration-150 ${
                      isActive
                        ? 'text-white'
                        : 'text-[#717680] group-hover:text-[#D1D5DB]'
                    }`}
                  />
                  <span className="truncate text-left">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Honest Academic Disclaimer Footer */}
      <div className="border-t border-white/[0.07] px-5 py-4 text-[11px] leading-relaxed text-[#717680]">
        Projet académique indépendant. Non affilié à ZARA ni au groupe Inditex.
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {renderContent()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            {renderContent()}
          </aside>
        </div>
      )}
    </>
  );
};
