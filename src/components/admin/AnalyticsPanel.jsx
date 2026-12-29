'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Award, CheckCircle2, BarChart3, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ─── HELPERS ─── */
function getWeekKey(date) {
  const d = date instanceof Date ? date : (date?.toDate ? date.toDate() : new Date(date));
  if (isNaN(d)) return null;
  const startOfWeek = new Date(d);
  const day = startOfWeek.getDay();
  startOfWeek.setDate(d.getDate() - day);
  startOfWeek.setHours(0, 0, 0, 0);
  return startOfWeek.toISOString().slice(0, 10);
}

function formatWeekLabel(isoDate) {
  const d = new Date(isoDate);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

/* ─── AREA CHART SVG ─── */
function AreaChart({ data, color = '#00ffff', height = 100 }) {
  if (!data || data.length < 2) {
    return (
      <div className="flex items-center justify-center h-full text-[8px] text-white/20 uppercase tracking-widest">
        Sin datos suficientes
      </div>
    );
  }

  const W = 500;
  const H = height;
  const pad = { top: 8, right: 8, bottom: 20, left: 8 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;

  const maxVal = Math.max(...data.map(d => d.value), 1);
  const points = data.map((d, i) => {
    const x = pad.left + (i / (data.length - 1)) * chartW;
    const y = pad.top + (1 - d.value / maxVal) * chartH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaPath = `${linePath} L${points[points.length - 1].x},${H - pad.bottom} L${pad.left},${H - pad.bottom} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {[0.25, 0.5, 0.75, 1].map(pct => {
        const y = pad.top + (1 - pct) * chartH;
        return (
          <line key={pct} x1={pad.left} y1={y} x2={W - pad.right} y2={y}
            stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
        );
      })}

      {/* Area fill */}
      <path d={areaPath} fill="url(#areaGrad)" />

      {/* Line */}
      <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Data points & labels */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="3.5" fill={color} opacity="0.9" />
          <text x={p.x} y={H - pad.bottom + 14} textAnchor="middle"
            fill="rgba(255,255,255,0.3)" fontSize="9" fontFamily="monospace">
            {p.label}
          </text>
          {p.value > 0 && (
            <text x={p.x} y={p.y - 8} textAnchor="middle"
              fill={color} fontSize="8" fontFamily="monospace" opacity="0.7">
              ${p.value >= 1000 ? `${(p.value / 1000).toFixed(1)}k` : p.value}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/* ─── HORIZONTAL BAR CHART ─── */
function HorizontalBars({ data, color = '#a855f7' }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-20 text-[8px] text-white/20 uppercase tracking-widest">
        Sin órdenes registradas
      </div>
    );
  }

  const max = Math.max(...data.map(d => d.count), 1);

  return (
    <div className="space-y-3">
      {data.map((item, i) => (
        <div key={i} className="space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-black tracking-wider text-white/60 uppercase truncate max-w-[70%]">
              {item.name}
            </span>
            <span className="text-[9px] font-black font-mono text-white/40">
              {item.count} {item.count === 1 ? 'orden' : 'órdenes'}
            </span>
          </div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(item.count / max) * 100}%` }}
              transition={{ duration: 0.8, delay: i * 0.1, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── RING CHART ─── */
function RingChart({ pct, color = '#34d399', label, value }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <svg width="96" height="96" viewBox="0 0 96 96">
          <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
          <motion.circle
            cx="48" cy="48" r={r}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${circ}`}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: circ - dash }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            transform="rotate(-90 48 48)"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-black" style={{ color }}>{Math.round(pct)}%</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-[8px] font-black tracking-[0.25em] text-white/30 uppercase">{label}</p>
        <p className="text-[10px] font-black text-white/50 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

/* ─── MAIN ANALYTICS PANEL ─── */
export default function AnalyticsPanel({ orders = [] }) {

  const { weeklyRevenue, topProducts, completionRate, deliveredCount, weeklyAvg } = useMemo(() => {
    if (orders.length === 0) {
      return { weeklyRevenue: [], topProducts: [], completionRate: 0, deliveredCount: 0, weeklyAvg: 0 };
    }

    /* ── Weekly Revenue (last 8 weeks) ── */
    const weekMap = {};
    orders.forEach(o => {
      const key = getWeekKey(o.createdAt);
      if (!key) return;
      if (!weekMap[key]) weekMap[key] = 0;
      weekMap[key] += parseFloat(o.totalInvestment) || 0;
    });

    const sortedWeeks = Object.keys(weekMap).sort();
    const last8 = sortedWeeks.slice(-8);
    const weeklyRevenue = last8.map(k => ({
      label: formatWeekLabel(k),
      value: Math.round(weekMap[k]),
    }));

    /* ── Top Products ── */
    const productMap = {};
    orders.forEach(o => {
      (o.items || []).forEach(item => {
        const name = item.name || item.title || 'Sin nombre';
        productMap[name] = (productMap[name] || 0) + 1;
      });
    });
    const topProducts = Object.entries(productMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    /* ── Completion Rate ── */
    const deliveredCount = orders.filter(o => o.status === 'DELIVERED').length;
    const completionRate = orders.length > 0 ? (deliveredCount / orders.length) * 100 : 0;

    /* ── Weekly Avg Revenue ── */
    const totalWeekRevenue = weeklyRevenue.reduce((s, w) => s + w.value, 0);
    const weeklyAvg = weeklyRevenue.length > 0 ? Math.round(totalWeekRevenue / weeklyRevenue.length) : 0;

    return { weeklyRevenue, topProducts, completionRate, deliveredCount, weeklyAvg };
  }, [orders]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-4"
    >
      {/* Section header */}
      <div className="flex items-center gap-3">
        <TrendingUp size={12} className="text-white/20" />
        <span className="text-[8px] font-black tracking-[0.3em] text-white/25 uppercase">Analytics Avanzados</span>
        <div className="flex-1 h-px bg-white/5" />
        <span className="text-[7px] font-mono text-white/15 uppercase tracking-widest">
          {orders.length} órdenes procesadas
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* ── Revenue Chart ── */}
        <div className="lg:col-span-2 p-5 bg-white/[0.015] border border-white/5 rounded-3xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar size={11} className="text-neon-cyan/50" />
              <span className="text-[8px] font-black tracking-[0.25em] text-white/30 uppercase">
                Ingresos por Semana
              </span>
            </div>
            <div className="text-right">
              <p className="text-[7px] text-white/20 uppercase tracking-widest">Promedio semanal</p>
              <p className="text-[11px] font-black text-neon-cyan font-mono">
                ${weeklyAvg.toLocaleString('es-MX')}
              </p>
            </div>
          </div>
          <AreaChart data={weeklyRevenue} color="#00ffff" height={110} />
        </div>

        {/* ── KPI Ring ── */}
        <div className="p-5 bg-white/[0.015] border border-white/5 rounded-3xl flex flex-col items-center justify-center gap-4">
          <div className="flex items-center gap-2 self-start">
            <CheckCircle2 size={11} className="text-emerald-400/50" />
            <span className="text-[8px] font-black tracking-[0.25em] text-white/30 uppercase">
              Tasa de Entrega
            </span>
          </div>
          <RingChart
            pct={completionRate}
            color="#34d399"
            label="Órdenes Entregadas"
            value={`${deliveredCount} / ${orders.length}`}
          />
        </div>

        {/* ── Top Products ── */}
        <div className="lg:col-span-3 p-5 bg-white/[0.015] border border-white/5 rounded-3xl">
          <div className="flex items-center gap-2 mb-5">
            <Award size={11} className="text-purple-400/50" />
            <span className="text-[8px] font-black tracking-[0.25em] text-white/30 uppercase">
              Top Productos más vendidos
            </span>
            <div className="flex-1 h-px bg-white/5" />
            <BarChart3 size={10} className="text-white/10" />
          </div>
          <HorizontalBars data={topProducts} color="#a855f7" />
        </div>

      </div>
    </motion.div>
  );
}
