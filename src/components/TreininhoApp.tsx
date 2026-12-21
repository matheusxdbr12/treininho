'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Lock,
  Save,
  Scale,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  addMealItem,
  blockFoodAndReplace,
  rebalanceMenuToTarget,
  removeMealItem,
  swapMealItem,
  updateMealItemGrams,
} from '@/domain/nutrition-engine';
import { DEFAULT_USER_PROFILE, generateCompletePlan } from '@/domain/plan-generator';
import type { GeneratedPlan, NutritionPlan, UserProfile, WorkoutDay } from '@/domain/types';
import {
  addProgressLog,
  addWorkoutSession,
  clearCustomNutrition,
  deleteProgressLog,
  deleteSavedProfile,
  deleteWorkoutSession,
  exportLocalDataJson,
  importLocalDataJson,
  loadCustomNutrition,
  loadLocalChecklists,
  loadLocalProfile,
  loadProgressLogs,
  loadSavedProfiles,
  loadWorkoutSessions,
  purgeAllLocalData,
  saveCustomNutrition,
  saveLocalChecklists,
  saveLocalProfile,
  saveProfileSnapshot,
  type LocalChecklistsState,
  type ProgressLogEntry,
  type SavedProfileEntry,
  type WorkoutSessionRecord,
} from '@/lib/storage';
import { NativeDialog } from './NativeDialog';
import { PlanDashboard } from './PlanDashboard';
import { ProfileWizard } from './ProfileWizard';

const INITIAL_CHECKLISTS: LocalChecklistsState = {
  exercises: {},
  shopping: {},
  waterDateKey: '',
  waterMl: 0,
  exerciseLoads: {},
  swappedExercises: {},
  dislikedFoodIds: [],
};

