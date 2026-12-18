import React, { useMemo, useState } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import { formatRupiah } from '../config/appConfig';
import { ReportBucketPoint } from '../services/reportService';

interface SalesChartProps {
  buckets: ReportBucketPoint[];
  periodRangeLabel: string;
  hasTransactions: boolean;
  onOpenCashier?: () => void;
}

type ChartMode = 'garis' | 'batang';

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

export function SalesChart({
  buckets,
  periodRangeLabel,
  hasTransactions,
  onOpenCashier,
}: SalesChartProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('garis');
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
      if (b.totalSales > rawMax) {
        rawMax = b.totalSales;
        peak = idx;
      }
    });
    const maxScale = niceMaxScale(rawMax);
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(maxScale * ratio));
    return { maxY: maxScale, ticks: yTicks, peakIdx: peak };
  }, [buckets]);

  const activeIdx =
    hoveredIdx !== null && buckets[hoveredIdx]
      ? hoveredIdx
      : peakIdx >= 0
        ? peakIdx
        : null;
  const activeBucket = activeIdx !== null ? buckets[activeIdx] : null;

  const points = useMemo(() => {
    if (buckets.length === 0) return [];
    const count = buckets.length;
    return buckets.map((bucket, idx) => {
      const x =
        count === 1
          ? padLeft + plotW / 2
          : chartMode === 'batang'
            ? padLeft + ((idx + 0.5) / count) * plotW
            : padLeft + (idx / (count - 1)) * plotW;
      const ratio = maxY > 0 ? bucket.totalSales / maxY : 0;
      const y = padTop + plotH - ratio * plotH;
      return { x, y, bucket, idx };
    });
  }, [buckets, chartMode, maxY, padLeft, padTop, plotH, plotW]);

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    return points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    const baseY = padTop + plotH;
    const first = points[0];
    const last = points[points.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
  }, [linePath, padTop, plotH, points]);

  const labelStep = useMemo(() => {
    const n = buckets.length;
    if (n <= 12) return 1;
    if (n <= 24) return 3;
    return Math.ceil(n / 10);
  }, [buckets.length]);

  const barWidth = useMemo(() => {
    if (buckets.length === 0) return 16;
    const slotW = plotW / buckets.length;
    return Math.max(6, Math.min(34, slotW * 0.62));
  }, [buckets.length, plotW]);

  return (
    <section className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-neutral-900">
            Grafik Penjualan
          </h3>
          <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
            Pergerakan naik turun omzet selama {periodRangeLabel}
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#F5F7F6] w-fit no-print">
          <button
            type="button"
            onClick={() => setChartMode('garis')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartMode === 'garis'
                ? 'bg-white text-[#134E3A] shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Garis</span>
          </button>
          <button
            type="button"
            onClick={() => setChartMode('batang')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartMode === 'batang'
                ? 'bg-white text-[#134E3A] shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Batang</span>
          </button>
        </div>
      </div>

      {/* Info Titik Aktif */}
      {hasTransactions && activeBucket && (
        <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="font-medium text-neutral-800">
            {hoveredIdx !== null ? 'Sorotan:' : 'Puncak:'}{' '}
            <strong className="font-semibold text-neutral-900">
              {activeBucket.fullLabel}
            </strong>
          </span>
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span className="font-mono font-bold text-[#134E3A]">
              {formatRupiah(activeBucket.totalSales)}
            </span>
            <span className="text-neutral-400" aria-hidden="true">
              ·
            </span>
            <span className="text-neutral-700">
              {activeBucket.transactionCount} transaksi
            </span>
            <span className="text-neutral-400" aria-hidden="true">
              ·
            </span>
            <span className="text-neutral-700">
              {activeBucket.itemsSold} unit
            </span>
          </div>
        </div>
      )}

      {!hasTransactions ? (
        <div className="rounded-xl bg-[#F5F7F6] border border-dashed border-neutral-300 px-4 py-10 text-center space-y-3">
          <TrendingUp className="w-9 h-9 text-[#134E3A] mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <p className="text-sm font-semibold text-neutral-900">
              Belum ada pergerakan omzet pada waktu ini
            </p>
            <p className="text-xs text-neutral-600">
              Grafik otomatis tampil saat ada penjualan berhasil dicatat melalui kasir.
            </p>
          </div>
          {onOpenCashier && (
            <button
              type="button"
              onClick={onOpenCashier}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer no-print"
            >
              Catat Penjualan Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Grafik penjualan untuk ${periodRangeLabel}`}
            className="w-full min-w-[520px] h-auto select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="kasirkuAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#134E3A" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#134E3A" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Garis Grid Horizontal & Label Sumbu Y */}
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

            {/* Area & Garis Penjualan */}
            {chartMode === 'garis' && points.length > 0 && (
              <>
                <path d={areaPath} fill="url(#kasirkuAreaGrad)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="#134E3A"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </>
            )}

            {/* Batang / Titik Interaktif */}
            {points.map((pt) => {
              const isActive = activeIdx === pt.idx;
              const slotW = plotW / Math.max(1, buckets.length);
              const barH = Math.max(0, padTop + plotH - pt.y);
              const showLabel =
                pt.idx % labelStep === 0 || pt.idx === buckets.length - 1;

              return (
                <g key={pt.bucket.key}>
                  {chartMode === 'batang' ? (
                    <rect
                      x={pt.x - barWidth / 2}
                      y={pt.y}
                      width={barWidth}
                      height={barH}
                      rx={4}
                      fill={
                        isActive
                          ? '#C89B3C'
                          : pt.bucket.totalSales > 0
                            ? '#134E3A'
                            : '#E5E7EB'
                      }
                      opacity={pt.bucket.totalSales > 0 ? 1 : 0.45}
                    />
                  ) : (
                    <>
                      {isActive && (
                        <line
                          x1={pt.x}
                          y1={padTop}
                          x2={pt.x}
                          y2={padTop + plotH}
                          stroke="#C89B3C"
                          strokeWidth={1.25}
                          strokeDasharray="3 3"
                        />
                      )}
                      {(pt.bucket.totalSales > 0 || isActive) && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isActive ? 5.5 : 3.5}
                          fill={isActive ? '#C89B3C' : '#FFFFFF'}
                          stroke={isActive ? '#134E3A' : '#134E3A'}
                          strokeWidth={2}
                        />
                      )}
                    </>
                  )}

                  {showLabel && (
                    <text
                      x={pt.x}
                      y={height - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isActive ? '600' : '400'}
                      fill={isActive ? '#134E3A' : '#6B7280'}
                    >
                      {pt.bucket.label}
                    </text>
                  )}

                  {/* Area Tangkap Sentuhan & Hover */}
                  <rect
                    x={pt.x - slotW / 2}
                    y={padTop}
                    width={slotW}
                    height={plotH + padBottom}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(pt.idx)}
                    onClick={() => setHoveredIdx(pt.idx)}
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
