import React, { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { formatRupiah } from '../config/appConfig';
import { FinanceBucketPoint } from '../services/financeService';

interface FinanceChartProps {
  buckets: FinanceBucketPoint[];
  periodRangeLabel: string;
  hasActivity: boolean;
}

function formatCompactRupiah(value: number): string {
  if (value === 0) return 'Rp0';
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `Rp${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}M`;
  }
  if (abs >= 1_000_000) {
    return `Rp${(value / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',')}jt`;
  }
  if (abs >= 1_000) {
    return `Rp${Math.round(value / 1_000)}rb`;
  }
  return `Rp${value}`;
}

function niceMaxScale(maxVal: number): number {
  if (maxVal <= 0) return 100_000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const normalized = maxVal / magnitude;
  let niceNorm = 10;
  if (normalized <= 1.2) niceNorm = 1.2;
  else if (normalized <= 1.5) niceNorm = 1.5;
  else if (normalized <= 2) niceNorm = 2;
  else if (normalized <= 3) niceNorm = 3;
  else if (normalized <= 5) niceNorm = 5;
  else if (normalized <= 8) niceNorm = 8;
  return Math.ceil(niceNorm * magnitude);
}

export function FinanceChart({
  buckets,
  periodRangeLabel,
  hasActivity,
}: FinanceChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 760;
  const height = 270;
  const padLeft = 64;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { maxY, ticks, peakIdx } = useMemo(() => {
    let rawMax = 0;
    let peak = -1;
    buckets.forEach((b, idx) => {
      const m = Math.max(b.income, b.expense);
      if (m > rawMax) {
        rawMax = m;
        peak = idx;
      }
    });
    const maxScale = niceMaxScale(rawMax);
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxScale * r));
    return { maxY: maxScale, ticks: yTicks, peakIdx: peak };
  }, [buckets]);

  const activeIdx =
    hoveredIdx !== null && buckets[hoveredIdx]
      ? hoveredIdx
      : peakIdx >= 0
        ? peakIdx
        : null;
  const activeBucket = activeIdx !== null ? buckets[activeIdx] : null;

  const labelStep = useMemo(() => {
    const n = buckets.length;
    if (n <= 12) return 1;
    if (n <= 24) return 3;
    return Math.ceil(n / 10);
  }, [buckets.length]);

  const barPairWidth = useMemo(() => {
    const n = Math.max(1, buckets.length);
    const slotW = plotW / n;
    return Math.max(4, Math.min(18, slotW * 0.32));
  }, [buckets.length, plotW]);

  return (
    <section className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-neutral-900">
            Grafik Pemasukan &amp; Pengeluaran
          </h3>
          <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
            Perbandingan arus uang masuk dan keluar selama {periodRangeLabel}
          </p>
        </div>

        {/* Legenda Warna */}
        <div className="flex items-center gap-4 text-xs font-medium text-neutral-700 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#134E3A] inline-block" />
            <span>Pemasukan</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#C89B3C] inline-block" />
            <span>Pengeluaran</span>
          </span>
        </div>
      </div>

      {/* Info Titik Aktif */}
      {hasActivity && activeBucket && (
        <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="font-medium text-neutral-800">
            {hoveredIdx !== null ? 'Sorotan:' : 'Aktivitas Tertinggi:'}{' '}
            <strong className="font-semibold text-neutral-900">
              {activeBucket.fullLabel}
            </strong>
          </span>
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span className="font-mono font-bold text-[#134E3A]">
              Masuk: {formatRupiah(activeBucket.income)}
            </span>
            <span className="text-neutral-400" aria-hidden="true">
              ·
            </span>
            <span className="font-mono font-bold text-amber-800">
              Keluar: {formatRupiah(activeBucket.expense)}
            </span>
            <span className="text-neutral-400" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-neutral-700">
              Selisih: {formatRupiah(activeBucket.netCashFlow)}
            </span>
          </div>
        </div>
      )}

      {!hasActivity ? (
        <div className="rounded-xl bg-[#F5F7F6] border border-dashed border-neutral-300 px-4 py-10 text-center space-y-2">
          <BarChart3 className="w-9 h-9 text-[#134E3A] mx-auto" />
          <p className="text-sm font-semibold text-neutral-900">
            Belum ada arus kas pada periode ini
          </p>
          <p className="text-xs text-neutral-600 max-w-md mx-auto">
            Tambahkan catatan masuk, biaya operasional, atau selesaikan penjualan di kasir agar grafik tampil otomatis.
          </p>
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Grafik pemasukan dan pengeluaran untuk ${periodRangeLabel}`}
            className="w-full min-w-[520px] h-auto select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {/* Grid Horizontal & Sumbu Y */}
            {ticks.map((tickValue) => {
              const ratio = maxY > 0 ? tickValue / maxY : 0;
              const y = padTop + plotH - ratio * plotH;
              return (
                <g key={tickValue}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke={tickValue === 0 ? '#D4D9D6' : '#ECEFED'}
                    strokeWidth={1}
                    strokeDasharray={tickValue === 0 ? undefined : '4 4'}
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#6B7280"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {formatCompactRupiah(tickValue)}
                  </text>
                </g>
              );
            })}

            {/* Pasangan Batang Pemasukan & Pengeluaran */}
            {buckets.map((bucket, idx) => {
              const count = Math.max(1, buckets.length);
              const slotW = plotW / count;
              const centerX = padLeft + (idx + 0.5) * slotW;
              const isActive = activeIdx === idx;

              const incomeH =
                maxY > 0 ? (bucket.income / maxY) * plotH : 0;
              const expenseH =
                maxY > 0 ? (bucket.expense / maxY) * plotH : 0;

              const incomeY = padTop + plotH - incomeH;
              const expenseY = padTop + plotH - expenseH;
              const showLabel =
                idx % labelStep === 0 || idx === buckets.length - 1;

              return (
                <g key={bucket.key}>
                  {isActive && (
                    <rect
                      x={centerX - slotW / 2 + 2}
                      y={padTop}
                      width={Math.max(4, slotW - 4)}
                      height={plotH}
                      rx={6}
                      fill="#134E3A"
                      opacity={0.05}
                    />
                  )}

                  {/* Batang Pemasukan (Hijau Tua) */}
                  <rect
                    x={centerX - barPairWidth - 1.5}
                    y={incomeY}
                    width={barPairWidth}
                    height={Math.max(bucket.income > 0 ? 3 : 0, incomeH)}
                    rx={3}
                    fill="#134E3A"
                    opacity={isActive || bucket.income > 0 ? 1 : 0.25}
                  />

                  {/* Batang Pengeluaran (Emas) */}
                  <rect
                    x={centerX + 1.5}
                    y={expenseY}
                    width={barPairWidth}
                    height={Math.max(bucket.expense > 0 ? 3 : 0, expenseH)}
                    rx={3}
                    fill="#C89B3C"
                    opacity={isActive || bucket.expense > 0 ? 1 : 0.25}
                  />

                  {showLabel && (
                    <text
                      x={centerX}
                      y={height - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isActive ? '600' : '400'}
                      fill={isActive ? '#134E3A' : '#6B7280'}
                    >
                      {bucket.label}
                    </text>
                  )}

                  <rect
                    x={centerX - slotW / 2}
                    y={padTop}
                    width={slotW}
                    height={plotH + padBottom}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
