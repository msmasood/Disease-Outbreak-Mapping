import { promises as fs } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { runRiskMappingPipeline } from "@/lib/risk-pipeline";

async function loadSampleCsvs(): Promise<{ healthCsv: string; envCsv: string }> {
  const dataDir = path.join(process.cwd(), "data");
  const [healthCsv, envCsv] = await Promise.all([
    fs.readFile(path.join(dataDir, "sample_health.csv"), "utf-8"),
    fs.readFile(path.join(dataDir, "sample_env.csv"), "utf-8"),
  ]);
  return { healthCsv: healthCsv.trim(), envCsv: envCsv.trim() };
}

export async function GET() {
  try {
    const { healthCsv, envCsv } = await loadSampleCsvs();
    const result = runRiskMappingPipeline(healthCsv, envCsv, {
      nEstimators: 10,
      randomState: 0,
      maxDepth: null,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to run risk mapping.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const defaults = await loadSampleCsvs();

    const healthCsv =
      typeof body?.healthCsv === "string" && body.healthCsv.trim().length > 0
        ? body.healthCsv.trim()
        : defaults.healthCsv;
    const envCsv =
      typeof body?.envCsv === "string" && body.envCsv.trim().length > 0
        ? body.envCsv.trim()
        : defaults.envCsv;

    const nEstimators =
      typeof body?.nEstimators === "number" ? body.nEstimators : 10;
    const randomState =
      typeof body?.randomState === "number" ? body.randomState : 0;
    const maxDepth =
      body?.maxDepth === null || body?.maxDepth === undefined
        ? null
        : typeof body?.maxDepth === "number"
          ? body.maxDepth
          : null;

    const result = runRiskMappingPipeline(healthCsv, envCsv, {
      nEstimators,
      randomState,
      maxDepth,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid input data.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
