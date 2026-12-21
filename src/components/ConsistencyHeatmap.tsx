'use client';

import { useMemo, useState } from 'react';
import { CalendarCheck2, Clock, Flame, Plus, Trash2, Trophy } from 'lucide-react';
import type { WorkoutDay } from '@/domain/types';
import { computeConsistencyStats, type WorkoutSessionRecord } from '@/lib/storage';
import { SpotlightCard } from './SpotlightCard';

interface ConsistencyHeatmapProps {
  sessions: WorkoutSessionRecord[];
  workoutDays: WorkoutDay[];
  onLogQuickSession: (day: WorkoutDay) => void;
  onDeleteSession: (id: string) => void;
}

export function ConsistencyHeatmap({
  sessions,
  workoutDays,
  onLogQuickSession,
  onDeleteSession,
}: ConsistencyHeatmapProps) {
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const stats = useMemo(() => computeConsistencyStats(sessions), [sessions]);

  // Agrupa os 84 dias em 12 colunas de 7 dias
  const weeks = useMemo(() => {
    const cols: Array<typeof stats.cells84d> = [];
    for (let i = 0; i < stats.cells84d.length; i += 7) {
      cols.push(stats.cells84d.slice(i, i + 7));
    }
    return cols;
  }, [stats.cells84d]);

  const cellStyle = (count: number) => {
    if (count === 0) return 'border-slate-800/90 bg-slate-900/90';
    if (count === 1) return 'border-emerald-500/60 bg-emerald-500/45 shadow-[0_0_6px_rgba(16,185,129,0.28)]';
    return 'border-emerald-300 bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.45)]';
  };

  return (
    <SpotlightCard glowColor="rgba(16, 185, 129, 0.14)" className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-400">
            <CalendarCheck2 className="h-3.5 w-3.5" /> Mapa de Constância · Últimos 84 Dias (12 Semanas)
          </span>
          <h2 className="mt-1 text-lg font-extrabold text-white">Streak, Volume &amp; Histórico de Treinos</h2>
        </div>

        {/* Atalho 1-clique para registrar sessão concluída hoje */}
        {workoutDays.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedDayIdx}
              onChange={(e) => setSelectedDayIdx(Number(e.target.value))}
              aria-label="Escolher treino concluído hoje"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none"
            >
              {workoutDays.map((d, i) => (
                <option key={d.dayLabel} value={i}>
                  {d.dayLabel} — {d.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const chosen = workoutDays[selectedDayIdx] ?? workoutDays[0];
                if (chosen) onLogQuickSession(chosen);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-300 active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5" /> Registrar Treino Hoje
            </button>
          </div>
        ) : null}
      </div>

      {/* 4 KPIs DE CONSTÂNCIA */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-3.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
            <span>Sequência Atual</span>
            <Flame className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-white">
            {stats.currentStreakDays}{' '}
            <span className="text-xs font-normal text-slate-400">dia{stats.currentStreakDays === 1 ? '' : 's'}</span>
          </div>
          <div className="text-[10px] text-slate-500">Recorde: {stats.bestStreakDays}d</div>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-3.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
            <span>Últimos 28 Dias</span>
            <CalendarCheck2 className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-emerald-300">
            {stats.sessionsLast28d}{' '}
            <span className="text-xs font-normal text-slate-400">sessões</span>
          </div>
          <div className="text-[10px] text-slate-500">{stats.activeDaysLast28d} dias ativos</div>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-3.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
            <span>Tempo Acumulado</span>
            <Clock className="h-3.5 w-3.5 text-sky-400" />
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-white">
            {stats.totalMinutes >= 60
              ? `${(stats.totalMinutes / 60).toFixed(1).replace('.', ',')}h`
              : `${stats.totalMinutes}m`}
          </div>
          <div className="text-[10px] text-slate-500">{stats.totalMinutes} minutos totais</div>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-3.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
            <span>Total Registrado</span>
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-white">
            {stats.totalSessions}
          </div>
          <div className="text-[10px] text-slate-500">Auto-salvo no Treino Ao Vivo</div>
        </div>
      </div>

      {/* HEATMAP 12 SEMANAS × 7 DIAS */}
      <div className="mt-5 rounded-2xl border border-slate-800/80 bg-slate-950/80 p-4">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
          <span>12 semanas atrás</span>
          <div className="flex items-center gap-1.5">
            <span>Menos</span>
            <span className="h-3 w-3 rounded border border-slate-800 bg-slate-900" />
            <span className="h-3 w-3 rounded border border-emerald-500/60 bg-emerald-500/45" />
            <span className="h-3 w-3 rounded border border-emerald-300 bg-emerald-400" />
            <span>Mais</span>
          </div>
          <span>Hoje</span>
        </div>

        <div className="mt-3 overflow-x-auto pb-1">
          <div className="grid min-w-[360px] grid-cols-12 gap-1.5">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                {week.map((cell) => (
                  <div
                    key={cell.dateKey}
                    title={`${cell.label} — ${
                      cell.count > 0 ? `${cell.count} treino(s) · ${cell.minutes} min` : 'Sem treino registrado'
                    }`}
                    className={`h-4 w-full rounded-[4px] border transition ${cellStyle(cell.count)}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SESSÕES RECENTES */}
      {sessions.length > 0 ? (
        <div className="mt-4 space-y-2">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Últimas Sessões Concluídas
          </div>
          {sessions.slice(0, 5).map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-emerald-300">
                  {s.dateKey.split('-').reverse().join('/')}
                </span>
                <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                  {s.dayLabel}
                </span>
                <span className="font-semibold text-white">{s.title}</span>
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
                <span>
                  {s.completedCount}/{s.totalCount} exerc. · ~{s.durationMin} min
                </span>
                <button
                  type="button"
                  aria-label="Excluir sessão"
                  onClick={() => onDeleteSession(s.id)}
                  className="rounded-lg border border-slate-800 p-1 text-slate-500 hover:border-rose-500/40 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-center text-xs text-slate-500">
          Conclua um treino no <strong>Modo Treino Ao Vivo</strong> ou clique em <strong>Registrar Treino Hoje</strong>{' '}
          para iluminar seu mapa de constância.
        </p>
      )}
    </SpotlightCard>
  );
}
