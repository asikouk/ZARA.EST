import React, { useState } from 'react';
import { LogOut, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ConfirmModal } from '../components/ConfirmModal';
import { formatNumber } from '../lib/formatters';

const AVATAR_URL = '/src/assets/images/analyst_male_avatar_1797804652140.jpg';

export const AccountPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    history,
    rawDataset,
    resetActiveDataset,
    clearHistory,
    pushToast,
  } = useApp();

  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState(profile.role);
  const [organization, setOrganization] = useState(profile.organization);
  const [email, setEmail] = useState(profile.email);
  const [imgError, setImgError] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || 'Analyste',
      role: role.trim(),
      organization: organization.trim(),
      email: email.trim(),
    });
  };

  const handleLogoutSession = () => {
    setConfirmLogoutOpen(false);
    resetActiveDataset();
    clearHistory();
    pushToast('info', 'Session locale réinitialisée et déconnectée.');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-[20px] font-semibold tracking-[-0.015em] text-[#141517]">
          Compte et profil utilisateur
        </h2>
        <p className="mt-1 text-[13.5px] text-[#6B7280]">
          Personnalisez les informations affichées dans votre espace de travail et vos rapports.
        </p>
      </div>

      {/* Profile Header */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#F3F4F6]">
          {!imgError ? (
            <img
              src={AVATAR_URL}
              alt={profile.name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-16 w-16 rounded-full object-cover border border-[#E5E7EB] shrink-0"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#141517] text-[18px] font-semibold text-white shrink-0">
              {initials}
            </div>
          )}
          <div>
            <h3 className="font-display text-[17px] font-semibold text-[#141517]">
              {profile.name}
            </h3>
            <p className="text-[13px] text-[#6B7280]">
              {profile.role} · {profile.organization}
            </p>
            <p className="mt-1 text-[12px] text-[#9CA3AF]">
              {formatNumber(history.length)} analyse(s) enregistrée(s) ·{' '}
              {rawDataset ? `Fichier actif : ${rawDataset.fileName}` : 'Aucun fichier actif'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-[12.5px] font-medium text-[#374151]">Nom complet</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] text-[#141517] focus:border-[#2563EB] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="text-[12.5px] font-medium text-[#374151]">Rôle / Titre</span>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] text-[#141517] focus:border-[#2563EB] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="text-[12.5px] font-medium text-[#374151]">Organisation / Formation</span>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] text-[#141517] focus:border-[#2563EB] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="text-[12.5px] font-medium text-[#374151]">Adresse e-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-[13px] text-[#141517] focus:border-[#2563EB] focus:outline-none"
            />
          </label>

          <div className="sm:col-span-2 pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#141517] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#2A2D33] transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>Enregistrer le profil</span>
            </button>
          </div>
        </form>
      </section>

      {/* Logout / Clear session */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-[15px] font-semibold text-[#141517]">
            Déconnexion de la session
          </h3>
          <p className="mt-1 text-[13px] text-[#6B7280]">
            Ferme la session locale en réinitialisant le fichier actif et l’historique stocké dans
            ce navigateur.
          </p>
        </div>
        <button
          onClick={() => setConfirmLogoutOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="h-4 w-4" />
          <span>Se déconnecter</span>
        </button>
      </section>

      <ConfirmModal
        open={confirmLogoutOpen}
        title="Se déconnecter et réinitialiser la session ?"
        description="Le jeu de données actif et l’historique local seront effacés afin de repartir d’un espace de travail vierge."
        confirmLabel="Se déconnecter"
        destructive
        onConfirm={handleLogoutSession}
        onCancel={() => setConfirmLogoutOpen(false)}
      />
    </div>
  );
};
