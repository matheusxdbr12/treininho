'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Flag,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { CooperPaceGuide } from '@/domain/types';

type TimerMode = 'cooper' | 'isometria' | 'hiit' | 'descanso';

interface TacticalTimerProps {
  cooperPace: CooperPaceGuide | null;
  isoTargetSec?: number;
  quickRestRequest?: { seconds: number; exerciseName: string; triggerId: number } | null;
}

function playBeep(freq: number, durationMs: number, enabled: boolean, type: OscillatorType = 'sine') {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Áudio bloqueado sem interação
  }
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TacticalTimer({
  cooperPace,
  isoTargetSec = 20,
  quickRestRequest,
}: TacticalTimerProps) {
  const [mode, setMode] = useState<TimerMode>('cooper');
  const [running, setRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Cooper
  const [laps, setLaps] = useState(0);
  const targetLapSec = cooperPace?.lap400mSec ?? 120;

  // Isometria
  const [isoGoal, setIsoGoal] = useState(isoTargetSec);
  const isoCrossedRef = useRef(false);

  // HIIT
  const [hiitWorkSec, setHiitWorkSec] = useState(240); // 4 min Norueguês padrão
  const [hiitRestSec, setHiitRestSec] = useState(180); // 3 min recuperação
  const [hiitRounds, setHiitRounds] = useState(4);

  // Descanso rápido
  const [restDuration, setRestDuration] = useState(90);
  const [restLabel, setRestLabel] = useState('Descanso entre séries');

  // Atalho disparado de um card de exercício
  useEffect(() => {
    if (!quickRestRequest) return;
    setMode('descanso');
    setRestDuration(quickRestRequest.seconds);
    setRestLabel(quickRestRequest.exerciseName);
    setElapsedSec(0);
    setRunning(true);
    playBeep(740, 140, soundOn);
  }, [quickRestRequest, soundOn]);

  const resetTimer = useCallback(() => {
    setRunning(false);
    setElapsedSec(0);
    setLaps(0);
    isoCrossedRef.current = false;
  }, []);

  const switchMode = (next: TimerMode) => {
    setMode(next);
    setRunning(false);
    setElapsedSec(0);
    setLaps(0);
    isoCrossedRef.current = false;
  };

  // Cálculo do estado HIIT atual
  const hiitCycleSec = hiitWorkSec + hiitRestSec;
  const hiitTotalSec = hiitCycleSec * hiitRounds;
  const hiitCurrentRound = Math.min(hiitRounds, Math.floor(elapsedSec / hiitCycleSec) + 1);
  const hiitInCycle = elapsedSec % hiitCycleSec;
  const hiitPhase: 'work' | 'rest' = hiitInCycle < hiitWorkSec ? 'work' : 'rest';
  const hiitPhaseRemaining =
    hiitPhase === 'work' ? hiitWorkSec - hiitInCycle : hiitCycleSec - hiitInCycle;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;

        if (mode === 'cooper') {
          if (next === 360) playBeep(880, 260, soundOn); // Metade da prova (6 min)
          if (next > 0 && next < 720 && next % targetLapSec === 0) {
            playBeep(660, 180, soundOn, 'triangle'); // Pace de volta 400m
          }
          if (next >= 720) {
            playBeep(1046, 500, soundOn);
            setRunning(false);
            return 720;
          }
        } else if (mode === 'isometria') {
          if (next >= isoGoal && !isoCrossedRef.current) {
            isoCrossedRef.current = true;
            playBeep(987, 320, soundOn);
          }
        } else if (mode === 'descanso') {
          const rem = restDuration - next;
          if (rem === 3 || rem === 2 || rem === 1) playBeep(520, 90, soundOn);
          if (next >= restDuration) {
            playBeep(987, 420, soundOn);
            setRunning(false);
            return restDuration;
          }
        } else if (mode === 'hiit') {
          const inC = next % hiitCycleSec;
          if (inC === hiitWorkSec || inC === 0) {
            playBeep(inC === 0 ? 920 : 520, 280, soundOn);
          }
          if (next >= hiitTotalSec) {
            playBeep(1046, 500, soundOn);
            setRunning(false);
            return hiitTotalSec;
          }
        }

        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, soundOn, targetLapSec, isoGoal, restDuration, hiitCycleSec, hiitWorkSec, hiitTotalSec]);

  // Display principal & progresso
  let displayClock = formatClock(elapsedSec);
  let progressPct = 0;
  let statusText = 'Pronto para iniciar';
  let accentText = 'text-emerald-300';

  if (mode === 'cooper') {
    const remaining = Math.max(0, 720 - elapsedSec);
    displayClock = formatClock(remaining);
    progressPct = Math.round((elapsedSec / 720) * 100);
    const projectedM = elapsedSec > 15 && laps > 0 ? Math.round(((laps * 400) / elapsedSec) * 720) : null;
    statusText = projectedM
      ? `Voltas: ${laps} (${laps * 400}m) · Projeção 12 min: ~${projectedM}m`
      : `Alerta sonoro de ritmo a cada ${targetLapSec}s (volta de 400m)`;
    accentText = remaining <= 60 ? 'text-amber-300' : 'text-emerald-300';
  } else if (mode === 'isometria') {
    displayClock = formatClock(elapsedSec);
    progressPct = Math.min(100, Math.round((elapsedSec / Math.max(1, isoGoal)) * 100));
    const passed = elapsedSec >= isoGoal;
    statusText = passed
      ? `ÍNDICE SUPERADO! (+${elapsedSec - isoGoal}s acima da meta de ${isoGoal}s)`
      : `Meta de sustentação: ${isoGoal}s (faltam ${isoGoal - elapsedSec}s)`;
    accentText = passed ? 'text-emerald-300' : 'text-sky-300';
  } else if (mode === 'hiit') {
    displayClock = formatClock(hiitPhaseRemaining);
    progressPct = Math.round((elapsedSec / Math.max(1, hiitTotalSec)) * 100);
    statusText = `Round ${hiitCurrentRound}/${hiitRounds} · ${
      hiitPhase === 'work' ? 'ESFORÇO FORTE (Z4–Z5)' : 'RECUPERAÇÃO ATIVA (Z1)'
    }`;
    accentText = hiitPhase === 'work' ? 'text-rose-400' : 'text-emerald-300';
  } else {
    const remaining = Math.max(0, restDuration - elapsedSec);
    displayClock = formatClock(remaining);
    progressPct = Math.round((elapsedSec / Math.max(1, restDuration)) * 100);
    statusText = remaining === 0 ? 'Descanso encerrado — hora da próxima série!' : restLabel;
    accentText = remaining <= 5 ? 'text-amber-300' : 'text-sky-300';
  }

  return (
    <section className="surface-elevated rounded-3xl border border-slate-800/90 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-400">
            <Timer className="h-3.5 w-3.5" /> Estúdio de Cronometragem Tática
          </span>
          <h2 className="mt-1 text-xl font-extrabold text-white">Cronômetro TAF, HIIT &amp; Descanso</h2>
        </div>
        <button
          type="button"
          onClick={() => setSoundOn((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
            soundOn
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              : 'border-slate-700 bg-slate-900 text-slate-400'
          }`}
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          {soundOn ? 'Alertas Sonoros ON' : 'Silencioso'}
        </button>
      </div>

      {/* SELETOR DE MODO */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            ['cooper', 'Cooper 12 min', 'Regressiva + voltas 400m'],
            ['isometria', 'Barra / Prancha', 'Meta de tempo + alerta'],
            ['hiit', 'HIIT / 4×4 VO2', 'Blocos Esforço × Pausa'],
            ['descanso', 'Descanso Séries', '45s · 60s · 90s · 2m'],
          ] as Array<[TimerMode, string, string]>
        ).map(([id, title, sub]) => (
          <button
            key={id}
            type="button"
            onClick={() => switchMode(id)}
            className={`rounded-2xl border p-3 text-left transition ${
              mode === id
                ? 'border-emerald-400 bg-emerald-500/15 text-white ring-1 ring-emerald-400/40'
                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-extrabold">{title}</div>
            <div className="mt-0.5 text-[10px] text-slate-400">{sub}</div>
          </button>
        ))}
      </div>

      {/* VISOR GIGANTE */}
      <div className="mt-5 rounded-3xl border border-slate-800 bg-slate-950/90 p-6 text-center">
        <div className={`font-mono text-6xl font-extrabold tracking-tight tabular-nums sm:text-7xl ${accentText}`}>
          {displayClock}
        </div>
        <p className="mt-2 text-xs font-semibold text-slate-300">{statusText}</p>

        <div className="mx-auto mt-4 h-2.5 max-w-md overflow-hidden rounded-full bg-slate-800">
          <div
            style={{ width: `${Math.min(100, progressPct)}%` }}
            className={`h-full rounded-full transition-all duration-300 ${
              mode === 'hiit' && hiitPhase === 'work'
                ? 'bg-gradient-to-r from-rose-500 to-amber-400'
                : 'bg-gradient-to-r from-emerald-400 to-sky-400'
            }`}
          />
        </div>

        {/* CONTROLES PRINCIPAIS */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!running) playBeep(740, 120, soundOn);
              setRunning((r) => !r);
            }}
            className={`inline-flex items-center gap-2 rounded-2xl px-7 py-3 text-sm font-extrabold shadow-lg transition active:scale-[0.98] ${
              running
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                : 'bg-emerald-400 text-slate-950 shadow-emerald-500/20 hover:bg-emerald-300'
            }`}
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? 'Pausar' : elapsedSec > 0 ? 'Retomar' : 'Iniciar'}
          </button>

          {mode === 'cooper' ? (
            <button
              type="button"
              disabled={!running}
              onClick={() => {
                setLaps((l) => l + 1);
                playBeep(880, 90, soundOn);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-sky-400/40 bg-sky-500/15 px-5 py-3 text-xs font-extrabold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-40"
            >
              <Flag className="h-4 w-4" /> Marcar Volta 400m ({laps})
            </button>
          ) : null}

          <button
            type="button"
            onClick={resetTimer}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-xs font-bold text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" /> Zerar
          </button>
        </div>
      </div>

      {/* PRESETS CONTEXTUAIS DO MODO */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4 text-xs">
        {mode === 'descanso' ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase text-slate-400">Atalhos de Descanso:</span>
            {[45, 60, 75, 90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setRestDuration(sec);
                  setElapsedSec(0);
                  setRunning(false);
                }}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold ${
                  restDuration === sec
                    ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                }`}
              >
                {sec >= 60 ? `${sec / 60} min` : `${sec}s`}
              </button>
            ))}
          </div>
        ) : null}

        {mode === 'isometria' ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase text-slate-400">Meta de Isometria:</span>
            {[15, 20, 25, 30, 45, 60].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setIsoGoal(sec);
                  isoCrossedRef.current = false;
                }}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold ${
                  isoGoal === sec
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        ) : null}

        {mode === 'hiit' ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-slate-400">
              <Zap className="h-3.5 w-3.5 text-amber-400" /> Presets HIIT:
            </span>
            {[
              { label: 'Norueguês 4×4 (VO2)', w: 240, r: 180, n: 4 },
              { label: 'Cooper 6×90s/90s', w: 90, r: 90, n: 6 },
              { label: 'Tabata 8×20s/10s', w: 20, r: 10, n: 8 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setHiitWorkSec(p.w);
                  setHiitRestSec(p.r);
                  setHiitRounds(p.n);
                  resetTimer();
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 hover:border-amber-400/60"
              >
                {p.label}
              </button>
            ))}
          </div>
        ) : null}

        {mode === 'cooper' ? (
          <div className="text-slate-400">
            Ritmo calibrado para sua meta:{' '}
            <strong className="font-mono text-emerald-300">
              {cooperPace ? `${cooperPace.targetPacePerKm} (${cooperPace.lap400mSec}s / 400m)` : '5:00 /km (120s / 400m)'}
            </strong>
          </div>
        ) : null}
      </div>
    </section>
  );
}