export function TreininhoApp() {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [plan, setPlan] = useState<GeneratedPlan>(() => generateCompletePlan(DEFAULT_USER_PROFILE));
  const [view, setView] = useState<'wizard' | 'dashboard'>('wizard');
  const [hasStoredProfile, setHasStoredProfile] = useState(false);
  const [savedProfiles, setSavedProfiles] = useState<SavedProfileEntry[]>([]);
  const [logs, setLogs] = useState<ProgressLogEntry[]>([]);
  const [sessions, setSessions] = useState<WorkoutSessionRecord[]>([]);
  const [checklists, setChecklists] = useState<LocalChecklistsState>(INITIAL_CHECKLISTS);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const storedRaw = window.localStorage.getItem('treininho:v1:profile');
    if (storedRaw) {
      const stored = loadLocalProfile();
      const basePlan = generateCompletePlan(stored);
      const customNut = loadCustomNutrition(stored);
      setProfile(stored);
      setPlan(customNut ? { ...basePlan, nutrition: customNut } : basePlan);
      setHasStoredProfile(true);
      setView('dashboard');
    }
    setSavedProfiles(loadSavedProfiles());
    setLogs(loadProgressLogs());
    setSessions(loadWorkoutSessions());
    setChecklists(loadLocalChecklists());

    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const mutateNutrition = (updater: (current: NutritionPlan) => NutritionPlan) => {
    setPlan((prev) => {
      const nextNutrition = updater(prev.nutrition);
      saveCustomNutrition(prev.profile, nextNutrition);
      return { ...prev, nutrition: nextNutrition };
    });
  };

  const handleWizardComplete = (nextProfile: UserProfile) => {
    clearCustomNutrition();
    setProfile(nextProfile);
    saveLocalProfile(nextProfile);
    setHasStoredProfile(true);
    setPlan(generateCompletePlan(nextProfile));
    setView('dashboard');
  };

  const handleSwapFood = (mealId: string, itemIndex: number, newFoodId: string) => {
    mutateNutrition((n) => swapMealItem(n, mealId, itemIndex, newFoodId));
  };

  const handleUpdateFoodGrams = (mealId: string, itemIndex: number, grams: number) => {
    mutateNutrition((n) => updateMealItemGrams(n, mealId, itemIndex, grams));
  };

  const handleAddFood = (mealId: string, foodId: string) => {
    mutateNutrition((n) => addMealItem(n, mealId, foodId));
  };

  const handleRemoveFood = (mealId: string, itemIndex: number) => {
    mutateNutrition((n) => removeMealItem(n, mealId, itemIndex));
  };

  const handleRebalanceMenu = (variant: 'A' | 'B') => {
    mutateNutrition((n) => rebalanceMenuToTarget(n, variant));
  };

  const handleResetMenu = () => {
    clearCustomNutrition();
    setPlan((prev) => ({
      ...prev,
      nutrition: generateCompletePlan(prev.profile).nutrition,
    }));
  };

  const handleBlockFood = (foodId: string) => {
    const nextDisliked = Array.from(new Set([...checklists.dislikedFoodIds, foodId]));
    handleUpdateChecklists((prev) => ({ ...prev, dislikedFoodIds: nextDisliked }));
    mutateNutrition((n) => blockFoodAndReplace(n, foodId, nextDisliked));
  };

  const handleUnblockFood = (foodId: string) => {
    handleUpdateChecklists((prev) => ({
      ...prev,
      dislikedFoodIds: prev.dislikedFoodIds.filter((id) => id !== foodId),
    }));
  };

  const handleUpdateChecklists = (updater: (prev: LocalChecklistsState) => LocalChecklistsState) => {
    setChecklists((prev) => {
      const next = updater(prev);
      saveLocalChecklists(next);
      return next;
    });
  };

  const handleAddLog = (entry: Omit<ProgressLogEntry, 'id'>) => {
    setLogs(addProgressLog(entry));
  };

  const handleDeleteLog = (id: string) => {
    setLogs(deleteProgressLog(id));
  };

  const handleLogWorkoutSession = (day: WorkoutDay) => {
    const doneInDay = day.exercises.filter((_, i) => checklists.exercises[`${day.dayLabel}_${i}`]).length;
    setSessions(
      addWorkoutSession({
        dayLabel: day.dayLabel,
        title: day.title,
        durationMin: day.durationMin,
        completedCount: Math.max(doneInDay, day.exercises.length),
        totalCount: day.exercises.length,
      })
    );
  };

  const handleDeleteWorkoutSession = (id: string) => {
    setSessions(deleteWorkoutSession(id));
  };

  const handleSyncLogToProfile = (entry: ProgressLogEntry) => {
    const merged: UserProfile = {
      ...profile,
      weightKg: entry.weightKg,
      tafCurrentScores: {
        ...profile.tafCurrentScores,
        ...entry.scores,
      },
    };
    clearCustomNutrition();
    setProfile(merged);
    saveLocalProfile(merged);
    setHasStoredProfile(true);
    setPlan(generateCompletePlan(merged));
  };

  const handleSaveSnapshot = () => {
    const label =
      snapshotLabel.trim() ||
      `${profile.name} (${profile.mode === 'taf' ? profile.tafExam.toUpperCase() : profile.healthGoal})`;
    setSavedProfiles(saveProfileSnapshot(label, profile));
    setSnapshotLabel('');
  };

  const handleLoadSnapshot = (entry: SavedProfileEntry) => {
    clearCustomNutrition();
    setProfile(entry.profile);
    saveLocalProfile(entry.profile);
    setHasStoredProfile(true);
    setPlan(generateCompletePlan(entry.profile));
    setView('dashboard');
    setPrivacyOpen(false);
  };

  const handleExportJson = () => {
    const json = exportLocalDataJson(profile, plan.nutrition);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `treininho-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupFeedback({ ok: true, text: 'Backup JSON completo exportado com sucesso.' });
  };

  const handleImportJsonFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const result = importLocalDataJson(text);
      if (!result.ok) {
        setBackupFeedback({ ok: false, text: result.error });
        return;
      }
      const rebuilt = generateCompletePlan(result.profile);
      setProfile(result.profile);
      setPlan(result.customNutrition ? { ...rebuilt, nutrition: result.customNutrition } : rebuilt);
      setSavedProfiles(result.savedProfiles);
      setLogs(result.progressLogs);
      setSessions(result.workoutSessions);
      setChecklists(result.checklists);
      setHasStoredProfile(true);
      setView('dashboard');
      setBackupFeedback({
        ok: true,
        text: `Backup restaurado: ${result.profile.name} (${result.progressLogs.length} simulados, ${result.savedProfiles.length} perfis).`,
      });
    } catch {
      setBackupFeedback({ ok: false, text: 'Falha ao ler o arquivo selecionado.' });
    }
  };

  const handlePurgeAll = () => {
    purgeAllLocalData();
    setProfile(DEFAULT_USER_PROFILE);
    setHasStoredProfile(false);
    setPlan(generateCompletePlan(DEFAULT_USER_PROFILE));
    setSavedProfiles([]);
    setLogs([]);
    setSessions([]);
    setChecklists(INITIAL_CHECKLISTS);
    setConfirmPurge(false);
    setPrivacyOpen(false);
    setView('wizard');
  };

  return (
    <div className="bg-kinetic-mesh min-h-screen text-zinc-100">
      {/* TOPBAR INDUSTRIAL TACTIX MATTE */}
      <header className="no-print sticky top-0 z-20 border-b border-[#222228] bg-[#09090b]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="flex items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5500]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#ff5500] font-display text-xl font-extrabold leading-none text-white">
              T
            </span>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-xl font-extrabold uppercase tracking-wider text-white">
                  TREININHO
                </span>
                <span className="font-mono text-[10px] font-semibold text-zinc-500">v3.1</span>
              </div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-500">
                TAF · PERFORMANCE · NUTRIÇÃO
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {view === 'wizard' ? (
              <button
                type="button"
                onClick={() => setView('dashboard')}
                className="btn-tactix-primary rounded-lg px-3.5 py-2 text-xs"
              >
                Abrir Painel
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272f] bg-[#141418] px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            >
              <Lock className="h-3.5 w-3.5 text-[#ff5500]" />
              <span className="hidden sm:inline">Perfis &amp; Backup</span>
            </button>
            <button
              type="button"
              onClick={() => setLegalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272f] bg-[#141418] px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white"
            >
              <Scale className="h-3.5 w-3.5 text-zinc-400" />
              <span className="hidden sm:inline">CREF / CRN</span>
            </button>
          </div>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {view === 'wizard' ? (
          <div className="no-print space-y-6">
            <div className="border-l-4 border-[#ff5500] pl-4">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ff5500]">
                Configuração Inicial · 4 Etapas
              </div>
              <h1 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-wide text-white sm:text-5xl">
                Calibre seu plano de treino e alimentação
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
                Índices de <strong>PF, PRF, PM e PC</strong> ou metas de <strong>Força, Emagrecimento e VO2 Máx</strong>,
                com filtro rígido de restrições alimentares e processamento 100% local.
              </p>
            </div>
            <ProfileWizard
              initialProfile={profile}
              onComplete={handleWizardComplete}
              onCancel={hasStoredProfile ? () => setView('dashboard') : undefined}
            />
          </div>
        ) : (
          <PlanDashboard
            plan={plan}
            checklists={checklists}
            logs={logs}
            sessions={sessions}
            onUpdateChecklists={handleUpdateChecklists}
            onAddLog={handleAddLog}
            onDeleteLog={handleDeleteLog}
            onLogWorkoutSession={handleLogWorkoutSession}
            onDeleteWorkoutSession={handleDeleteWorkoutSession}
            onSyncLogToProfile={handleSyncLogToProfile}
            onEditProfile={() => setView('wizard')}
            onSwapFood={handleSwapFood}
            onUpdateFoodGrams={handleUpdateFoodGrams}
            onAddFood={handleAddFood}
            onRemoveFood={handleRemoveFood}
            onRebalanceMenu={handleRebalanceMenu}
            onResetMenu={handleResetMenu}
            onBlockFood={handleBlockFood}
            onUnblockFood={handleUnblockFood}
          />
        )}
      </main>

      <footer className="no-print mt-10 hidden border-t border-[#222228] py-6 text-center font-mono text-[11px] text-zinc-500 lg:block">
        <div className="mx-auto max-w-4xl px-4">
          <strong className="text-zinc-300">TREININHO v3.1</strong> · Ferramenta educacional Local-First (LGPD). Não substitui Médico,
          Profissional de Educação Física (CREF) ou Nutricionista (CRN).
        </div>
      </footer>

      {/* MODAL NATIVO: PERFIS & LGPD */}
      <NativeDialog
        open={privacyOpen}
        onClose={() => {
          setPrivacyOpen(false);
          setConfirmPurge(false);
          setBackupFeedback(null);
        }}
        title="Perfis Salvos & Privacidade (LGPD)"
        subtitle="Perfis, cardápio moldado, diário de simulados e checklists ficam gravados apenas neste aparelho."
      >
        <div className="space-y-5 text-xs">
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 font-bold text-slate-950 hover:bg-emerald-300"
              >
                <Save className="h-3.5 w-3.5" /> Salvar
              </button>
            </div>
          </div>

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

          {backupFeedback ? (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                backupFeedback.ok
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              {backupFeedback.text}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 font-semibold text-slate-200 hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" /> Exportar JSON
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 font-semibold text-sky-200 hover:bg-sky-500/25"
              >
                <Upload className="h-3.5 w-3.5" /> Importar JSON
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJsonFile}
                aria-label="Selecionar arquivo de backup JSON"
                className="sr-only"
              />
            </div>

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
            organização de rotinas, simulação de índices públicos de TAF, cronometragem de treinos e referência
            nutricional baseada na Tabela TACO/IBGE.
          </p>
          <p>
            <strong>Não substitui acompanhamento profissional:</strong> antes de iniciar treinos de moderada/alta
            intensidade ou mudanças alimentares, consulte um <strong>Médico</strong>, um{' '}
            <strong>Profissional de Educação Física (CREF)</strong> e um <strong>Nutricionista (CRN)</strong> —
            obrigatório para gestantes, menores de 18 anos, condições crônicas ou alergias severas.
          </p>
          <p>
            <strong>Privacidade (LGPD):</strong> nenhum dado corporal, resposta do PAR-Q, log de simulado ou restrição
            alimentar sai do seu dispositivo. Você possui controle total de exportação e eliminação em &ldquo;Perfis
            &amp; LGPD&rdquo;.
          </p>
        </div>
      </NativeDialog>
    </div>
  );
}
