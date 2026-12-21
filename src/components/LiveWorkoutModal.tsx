'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Flame,
  Play,
  SkipForward,
  Timer,
  Trophy,
} from 'lucide-react';
import type { WorkoutDay } from '@/domain/types';
import type { LocalChecklistsState } from '@/lib/storage';
import { EXERCISE_GUIDES, ExerciseModelSvg, inferExerciseAnimation } from './ExerciseModelSvg';
import { NativeDialog } from './NativeDialog';

interface LiveWorkoutModalProps {
  day: WorkoutDay | null;
  checklists: LocalChecklistsState;
  onClose: () => void;
  onMarkExerciseDone: (checkKey: string, done: boolean) => void;
  onUpdateLoad: (checkKey: string, loadText: string) => void;
  onSessionComplete?: (day: WorkoutDay) => void;
}

function parseSets(setsStr: string): number {
  const m = setsStr.match(/\d+/);
  return m ? Math.max(1, Math.min(10, Number(m[0]))) : 3;
}

function parseRestSec(restStr: string): number {
  const minM = restStr.match(/(\d+)\s*min/i);
  if (minM) return Number(minM[1]) * 60;
  const secM = restStr.match(/(\d+)\s*s/i);
  if (secM) return Number(secM[1]);
  return 90;
}

