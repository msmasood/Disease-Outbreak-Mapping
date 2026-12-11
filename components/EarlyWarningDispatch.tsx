"use client";

import React, { useMemo, useState } from "react";
import { Copy, Check, Download, Send, CheckCircle2 } from "lucide-react";
import type { RiskPipelineOutput } from "@/lib/risk-pipeline";
import type { EpidemiologicalScenario } from "@/lib/scenarios";

type DispatchSubTab = "planner" | "export";

interface EarlyWarningDispatchProps {
  result: RiskPipelineOutput;
  scenario: EpidemiologicalScenario;
  activeSubTab: DispatchSubTab;
  onChangeSubTab: (tab: DispatchSubTab) => void;
  onDownloadGeoJson: () => void;
}

function getActionForPathogen(pathogen: EpidemiologicalScenario["pathogen"]) {
  if (pathogen === "Cholera") {
    return "Deploy mobile WASH chlorination unit & oral cholera vaccine ring";
  }
  if (pathogen === "Dengue") {
    return "Initiate peri-urban Aedes fogging & stagnant container abatement";
  }
  if (pathogen === "Malaria") {
    return "Dispatch IRS indoor residual spraying & rapid diagnostic test surge";
  }
  return "Activate district vector abatement & sentinel clinic triage surge";
}

