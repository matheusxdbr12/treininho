'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  Download,
  Lock,
  Save,
  Scale,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { swapMealItem } from '@/domain/nutrition-engine';
import { DEFAULT_USER_PROFILE, generateCompletePlan } from '@/domain/plan-generator';
import type { GeneratedPlan, UserProfile } from '@/domain/types';
import {
  deleteSavedProfile,
  exportLocalDataJson,
  loadLocalProfile,
  loadSavedProfiles,
  purgeAllLocalData,
  saveLocalProfile,
  saveProfileSnapshot,
  type SavedProfileEntry,
} from '@/lib/storage';
import { NativeDialog } from './NativeDialog';
import { PlanDashboard } from './PlanDashboard';
import { ProfileWizard } from './ProfileWizard';

export function TreininhoApp() {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [plan, setPlan] = useState<GeneratedPlan>(() => generateCompletePlan(DEFAULT_USER_PROFILE));
  const [view, setView] = useState<'wizard' | 'dashboard'>('wizard');
  const [savedProfiles, setSavedProfiles] = useState<SavedProfileEntry[]>([]);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [snapshotLabel, setSnapshotLabel] = useState('');

  useEffect(() => {
    const stored = loadLocalProfile();
    setProfile(stored);
    setPlan(generateCompletePlan(stored));
    setSavedProfiles(loadSavedProfiles());

    // Se o usuário já salvou um perfil antes, abre direto no Dashboard
    if (typeof window !== 'undefined' && window.localStorage.getItem('treininho:v1:profile')) {
      setView('dashboard');
    }

    // Service Worker PWA seguro apenas em produção
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const handleWizardComplete = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    saveLocalProfile(nextProfile);
    setPlan(generateCompletePlan(nextProfile));
    setView('dashboard');
  };

  const handleSwapFood = (mealId: string, itemIndex: number, newFoodId: string) => {
    setPlan((prev) => ({
      ...prev,
      nutrition: swapMealItem(prev.nutrition, mealId, itemIndex, newFoodId),
    }));
  };

  const handleSaveSnapshot = () => {
    const label =
      snapshotLabel.trim() ||
      `${profile.name} (${profile.mode === 'taf' ? profile.tafExam.toUpperCase() : profile.healthGoal})`;
    const next = saveProfileSnapshot(label, profile);
    setSavedProfiles(next);
    setSnapshotLabel('');
  };

  const handleLoadSnapshot = (entry: SavedProfileEntry) => {
    setProfile(entry.profile);
    saveLocalProfile(entry.profile);
    setPlan(generateCompletePlan(entry.profile));
    setView('dashboard');
    setPrivacyOpen(false);
  };

  const handleExportJson = () => {
    const json = exportLocalDataJson(profile);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `treininho-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePurgeAll = () => {
    purgeAllLocalData();
    setProfile(DEFAULT_USER_PROFILE);
    setPlan(generateCompletePlan(DEFAULT_USER_PROFILE));
    setSavedProfiles([]);
    setConfirmPurge(false);
    setPrivacyOpen(false);
    setView('wizard');
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      {/* TOPBAR CLEAN */}
      <header className="no-print sticky top-0 z-20 border-b border-slate-800/80 bg-[#090d16]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-lg"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 text-slate-950 shadow-md shadow-emerald-500/20">
              <Activity className="h-5 w-5" />
            </span>
            <div>
              <div className="text-base font-extrabold tracking-tight text-white">Treininho</div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                TAF · Saúde · Nutrição Local-First
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {view === 'wizard' ? (
              <button
                type="button"
                onClick={() => setView('dashboard')}
                className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/20"
              >
                Ver Exemplo Pronto
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              <Lock className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Perfis &amp; LGPD</span>
            </button>
            <button
              type="button"
              onClick={() => setLegalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              <Scale className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">CREF / CRN</span>
            </button>
          </div>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {view === 'wizard' ? (
          <div className="no-print space-y-6">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> 100% OFFLINE · ZERO ALÉRGENOS · EXCEL + PDF A4
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
                Monte seu plano de treino e alimentação em 4 passos
              </h1>
              <p className="mt-2 text-sm text-slate-400 text-pretty">
                Calibrado para editais de <strong>PF, PRF, PM, PC</strong> ou metas de{' '}
                <strong>Força, Emagrecimento e VO2 Máx</strong>, respeitando cada restrição alimentar.
              </p>
            </div>
            <ProfileWizard
              initialProfile={profile}
              onComplete={handleWizardComplete}
              onCancel={
                typeof window !== 'undefined' && window.localStorage.getItem('treininho:v1:profile')
                  ? () => setView('dashboard')
                  : undefined
              }
            />
          </div>
        ) : (
          <PlanDashboard
            plan={plan}
            onEditProfile={() => setView('wizard')}
            onSwapFood={handleSwapFood}
          />
        )}
      </main>

      {/* RODAPÉ DISCRETO */}
      <footer className="no-print mt-12 border-t border-slate-800/70 py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-4xl px-4">
          <strong>Treininho</strong> · Ferramenta educacional Local-First (LGPD). Não substitui Médico, Profissional de
          Educação Física (CREF) ou Nutricionista (CRN).
        </div>
      </footer>

      {/* MODAL NATIVO: PERFIS & LGPD */}
      <NativeDialog
        open={privacyOpen}
        onClose={() => {
          setPrivacyOpen(false);
          setConfirmPurge(false);
        }}
        title="Perfis Salvos & Privacidade (LGPD)"
        subtitle="Seus dados ficam gravados apenas neste navegador — zero envio para nuvem."
      >
        <div className="space-y-5 text-xs">
          {/* Salvar perfil atual */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <p className="font-bold text-white">Salvar plano atual como perfil rápido</p>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                placeholder="Ex.: Projeto PRF 2026 ou Cutting Verão"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveSnapshot}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 font-bold text-slate-950 hover:bg-emerald-400"
              >
                <Save className="h-3.5 w-3.5" /> Salvar
              </button>
            </div>
          </div>

          {/* Lista de perfis salvos */}
          {savedProfiles.length > 0 ? (
            <div className="space-y-2">
              <p className="font-bold text-slate-300">Perfis salvos localmente:</p>
              {savedProfiles.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5"
                >
                  <div>
                    <div className="font-semibold text-white">{entry.label}</div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(entry.updatedAtIso).toLocaleDateString('pt-BR')} ·{' '}
                      {entry.profile.mode === 'taf'
                        ? `TAF ${entry.profile.tafExam.toUpperCase()}`
                        : entry.profile.healthGoal}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleLoadSnapshot(entry)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-500/20"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> Abrir
                    </button>
                    <button
                      type="button"
                      aria-label={`Excluir perfil ${entry.label}`}
                      onClick={() => setSavedProfiles(deleteSavedProfile(entry.id))}
                      className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {/* Portabilidade & Esquecimento (Art. 18 LGPD) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 font-semibold text-slate-200 hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" /> Exportar Backup JSON
            </button>

            {!confirmPurge ? (
              <button
                type="button"
                onClick={() => setConfirmPurge(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Apagar Todos os Dados
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePurgeAll}
                  className="rounded-xl bg-rose-600 px-3.5 py-2 font-bold text-white hover:bg-rose-500"
                >
                  Confirmar Purga
                </button>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirmPurge(false)}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 font-semibold text-slate-200 hover:bg-slate-700"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </NativeDialog>

      {/* MODAL NATIVO: CONFORMIDADE CREF / CRN / LGPD */}
      <NativeDialog
        open={legalOpen}
        onClose={() => setLegalOpen(false)}
        title="Conformidade Profissional & Segurança"
        subtitle="Leis nº 9.696/1998 (CREF), nº 8.234/1991 (CRN) e nº 13.709/2018 (LGPD)"
      >
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>
            O <strong>Treininho</strong> é uma ferramenta <strong>educacional e informativa</strong> voltada à
            organização de rotinas, simulação de índices públicos de TAF e referência nutricional baseada na Tabela
            TACO/IBGE.
          </p>
          <p>
            <strong>Não substitui acompanhamento profissional:</strong> antes de iniciar treinos de moderada/alta
            intensidade ou mudanças alimentares, consulte um <strong>Médico</strong>, um{' '}
            <strong>Profissional de Educação Física (CREF)</strong> e um <strong>Nutricionista (CRN)</strong> —
            obrigatório para gestantes, menores de 18 anos, condições crônicas ou alergias severas.
          </p>
          <p>
            <strong>Privacidade (LGPD):</strong> nenhum dado corporal, resposta do PAR-Q ou restrição alimentar sai do
            seu dispositivo. Você possui controle total de exportação e eliminação em &ldquo;Perfis &amp; LGPD&rdquo;.
          </p>
        </div>
      </NativeDialog>
    </div>
  );
}