export function LiveWorkoutModal({
  day,
  checklists,
  onClose,
  onMarkExerciseDone,
  onUpdateLoad,
  onSessionComplete,
}: LiveWorkoutModalProps) {
  const [exIdx, setExIdx] = useState(0);
  const [completedSets, setCompletedSets] = useState(0);
  const [restRemaining, setRestRemaining] = useState(0);
  const [finishedSession, setFinishedSession] = useState(false);

  const restEndMsRef = useRef<number | null>(null);
  const lastSecRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playBeep = useCallback((freq: number, durationMs: number) => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Reseta estado interno sempre que abrir outro dia
  useEffect(() => {
    if (!day) return;
    setExIdx(0);
    setCompletedSets(0);
    setRestRemaining(0);
    restEndMsRef.current = null;
    setFinishedSession(false);
  }, [day]);

  // Cronômetro regressivo de descanso entre séries (timestamp real sem drift)
  useEffect(() => {
    if (restRemaining <= 0 || restEndMsRef.current === null) return;
    const id = window.setInterval(() => {
      if (restEndMsRef.current === null) return;
      const rem = Math.max(0, Math.ceil((restEndMsRef.current - Date.now()) / 1000));
      if (rem !== lastSecRef.current) {
        lastSecRef.current = rem;
        if (rem === 3 || rem === 2 || rem === 1) playBeep(540, 90);
        if (rem === 0) {
          playBeep(987, 380);
          restEndMsRef.current = null;
        }
        setRestRemaining(rem);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [restRemaining, playBeep]);

  if (!day) return null;

  const totalEx = day.exercises.length;
  const ex = day.exercises[exIdx] ?? day.exercises[0];
  const checkKey = `${day.dayLabel}_${exIdx}`;
  const isSwapped = !!checklists.swappedExercises[checkKey];
  const activeName = isSwapped ? ex.substitute : ex.name;
  const animKind = inferExerciseAnimation(activeName, ex.focusTag);
  const totalSets = parseSets(ex.sets);
  const restSec = parseRestSec(ex.rest);
  const loadValue = checklists.exerciseLoads[checkKey] ?? '';

  const startRest = (seconds: number) => {
    restEndMsRef.current = Date.now() + seconds * 1000;
    lastSecRef.current = seconds;
    setRestRemaining(seconds);
  };

  const skipRest = () => {
    restEndMsRef.current = null;
    setRestRemaining(0);
  };

  const goToExercise = (nextIdx: number) => {
    skipRest();
    setExIdx(Math.max(0, Math.min(totalEx - 1, nextIdx)));
    setCompletedSets(0);
    setFinishedSession(false);
  };

  const handleFinishSet = () => {
    const nextDone = completedSets + 1;
    playBeep(780, 120);

    if (nextDone >= totalSets) {
      onMarkExerciseDone(checkKey, true);
      if (exIdx + 1 < totalEx) {
        setCompletedSets(totalSets);
        startRest(Math.min(restSec, 90));
      } else {
        setCompletedSets(totalSets);
        skipRest();
        setFinishedSession(true);
        onSessionComplete?.(day);
        playBeep(1046, 420);
      }
    } else {
      setCompletedSets(nextDone);
      startRest(restSec);
    }
  };

  return (
    <NativeDialog
      open={day !== null}
      onClose={onClose}
      title={`Treino Ao Vivo · ${day.dayLabel}`}
      subtitle={`${day.title} (${exIdx + 1}/${totalEx} exercícios)`}
    >
      {finishedSession ? (
        <div className="space-y-4 py-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
            <Trophy className="h-7 w-7" />
          </div>
          <h4 className="text-lg font-extrabold text-white">Sessão Concluída com Sucesso!</h4>
          <p className="text-xs text-slate-300">
            Todos os exercícios do <strong>{day.dayLabel}</strong> foram marcados no seu checklist semanal. Hidrate-se
            e registre sua evolução no Diário.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-emerald-400 px-6 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-300"
          >
            Voltar ao Painel
          </button>
        </div>
      ) : (
        <div className="space-y-4 text-xs">
          {/* Progresso da sessão */}
          <div className="flex items-center gap-1.5">
            {day.exercises.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goToExercise(i)}
                aria-label={`Ir para exercício ${i + 1}`}
                className={`h-2 flex-1 rounded-full transition ${
                  i === exIdx
                    ? 'bg-emerald-400'
                    : checklists.exercises[`${day.dayLabel}_${i}`]
                      ? 'bg-emerald-600/70'
                      : 'bg-slate-800'
                }`}
              />
            ))}
          </div>

          {/* Exercício atual + Animação IK */}
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/90 p-4 text-center">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-extrabold text-white">
                {ex.code}
              </span>
              {isSwapped ? (
                <span className="rounded border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-200">
                  SUBSTITUTO ATIVO
                </span>
              ) : null}
              <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                {ex.sets} × {ex.reps} · {ex.rpe}
              </span>
            </div>

            <h4 className="text-base font-extrabold text-white">{activeName}</h4>
            <ExerciseModelSvg kind={animKind} width={310} height={204} showCaption />
            <p className="max-w-md text-[11px] leading-relaxed text-slate-300">
              <strong className="text-emerald-300">Foco:</strong> {ex.cue} ·{' '}
              <span className="text-slate-400">{EXERCISE_GUIDES[animKind].execution}</span>
            </p>
          </div>

          {/* Painel de Séries OU Descanso Regressivo */}
          {restRemaining > 0 ? (
            <div className="rounded-2xl border border-sky-400/40 bg-sky-500/10 p-4 text-center">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-sky-300">
                <Timer className="h-3.5 w-3.5" /> Descanso Automático
              </div>
              <div className="mt-1 font-mono text-4xl font-extrabold tabular-nums text-white">
                {String(Math.floor(restRemaining / 60)).padStart(2, '0')}:
                {String(restRemaining % 60).padStart(2, '0')}
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={skipRest}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-300"
                >
                  <SkipForward className="h-3.5 w-3.5" /> Pular Descanso
                </button>
                {completedSets >= totalSets && exIdx + 1 < totalEx ? (
                  <button
                    type="button"
                    onClick={() => goToExercise(exIdx + 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-300"
                  >
                    <FastForward className="h-3.5 w-3.5" /> Ir para Próximo Exercício
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-300">
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  Série {Math.min(totalSets, completedSets + 1)} de {totalSets}
                </span>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: totalSets }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-3 w-3 rounded-full border ${
                        i < completedSets
                          ? 'border-emerald-400 bg-emerald-400'
                          : i === completedSets
                            ? 'border-amber-400 bg-amber-400/30'
                            : 'border-slate-700 bg-slate-900'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={loadValue}
                  onChange={(e) => onUpdateLoad(checkKey, e.target.value)}
                  placeholder="Anotar carga / reps (ex.: 40kg · 10 reps)"
                  className="min-w-[190px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                {completedSets >= totalSets && exIdx + 1 < totalEx ? (
                  <button
                    type="button"
                    onClick={() => goToExercise(exIdx + 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-300"
                  >
                    <FastForward className="h-4 w-4" /> Próximo Exercício
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishSet}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-300 active:scale-[0.98]"
                  >
                    {completedSets + 1 >= totalSets ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Concluir Exercício
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" /> Série Feita → Descansar ({ex.rest})
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Navegação inferior */}
          <div className="flex items-center justify-between border-t border-slate-800 pt-3">
            <button
              type="button"
              disabled={exIdx === 0}
              onClick={() => goToExercise(exIdx - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Anterior
            </button>
            <span className="font-mono text-[10px] text-slate-500">
              {exIdx + 1} / {totalEx}
            </span>
            <button
              type="button"
              disabled={exIdx + 1 >= totalEx}
              onClick={() => goToExercise(exIdx + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white disabled:opacity-40"
            >
              Próximo <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </NativeDialog>
  );
}
