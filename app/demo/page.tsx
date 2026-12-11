import { Suspense } from "react";
import { promises as fs } from "fs";
import path from "path";
import type { Metadata } from "next";
import DemoPlatform from "@/components/DemoPlatform";
import { runRiskMappingPipeline } from "@/lib/risk-pipeline";

export const metadata: Metadata = {
  title: "Interactive Demo Studio — Disease-Outbreak-Mapping | VisionTact",
  description:
    "Explore the 5-module Disease-Outbreak-Mapping platform: 3D orbital globe, CSV ingestion, spatiotemporal lag analysis, Random Forest studio, and GeoJSON early-warning dispatch.",
};

export default async function DemoPage() {
  const dataDir = path.join(process.cwd(), "data");
  const [healthCsv, envCsv] = await Promise.all([
    fs.readFile(path.join(dataDir, "sample_health.csv"), "utf-8"),
    fs.readFile(path.join(dataDir, "sample_env.csv"), "utf-8"),
  ]);

  const initialData = runRiskMappingPipeline(healthCsv.trim(), envCsv.trim(), {
    nEstimators: 10,
    randomState: 0,
    maxDepth: null,
  });

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-600">
          Loading Disease-Outbreak-Mapping Studio...
        </div>
      }
    >
      <DemoPlatform initialData={initialData} />
    </Suspense>
  );
}
