"use client";

import React, { useMemo, useState } from "react";
import { computePearsonCorrelation } from "@/lib/risk-pipeline";
import { PATHOGEN_MATRIX, type EpidemiologicalScenario } from "@/lib/scenarios";

type LagSubTab = "explorer" | "matrix";
type EnvMetricKey = "ndvi" | "precipMm" | "lstCelsius";

interface LagCorrelationLabProps {
  scenario: EpidemiologicalScenario;
  activeSubTab: LagSubTab;
  onChangeSubTab: (tab: LagSubTab) => void;
  meanEnvIndex: number;
}

const METRIC_META: Record<
  EnvMetricKey,
  { label: string; unit: string; color: string }
> = {
  ndvi: { label: "NDVI Vegetation Index", unit: "index", color: "#0d9488" },
  precipMm: { label: "CHIRPS Rainfall", unit: "mm", color: "#0284c7" },
  lstCelsius: { label: "MODIS Thermal LST", unit: "°C", color: "#d97706" },
};

export default function LagCorrelationLab({
  scenario,
  activeSubTab,
  onChangeSubTab,
  meanEnvIndex,
}: LagCorrelationLabProps) {
  const [lagWeeks, setLagWeeks] = useState<number>(
    Math.min(4, scenario.optimalLagWeeks)
  );
  const [metric, setMetric] = useState<EnvMetricKey>("ndvi");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const series = scenario.weeklySeries;

  const lagAnalysis = useMemo(() => {
    const correlations: { lag: number; r: number }[] = [];
    for (let l = 0; l <= 4; l++) {
      const xs: number[] = [];
      const ys: number[] = [];
      for (let i = l; i < series.length; i++) {
        xs.push(series[i - l][metric]);
        ys.push(series[i].cases);
      }
      correlations.push({ lag: l, r: computePearsonCorrelation(xs, ys) });
    }
    const current =
      correlations.find((c) => c.lag === lagWeeks) ?? correlations[0];
    const best = correlations.reduce((acc, item) =>
      item.r > acc.r ? item : acc
    );
    return { correlations, currentR: current.r, best };
  }, [series, metric, lagWeeks]);

  // SVG dual-axis dimensions
  const width = 760;
  const height = 340;
  const pad = { top: 28, right: 56, bottom: 44, left: 56 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const envVals = series.map((d) => d[metric]);
  const caseVals = series.map((d) => d.cases);
  const minEnv = Math.min(...envVals);
  const maxEnv = Math.max(...envVals);
  const minCases = Math.min(...caseVals);
  const maxCases = Math.max(...caseVals);

  const xAt = (idx: number) =>
    pad.left + (idx / Math.max(1, series.length - 1)) * innerW;
  const yEnvAt = (val: number) =>
    pad.top +
    innerH -
    ((val - minEnv) / Math.max(0.01, maxEnv - minEnv)) * innerH;
  const yCaseAt = (val: number) =>
    pad.top +
    innerH -
    ((val - minCases) / Math.max(1, maxCases - minCases)) * innerH;

  // Shifted environmental curve by lagWeeks to visually show alignment with cases
  const shiftedEnvPath = series
    .map((pt, i) => {
      const shiftedIdx = i + lagWeeks;
      if (shiftedIdx >= series.length) return null;
      return `${i === 0 ? "M" : "L"} ${xAt(shiftedIdx).toFixed(1)} ${yEnvAt(pt[metric]).toFixed(1)}`;
    })
    .filter(Boolean)
    .join(" ");

  const casesPath = series
    .map(
      (pt, i) =>
        `${i === 0 ? "M" : "L"} ${xAt(i).toFixed(1)} ${yCaseAt(pt.cases).toFixed(1)}`
    )
    .join(" ");

  const suitabilityScores = useMemo(() => {
    const lst = scenario.avgLstCelsius;
    const rain = scenario.avgPrecipMm;
    const ndvi = meanEnvIndex;

    const malariaScore = Math.min(
      1,
      Math.max(
        0.15,
        (lst >= 18 && lst <= 33 ? 0.42 : 0.18) +
          Math.min(0.35, ndvi * 0.45) +
          Math.min(0.23, rain / 500)
      )
    );
    const dengueScore = Math.min(
      1,
      Math.max(
        0.15,
        (lst >= 24 && lst <= 34 ? 0.48 : 0.2) +
          Math.min(0.28, ndvi * 0.35) +
          Math.min(0.24, rain / 450)
      )
    );
    const choleraScore = Math.min(
      1,
      Math.max(
        0.12,
        (rain > 180 ? 0.52 : rain / 420) +
          (lst >= 20 && lst <= 32 ? 0.28 : 0.14) +
          Math.min(0.2, ndvi * 0.25)
      )
    );
    return [malariaScore, dengueScore, choleraScore];
  }, [scenario.avgLstCelsius, scenario.avgPrecipMm, meanEnvIndex]);

  return (
    <div className="space-y-5">
      {/* Sub-module switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => onChangeSubTab("explorer")}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activeSubTab === "explorer"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            3A. Lag Correlation Explorer
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab("matrix")}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activeSubTab === "matrix"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            3B. Pathogen Habitat Matrix
          </button>
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-500">
          {scenario.regionLabel}
        </div>
      </div>

      {activeSubTab === "explorer" ? (
        <div className="space-y-5">
          {/* Interactive Controls Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="space-y-1.5">
              <label
                htmlFor="lag-metric-select"
                className="block text-xs font-medium text-slate-700"
              >
                Satellite Predictor Signal
              </label>
              <select
                id="lag-metric-select"
                value={metric}
                onChange={(e) => setMetric(e.target.value as EnvMetricKey)}
                className="w-full h-9 px-2.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-900"
              >
                <option value="ndvi">NDVI Vegetation Index</option>
                <option value="precipMm">CHIRPS Precipitation (mm)</option>
                <option value="lstCelsius">MODIS Land Surface Temp (°C)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="lag-weeks-range"
                  className="font-medium text-slate-700"
                >
                  Temporal Biological Lag
                </label>
                <span className="font-mono tabular-nums font-semibold text-teal-700">
                  +{lagWeeks} weeks
                </span>
              </div>
              <input
                id="lag-weeks-range"
                type="range"
                min={0}
                max={4}
                step={1}
                value={lagWeeks}
                onChange={(e) => setLagWeeks(Number(e.target.value))}
                className="w-full accent-teal-700 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>0w</span>
                <span>1w</span>
                <span>2w</span>
                <span>3w</span>
                <span>4w</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-4">
              <div>
                <div className="text-[11px] text-slate-500">
                  Pearson r (Lag +{lagWeeks}w)
                </div>
                <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                  {lagAnalysis.currentR.toFixed(3)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Peak Signal Lag</div>
                <div className="text-xl font-mono font-semibold tabular-nums text-teal-700 mt-0.5">
                  +{lagAnalysis.best.lag}w
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  r = {lagAnalysis.best.r.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* Dual-Axis SVG Time-Series Chart */}
          <div className="relative bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
            {hoverIdx !== null && series[hoverIdx] && (
              <div className="absolute top-3 right-3 z-10 bg-white/95 border border-slate-200 rounded px-2.5 py-1 text-[11px] font-mono tabular-nums text-slate-700 pointer-events-none">
                {series[hoverIdx].week} · Cases {series[hoverIdx].cases} ·{" "}
                {METRIC_META[metric].label.split(" ")[0]}{" "}
                {series[hoverIdx][metric]}
              </div>
            )}

            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto block cursor-crosshair select-none"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = ((e.clientX - rect.left) / rect.width) * width;
                if (sx < pad.left || sx > pad.left + innerW) {
                  setHoverIdx(null);
                  return;
                }
                const ratio = (sx - pad.left) / innerW;
                setHoverIdx(
                  Math.max(
                    0,
                    Math.min(
                      series.length - 1,
                      Math.round(ratio * (series.length - 1))
                    )
                  )
                );
              }}
              onMouseLeave={() => setHoverIdx(null)}
              role="img"
              aria-label="Dual axis satellite lag versus clinical outbreak cases chart"
            >
              <rect
                x={pad.left}
                y={pad.top}
                width={innerW}
                height={innerH}
                fill="#ffffff"
                stroke="#cbd5e1"
              />

              {/* Horizontal gridlines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = pad.top + innerH - t * innerH;
                const caseVal = Math.round(
                  minCases + t * (maxCases - minCases)
                );
                const envVal = minEnv + t * (maxEnv - minEnv);
                return (
                  <g key={t}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={pad.left + innerW}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={pad.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-rose-700 text-[10px] font-mono"
                    >
                      {caseVal}
                    </text>
                    <text
                      x={pad.left + innerW + 8}
                      y={y + 4}
                      textAnchor="start"
                      className="fill-teal-700 text-[10px] font-mono"
                    >
                      {metric === "precipMm"
                        ? Math.round(envVal)
                        : envVal.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {/* X week labels */}
              {series.map((pt, i) => (
                <text
                  key={pt.week}
                  x={xAt(i)}
                  y={pad.top + innerH + 20}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {pt.week}
                </text>
              ))}

              {/* Clinical Cases Curve (Solid Rose) */}
              <path
                d={casesPath}
                fill="none"
                stroke="#e11d48"
                strokeWidth={2.4}
              />

              {/* Lag-Shifted Satellite Signal (Dashed Accent) */}
              <path
                d={shiftedEnvPath}
                fill="none"
                stroke={METRIC_META[metric].color}
                strokeWidth={2.2}
                strokeDasharray="6 4"
              />

              {hoverIdx !== null && (
                <line
                  x1={xAt(hoverIdx)}
                  y1={pad.top}
                  x2={xAt(hoverIdx)}
                  y2={pad.top + innerH}
                  stroke="#64748b"
                  strokeDasharray="2 2"
                />
              )}

              {series.map((pt, i) => (
                <circle
                  key={`c-${pt.week}`}
                  cx={xAt(i)}
                  cy={yCaseAt(pt.cases)}
                  r={3.5}
                  fill="#e11d48"
                  stroke="#ffffff"
                  strokeWidth={1.2}
                />
              ))}
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-5">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-rose-600 inline-block" />
                  Observed Clinical Cases (Left Axis)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-4 h-0.5 inline-block border-t-2 border-dashed"
                    style={{ borderColor: METRIC_META[metric].color }}
                  />
                  {METRIC_META[metric].label} shifted +{lagWeeks}w (Right Axis)
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                Slide lag to align satellite trigger with clinical outbreak peak
              </span>
            </div>
          </div>

          {/* Lag Spectrum Bar Table */}
          <div className="grid grid-cols-5 gap-2">
            {lagAnalysis.correlations.map((c) => {
              const isActive = c.lag === lagWeeks;
              return (
                <button
                  key={c.lag}
                  type="button"
                  onClick={() => setLagWeeks(c.lag)}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    isActive
                      ? "bg-teal-50 border-teal-600"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="text-[11px] font-mono text-slate-500">
                    Lag +{c.lag} wk
                  </div>
                  <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    r = {c.r.toFixed(2)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PATHOGEN_MATRIX.map((p, idx) => {
              const score = suitabilityScores[idx];
              const pct = Math.round(score * 100);
              return (
                <div
                  key={p.pathogen}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {p.pathogen}
                      </h3>
                      <p className="text-xs text-slate-500">{p.vector}</p>
                    </div>
                    <span
                      className={`text-sm font-mono font-semibold tabular-nums ${
                        pct >= 70
                          ? "text-rose-700"
                          : pct >= 45
                            ? "text-amber-700"
                            : "text-teal-700"
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        pct >= 70
                          ? "bg-rose-600"
                          : pct >= 45
                            ? "bg-amber-600"
                            : "bg-teal-600"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <dl className="space-y-1.5 text-xs pt-1 border-t border-slate-200">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Thermal Window</dt>
                      <dd className="font-mono text-slate-800 text-right">
                        {p.thermalWindow.split(" (")[0]}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Biological Lag</dt>
                      <dd className="font-mono text-teal-700 font-medium">
                        {p.lagWindow}
                      </dd>
                    </div>
                    <div className="pt-1 text-slate-600 leading-relaxed">
                      <span className="font-medium text-slate-800">
                        Primary Driver:{" "}
                      </span>
                      {p.precipDriver}
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-lg text-xs text-slate-600 flex flex-wrap items-center justify-between gap-4">
            <span>
              Live basin telemetry inputs: Mean NDVI{" "}
              <strong className="font-mono text-slate-900">
                {meanEnvIndex.toFixed(2)}
              </strong>{" "}
              · Mean LST{" "}
              <strong className="font-mono text-slate-900">
                {scenario.avgLstCelsius.toFixed(1)}°C
              </strong>{" "}
              · Rainfall{" "}
              <strong className="font-mono text-slate-900">
                {scenario.avgPrecipMm} mm
              </strong>
            </span>
            <span className="font-mono text-slate-500">
              Primary scenario target: {scenario.pathogen}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