export default function EarlyWarningDispatch({
  result,
  scenario,
  activeSubTab,
  onChangeSubTab,
  onDownloadGeoJson,
}: EarlyWarningDispatchProps) {
  const [cutoff, setCutoff] = useState(0.55);
  const [dispatchedIds, setDispatchedIds] = useState<number[]>([]);
  const [copiedJson, setCopiedJson] = useState(false);

  const geojsonString = useMemo(
    () => JSON.stringify(result.geojson, null, 2),
    [result.geojson]
  );

  const prioritizedRegions = useMemo(() => {
    return [...result.regions].sort((a, b) => b.risk_score - a.risk_score);
  }, [result.regions]);

  const alertRegions = useMemo(
    () => prioritizedRegions.filter((r) => r.risk_score >= cutoff),
    [prioritizedRegions, cutoff]
  );

  const exposedPopulation = alertRegions.length * scenario.populationPerRegion;

  const toggleDispatch = (regionId: number) => {
    setDispatchedIds((prev) =>
      prev.includes(regionId)
        ? prev.filter((id) => id !== regionId)
        : [...prev, regionId]
    );
  };

  const handleCopyGeoJson = async () => {
    try {
      await navigator.clipboard.writeText(geojsonString);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleDownloadCsv = () => {
    const header =
      "region_id,lat,lon,env_index,cases,above_mean,risk_score,risk_level\n";
    const rows = result.regions
      .map(
        (r) =>
          `${r.region_id},${r.lat},${r.lon},${r.env_index},${r.cases},${r.above_mean},${r.risk_score},${r.risk_level}`
      )
      .join("\n");
    const blob = new Blob([header + rows], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${scenario.id}_risk_predictions.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => onChangeSubTab("planner")}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activeSubTab === "planner"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            5A. Intervention Dispatch Planner
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab("export")}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activeSubTab === "export"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            5B. GeoJSON &amp; REST Export
          </button>
        </div>

        <span className="text-xs font-mono tabular-nums text-slate-500">
          {alertRegions.length} / {result.regions.length} districts above{" "}
          {cutoff.toFixed(2)} alert threshold
        </span>
      </div>

      {activeSubTab === "planner" ? (
        <div className="space-y-5">
          {/* Threshold Simulator & Population Exposure Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="ews-cutoff-slider"
                  className="font-medium text-slate-700"
                >
                  Early Warning Dispatch Cutoff
                </label>
                <span className="font-mono tabular-nums font-semibold text-rose-700">
                  ≥ {cutoff.toFixed(2)}
                </span>
              </div>
              <input
                id="ews-cutoff-slider"
                type="range"
                min={0.35}
                max={0.85}
                step={0.05}
                value={cutoff}
                onChange={(e) => setCutoff(Number(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>0.35 Sensitive</span>
                <span>0.60 Balanced</span>
                <span>0.85 Strict</span>
              </div>
            </div>

            <div className="border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-4">
              <div className="text-xs text-slate-500">
                Flagged Population Coverage
              </div>
              <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {(exposedPopulation / 1000000).toFixed(2)}M
              </div>
              <div className="text-[11px] text-slate-500">
                {alertRegions.length} districts · {scenario.optimalLagWeeks}-wk
                intervention window
              </div>
            </div>

            <div className="border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-4">
              <div className="text-xs text-slate-500">Field Teams Dispatched</div>
              <div className="text-2xl font-mono font-semibold tabular-nums text-teal-700 mt-0.5">
                {dispatchedIds.filter((id) =>
                  alertRegions.some((r) => r.region_id === id)
                ).length}{" "}
                <span className="text-sm font-normal text-slate-500">
                  / {alertRegions.length}
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Protocol: {scenario.pathogen} response playbook
              </div>
            </div>
          </div>

          {/* Prioritized Dispatch Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-3">Region</th>
                  <th className="py-2.5 px-3">Risk Score</th>
                  <th className="py-2.5 px-3">Alert Tier</th>
                  <th className="py-2.5 px-3">Recommended Field Protocol</th>
                  <th className="py-2.5 px-3 text-right">Dispatch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {prioritizedRegions.map((row) => {
                  const isAlert = row.risk_score >= cutoff;
                  const isDispatched = dispatchedIds.includes(row.region_id);
                  return (
                    <tr
                      key={row.region_id}
                      className={isAlert ? "bg-rose-50/30" : "bg-white"}
                    >
                      <td className="py-3 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        Region {row.region_id}
                        <div className="text-[11px] font-normal text-slate-500">
                          {row.lat.toFixed(2)}°, {row.lon.toFixed(2)}°
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums font-semibold text-slate-900">
                        {row.risk_score.toFixed(3)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            isAlert ? "text-rose-700" : "text-teal-700"
                          }`}
                        >
                          {isAlert ? "Immediate Dispatch" : "Routine Monitor"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {isAlert
                          ? getActionForPathogen(scenario.pathogen)
                          : "Continue 5-day Sentinel-2 & clinic registry sync"}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        {isAlert ? (
                          <button
                            type="button"
                            onClick={() => toggleDispatch(row.region_id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                              isDispatched
                                ? "bg-teal-700 text-white hover:bg-teal-800"
                                : "bg-slate-900 text-white hover:bg-slate-800"
                            }`}
                          >
                            {isDispatched ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Dispatched
                              </>
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5" />
                                Queue Team
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-slate-400 font-mono">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                RFC 7946 GeoJSON FeatureCollection &amp; Prediction Exports
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ready for QGIS, ArcGIS, Leaflet, Mapbox, or downstream health
                early-warning systems
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyGeoJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
              >
                {copiedJson ? (
                  <Check className="w-3.5 h-3.5 text-teal-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedJson ? "Copied" : "Copy GeoJSON"}
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={onDownloadGeoJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download GeoJSON
              </button>
            </div>
          </div>

          <pre className="p-4 bg-[#070B14] text-slate-100 rounded-lg overflow-x-auto text-xs font-mono leading-relaxed max-h-[360px]">
            <code>{geojsonString}</code>
          </pre>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="text-xs font-semibold text-slate-900">
              Self-Hosted REST Endpoint (Zero Environment Variables Required)
            </div>
            <pre className="p-3 bg-white border border-slate-200 rounded text-[11px] font-mono text-slate-700 overflow-x-auto">
              <code>{`curl -X POST /api/risk-mapping \\
  -H "Content-Type: application/json" \\
  -d '{"nEstimators": ${result.summary.nEstimators}, "randomState": ${result.summary.randomState}}'`}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
