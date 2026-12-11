"use client";

import React, { useState } from "react";
import type { CurvePoint, RiskRegionResult } from "@/lib/risk-pipeline";

interface ModelResponseCurveProps {
  decisionCurve: CurvePoint[];
  regions: RiskRegionResult[];
  casesMean: number;
  primarySplitThreshold: number | null;
}

export default function ModelResponseCurve({
  decisionCurve,
  regions,
  casesMean,
  primarySplitThreshold,
}: ModelResponseCurveProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 760;
  const height = 400;
  const pad = { top: 28, right: 32, bottom: 50, left: 64 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const minX = decisionCurve[0]?.env_index ?? 0;
  const maxX = decisionCurve[decisionCurve.length - 1]?.env_index ?? 1.5;

  const toX = (env: number) =>
    pad.left + ((env - minX) / Math.max(0.01, maxX - minX)) * innerW;
  const toY = (prob: number) => pad.top + innerH - prob * innerH;

  const pathData = decisionCurve
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${toX(pt.env_index).toFixed(1)} ${toY(pt.risk_score).toFixed(1)}`)
    .join(" ");

  const areaData =
    decisionCurve.length > 0
      ? `${pathData} L ${toX(decisionCurve[decisionCurve.length - 1].env_index).toFixed(1)} ${toY(0).toFixed(1)} L ${toX(decisionCurve[0].env_index).toFixed(1)} ${toY(0).toFixed(1)} Z`
      : "";

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const xTicks = Array.from({ length: 6 }, (_, i) =>
    minX + ((maxX - minX) * i) / 5
  );

  const hoveredPoint =
    hoveredIdx !== null ? decisionCurve[hoveredIdx] ?? null : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (decisionCurve.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * width;
    if (sx < pad.left || sx > pad.left + innerW) {
      setHoveredIdx(null);
      return;
    }
    const envVal = minX + ((sx - pad.left) / innerW) * (maxX - minX);
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < decisionCurve.length; i++) {
      const dist = Math.abs(decisionCurve[i].env_index - envVal);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setHoveredIdx(bestIdx);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Random Forest Probability Curve (NDVI Env Index vs. Risk Score)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Predicted P(cases &gt; {casesMean.toFixed(2)}) across environmental
            index values with observed region records overlaid
          </p>
        </div>
        {primarySplitThreshold !== null && (
          <div className="text-xs font-mono tabular-nums text-slate-600">
            Mean root split: env_index = {primarySplitThreshold.toFixed(3)}
          </div>
        )}
      </div>

      <div className="relative bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
        {hoveredPoint && (
          <div className="absolute top-3 right-3 z-10 bg-white/95 border border-slate-200 rounded px-2.5 py-1 text-[11px] font-mono tabular-nums text-slate-700 pointer-events-none">
            env_index {hoveredPoint.env_index.toFixed(3)} → P(high risk){" "}
            {hoveredPoint.risk_score.toFixed(3)}
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block cursor-crosshair select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredIdx(null)}
          role="img"
          aria-label="Random Forest probability curve across environmental index values"
        >
          <rect
            x={pad.left}
            y={pad.top}
            width={innerW}
            height={innerH}
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth={1}
          />

          {/* Y gridlines */}
          {yTicks.map((yVal) => {
            const y = toY(yVal);
            return (
              <g key={`y-${yVal}`}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={pad.left + innerW}
                  y2={y}
                  stroke={yVal === 0.5 ? "#94a3b8" : "#e2e8f0"}
                  strokeDasharray={yVal === 0.5 ? "5 4" : "3 3"}
                  strokeWidth={yVal === 0.5 ? 1.25 : 1}
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {yVal.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* X gridlines */}
          {xTicks.map((xVal, i) => {
            const x = toX(xVal);
            return (
              <g key={`x-${i}`}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={pad.top + innerH}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
                <text
                  x={x}
                  y={pad.top + innerH + 20}
                  textAnchor="middle"
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {xVal.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Axis labels */}
          <text
            x={pad.left + innerW / 2}
            y={height - 10}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Environmental Index (NDVI-like indicator)
          </text>
          <text
            x={16}
            y={pad.top + innerH / 2}
            textAnchor="middle"
            transform={`rotate(-90 16 ${pad.top + innerH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Predicted Risk Probability
          </text>

          {/* Decision boundary label */}
          <text
            x={pad.left + innerW - 6}
            y={toY(0.5) - 6}
            textAnchor="end"
            className="fill-slate-500 text-[10px] font-mono"
          >
            0.50 Classification Threshold
          </text>

          {/* Subtle fill under curve */}
          {areaData && <path d={areaData} fill="#0d9488" fillOpacity={0.08} />}

          {/* Ensemble probability line */}
          {pathData && (
            <path
              d={pathData}
              fill="none"
              stroke="#0f766e"
              strokeWidth={2.25}
              strokeLinejoin="round"
            />
          )}

          {/* Crosshair on hover */}
          {hoveredPoint && (
            <g pointerEvents="none">
              <line
                x1={toX(hoveredPoint.env_index)}
                y1={pad.top}
                x2={toX(hoveredPoint.env_index)}
                y2={pad.top + innerH}
                stroke="#475569"
                strokeWidth={1}
                strokeDasharray="2 2"
              />
              <circle
                cx={toX(hoveredPoint.env_index)}
                cy={toY(hoveredPoint.risk_score)}
                r={4.5}
                fill="#0f766e"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
            </g>
          )}

          {/* Observed region points */}
          {regions.map((r) => {
            const cx = toX(r.env_index);
            const cy = toY(r.risk_score);
            const color = r.above_mean ? "#e11d48" : "#0284c7";
            return (
              <g key={r.region_id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={5.5}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
                <text
                  x={cx}
                  y={cy - 10}
                  textAnchor="middle"
                  className="fill-slate-800 text-[10px] font-mono font-semibold"
                >
                  R{r.region_id}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-teal-700 inline-block" />
              Ensemble P(High Risk) Curve
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
              Observed Cases &gt; Mean
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" />
              Observed Cases ≤ Mean
            </span>
          </div>
          <span className="font-mono tabular-nums text-slate-500">
            Hover chart to probe probability
          </span>
        </div>
      </div>
    </div>
  );
}
