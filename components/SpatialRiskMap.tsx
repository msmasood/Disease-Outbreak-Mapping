"use client";

import React, { useMemo, useState } from "react";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import type { RiskRegionResult } from "@/lib/risk-pipeline";

interface SpatialRiskMapProps {
  regions: RiskRegionResult[];
  selectedRegionId: number | null;
  onSelectRegion: (regionId: number) => void;
  casesMean: number;
}

function getRiskColor(score: number): string {
  if (score >= 0.65) return "#e11d48"; // rose-600
  if (score >= 0.35) return "#d97706"; // amber-600
  return "#0d9488"; // teal-600
}

function getRiskTextClass(level: RiskRegionResult["risk_level"]): string {
  if (level === "High") return "text-rose-700";
  if (level === "Moderate") return "text-amber-700";
  return "text-teal-700";
}

export default function SpatialRiskMap({
  regions,
  selectedRegionId,
  onSelectRegion,
  casesMean,
}: SpatialRiskMapProps) {
  const [zoom, setZoom] = useState(1);
  const [cursorCoords, setCursorCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);

  const width = 760;
  const height = 430;
  const pad = { top: 32, right: 36, bottom: 48, left: 68 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const bounds = useMemo(() => {
    const lats = regions.map((r) => r.lat);
    const lons = regions.map((r) => r.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const latSpan = Math.max(0.2, maxLat - minLat);
    const lonSpan = Math.max(0.2, maxLon - minLon);
    const centerLat = (minLat + maxLat) / 2;
    const centerLon = (minLon + maxLon) / 2;
    const halfLat = (latSpan * 0.7) / zoom;
    const halfLon = (lonSpan * 0.7) / zoom;
    return {
      minLat: centerLat - halfLat,
      maxLat: centerLat + halfLat,
      minLon: centerLon - halfLon,
      maxLon: centerLon + halfLon,
    };
  }, [regions, zoom]);

  const toX = (lon: number) =>
    pad.left +
    ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * innerW;

  const toY = (lat: number) =>
    pad.top +
    innerH -
    ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * innerH;

  const caseExtent = useMemo(() => {
    const vals = regions.map((r) => r.cases);
    return { min: Math.min(...vals), max: Math.max(...vals) };
  }, [regions]);

  const getRadius = (cases: number) => {
    if (caseExtent.max === caseExtent.min) return 14;
    const ratio =
      (cases - caseExtent.min) / (caseExtent.max - caseExtent.min);
    return 10 + ratio * 12;
  };

  const latTicks = useMemo(() => {
    const count = 5;
    return Array.from({ length: count }, (_, i) => {
      const val =
        bounds.minLat + ((bounds.maxLat - bounds.minLat) * i) / (count - 1);
      return val;
    });
  }, [bounds]);

  const lonTicks = useMemo(() => {
    const count = 5;
    return Array.from({ length: count }, (_, i) => {
      const val =
        bounds.minLon + ((bounds.maxLon - bounds.minLon) * i) / (count - 1);
      return val;
    });
  }, [bounds]);

  const selectedRegion =
    regions.find((r) => r.region_id === selectedRegionId) ?? regions[0] ?? null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * width;
    const sy = ((e.clientY - rect.top) / rect.height) * height;
    if (
      sx < pad.left ||
      sx > pad.left + innerW ||
      sy < pad.top ||
      sy > pad.top + innerH
    ) {
      setCursorCoords(null);
      return;
    }
    const lon =
      bounds.minLon + ((sx - pad.left) / innerW) * (bounds.maxLon - bounds.minLon);
    const lat =
      bounds.minLat +
      ((pad.top + innerH - sy) / innerH) * (bounds.maxLat - bounds.minLat);
    setCursorCoords({ lat, lon });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Spatial Outbreak Risk Distribution
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            GeoJSON Point projection (WGS 84) · Bubble size scaled by reported
            cases · Click a region to inspect
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.35).toFixed(2))))}
            aria-label="Zoom in map"
            className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.35).toFixed(2))))}
            aria-label="Zoom out map"
            className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset map zoom"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="relative bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
        <div className="absolute top-3 right-3 z-10 bg-white/95 border border-slate-200 rounded px-2.5 py-1 text-[11px] font-mono tabular-nums text-slate-600 pointer-events-none">
          {cursorCoords
            ? `LAT ${cursorCoords.lat.toFixed(3)}° · LON ${cursorCoords.lon.toFixed(3)}°`
            : `ZOOM ${zoom.toFixed(2)}× · ${regions.length} REGIONS`}
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block cursor-crosshair select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setCursorCoords(null)}
          role="img"
          aria-label="Geographic scatter map of disease outbreak risk scores"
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

          {/* Horizontal latitude gridlines */}
          {latTicks.map((lat, i) => {
            const y = toY(lat);
            return (
              <g key={`lat-${i}`}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={pad.left + innerW}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {lat.toFixed(2)}°N
                </text>
              </g>
            );
          })}

          {/* Vertical longitude gridlines */}
          {lonTicks.map((lon, i) => {
            const x = toX(lon);
            return (
              <g key={`lon-${i}`}>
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
                  {lon.toFixed(2)}°E
                </text>
              </g>
            );
          })}

          {/* Axis labels */}
          <text
            x={pad.left + innerW / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Longitude (Decimal Degrees)
          </text>
          <text
            x={16}
            y={pad.top + innerH / 2}
            textAnchor="middle"
            transform={`rotate(-90 16 ${pad.top + innerH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Latitude (Decimal Degrees)
          </text>

          {/* Subtle transect polyline linking ordered regions */}
          {regions.length > 1 && (
            <polyline
              fill="none"
              stroke="#cbd5e1"
              strokeWidth={1.25}
              strokeDasharray="4 4"
              points={regions
                .map((r) => `${toX(r.lon).toFixed(1)},${toY(r.lat).toFixed(1)}`)
                .join(" ")}
            />
          )}

          {/* Region risk points */}
          {regions.map((region) => {
            const cx = toX(region.lon);
            const cy = toY(region.lat);
            const radius = getRadius(region.cases);
            const fill = getRiskColor(region.risk_score);
            const isSelected = selectedRegion?.region_id === region.region_id;

            return (
              <g
                key={region.region_id}
                onClick={() => onSelectRegion(region.region_id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius + 6}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={1.5}
                    strokeDasharray="3 2"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill={fill}
                  fillOpacity={0.22}
                  stroke={fill}
                  strokeWidth={2}
                />
                <circle cx={cx} cy={cy} r={3.5} fill={fill} />
                <text
                  x={cx + radius + 6}
                  y={cy - 2}
                  className="fill-slate-900 text-[11px] font-semibold font-mono"
                >
                  R{region.region_id}
                </text>
                <text
                  x={cx + radius + 6}
                  y={cy + 11}
                  className="fill-slate-600 text-[10px] font-mono"
                >
                  {region.risk_score.toFixed(2)} ({region.risk_level})
                </text>
              </g>
            );
          })}
        </svg>

        {/* Legend bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 inline-block" />
              Low Risk (&lt; 0.35)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
              Moderate Risk (0.35 – 0.64)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 inline-block" />
              High Risk (≥ 0.65)
            </span>
          </div>
          <span className="font-mono tabular-nums text-slate-500">
            Target threshold: cases &gt; {casesMean.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Selected region telemetry strip */}
      {selectedRegion && (
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-4 p-4 bg-white border border-slate-200 rounded-lg">
          <div>
            <div className="text-[11px] text-slate-500">Selected Region</div>
            <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
              Region {selectedRegion.region_id}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Coordinates</div>
            <div className="text-sm font-medium font-mono tabular-nums text-slate-800 mt-1">
              {selectedRegion.lat.toFixed(2)}, {selectedRegion.lon.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Env Index (NDVI)</div>
            <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
              {selectedRegion.env_index.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Reported Cases</div>
            <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
              {selectedRegion.cases}
              <span className="text-xs font-normal text-slate-500 ml-1">
                ({selectedRegion.above_mean ? "> mean" : "≤ mean"})
              </span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Risk Score</div>
            <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
              {selectedRegion.risk_score.toFixed(3)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Classification</div>
            <div
              className={`text-sm font-semibold mt-1 ${getRiskTextClass(selectedRegion.risk_level)}`}
            >
              {selectedRegion.risk_level} Risk
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
