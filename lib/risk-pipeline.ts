export interface HealthRow {
  region_id: number;
  lat: number;
  lon: number;
  cases: number;
}

export interface EnvRow {
  region_id: number;
  env_index: number;
  lat: number;
  lon: number;
}

export interface RiskRegionResult {
  region_id: number;
  lat: number;
  lon: number;
  cases: number;
  env_index: number;
  above_mean: boolean;
  risk_score: number;
  predicted_high_risk: boolean;
  risk_level: "Low" | "Moderate" | "High";
}

export interface GeoJsonFeature {
  type: "Feature";
  properties: {
    region_id: number;
    risk_score: number;
  };
  geometry: {
    type: "Point";
    coordinates: [number, number];
  };
}

export interface RiskGeoJson {
  type: "FeatureCollection";
  features: GeoJsonFeature[];
}

export interface CurvePoint {
  env_index: number;
  risk_score: number;
}

export interface ConfusionMatrix {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface ModelSummary {
  regionCount: number;
  healthRowCount: number;
  envRowCount: number;
  unmatchedRegionIds: number[];
  casesMean: number;
  casesMin: number;
  casesMax: number;
  highRiskCount: number;
  meanRiskScore: number;
  trainingAccuracy: number;
  precision: number;
  recall: number;
  brierScore: number;
  confusionMatrix: ConfusionMatrix;
  envMin: number;
  envMax: number;
  nEstimators: number;
  randomState: number;
  maxDepth: number | null;
  primarySplitThreshold: number | null;
}

export interface RiskPipelineOutput {
  regions: RiskRegionResult[];
  summary: ModelSummary;
  decisionCurve: CurvePoint[];
  geojson: RiskGeoJson;
  healthCsv: string;
  envCsv: string;
}

export interface PipelineOptions {
  nEstimators?: number;
  randomState?: number;
  maxDepth?: number | null;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface TreeNode {
  isLeaf: boolean;
  prob: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

function giniImpurity(labels: number[]): number {
  if (labels.length === 0) return 0;
  let ones = 0;
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] === 1) ones++;
  }
  const p1 = ones / labels.length;
  const p0 = 1 - p1;
  return 1 - p1 * p1 - p0 * p0;
}

function buildDecisionTree(
  xs: number[],
  ys: number[],
  depth: number,
  maxDepth: number | null,
  rootThresholds: number[]
): TreeNode {
  const n = ys.length;
  let ones = 0;
  for (let i = 0; i < n; i++) {
    if (ys[i] === 1) ones++;
  }
  const prob = n > 0 ? ones / n : 0;

  if (
    n < 2 ||
    ones === 0 ||
    ones === n ||
    (maxDepth !== null && depth >= maxDepth)
  ) {
    return { isLeaf: true, prob };
  }

  const uniqueSorted = Array.from(new Set(xs)).sort((a, b) => a - b);
  if (uniqueSorted.length < 2) {
    return { isLeaf: true, prob };
  }

  const parentGini = giniImpurity(ys);
  let bestGain = 0;
  let bestThreshold: number | null = null;

  for (let i = 0; i < uniqueSorted.length - 1; i++) {
    const threshold = (uniqueSorted[i] + uniqueSorted[i + 1]) / 2;
    const leftY: number[] = [];
    const rightY: number[] = [];
    for (let j = 0; j < n; j++) {
      if (xs[j] <= threshold) {
        leftY.push(ys[j]);
      } else {
        rightY.push(ys[j]);
      }
    }
    if (leftY.length === 0 || rightY.length === 0) continue;

    const weightedGini =
      (leftY.length / n) * giniImpurity(leftY) +
      (rightY.length / n) * giniImpurity(rightY);
    const gain = parentGini - weightedGini;
    if (gain > bestGain) {
      bestGain = gain;
      bestThreshold = threshold;
    }
  }

  if (bestThreshold === null || bestGain <= 1e-12) {
    return { isLeaf: true, prob };
  }

  if (depth === 0) {
    rootThresholds.push(bestThreshold);
  }

  const leftX: number[] = [];
  const leftY: number[] = [];
  const rightX: number[] = [];
  const rightY: number[] = [];
  for (let i = 0; i < n; i++) {
    if (xs[i] <= bestThreshold) {
      leftX.push(xs[i]);
      leftY.push(ys[i]);
    } else {
      rightX.push(xs[i]);
      rightY.push(ys[i]);
    }
  }

  return {
    isLeaf: false,
    prob,
    threshold: bestThreshold,
    left: buildDecisionTree(leftX, leftY, depth + 1, maxDepth, rootThresholds),
    right: buildDecisionTree(
      rightX,
      rightY,
      depth + 1,
      maxDepth,
      rootThresholds
    ),
  };
}

function predictTreeProba(node: TreeNode, x: number): number {
  if (node.isLeaf || node.threshold === undefined) {
    return node.prob;
  }
  if (x <= node.threshold) {
    return node.left ? predictTreeProba(node.left, x) : node.prob;
  }
  return node.right ? predictTreeProba(node.right, x) : node.prob;
}

class RandomForest1D {
  private trees: TreeNode[] = [];
  public rootThresholds: number[] = [];

  constructor(
    private nEstimators: number,
    private randomState: number,
    private maxDepth: number | null
  ) {}

  fit(xs: number[], ys: number[]): void {
    const rand = mulberry32(this.randomState);
    const n = xs.length;
    this.trees = [];
    this.rootThresholds = [];

    for (let t = 0; t < this.nEstimators; t++) {
      const sampleX: number[] = [];
      const sampleY: number[] = [];
      for (let i = 0; i < n; i++) {
        const idx = Math.floor(rand() * n);
        sampleX.push(xs[idx]);
        sampleY.push(ys[idx]);
      }
      const tree = buildDecisionTree(
        sampleX,
        sampleY,
        0,
        this.maxDepth,
        this.rootThresholds
      );
      this.trees.push(tree);
    }
  }

  predictProba(x: number): number {
    if (this.trees.length === 0) return 0;
    let sum = 0;
    for (let i = 0; i < this.trees.length; i++) {
      sum += predictTreeProba(this.trees[i], x);
    }
    return sum / this.trees.length;
  }
}

function parseCsvRecords(csvText: string): Record<string, string>[] {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    throw new Error("CSV must include a header row and at least one data row.");
  }

  const headers = lines[0].split(",").map((h) => h.trim());
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim());
    if (cols.length !== headers.length) {
      throw new Error(
        `CSV row ${i + 1} has ${cols.length} columns; expected ${headers.length}.`
      );
    }
    const record: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      record[headers[j]] = cols[j];
    }
    rows.push(record);
  }
  return rows;
}

function parseNumber(
  val: string | undefined,
  field: string,
  rowIndex: number
): number {
  const num = Number(val);
  if (val === undefined || val === "" || !Number.isFinite(num)) {
    throw new Error(
      `Invalid numeric value for "${field}" on row ${rowIndex + 2}.`
    );
  }
  return num;
}

export function parseHealthCsv(csvText: string): HealthRow[] {
  const records = parseCsvRecords(csvText);
  return records.map((rec, idx) => ({
    region_id: parseNumber(rec.region_id, "region_id", idx),
    lat: parseNumber(rec.lat, "lat", idx),
    lon: parseNumber(rec.lon, "lon", idx),
    cases: parseNumber(rec.cases, "cases", idx),
  }));
}

export function parseEnvCsv(csvText: string): EnvRow[] {
  const records = parseCsvRecords(csvText);
  return records.map((rec, idx) => ({
    region_id: parseNumber(rec.region_id, "region_id", idx),
    env_index: parseNumber(rec.env_index, "env_index", idx),
    lat: parseNumber(rec.lat, "lat", idx),
    lon: parseNumber(rec.lon, "lon", idx),
  }));
}

export function computePearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom < 1e-12) return 0;
  return Number((num / denom).toFixed(3));
}

function classifyRiskLevel(score: number): "Low" | "Moderate" | "High" {
  if (score >= 0.65) return "High";
  if (score >= 0.35) return "Moderate";
  return "Low";
}

export function runRiskMappingPipeline(
  healthCsv: string,
  envCsv: string,
  options: PipelineOptions = {}
): RiskPipelineOutput {
  const nEstimators = Math.max(
    1,
    Math.min(200, Math.round(options.nEstimators ?? 10))
  );
  const randomState = Number.isFinite(options.randomState)
    ? Math.round(options.randomState as number)
    : 0;
  const maxDepth =
    options.maxDepth === null || options.maxDepth === undefined
      ? null
      : Math.max(1, Math.min(20, Math.round(options.maxDepth)));

  const healthRows = parseHealthCsv(healthCsv);
  const envRows = parseEnvCsv(envCsv);

  const envByRegion = new Map<number, EnvRow>();
  for (const row of envRows) {
    envByRegion.set(row.region_id, row);
  }
  const healthByRegion = new Map<number, HealthRow>();
  for (const row of healthRows) {
    healthByRegion.set(row.region_id, row);
  }

  const unmatchedSet = new Set<number>();
  for (const h of healthRows) {
    if (!envByRegion.has(h.region_id)) unmatchedSet.add(h.region_id);
  }
  for (const e of envRows) {
    if (!healthByRegion.has(e.region_id)) unmatchedSet.add(e.region_id);
  }

  const joined = healthRows
    .filter((h) => envByRegion.has(h.region_id))
    .map((h) => {
      const e = envByRegion.get(h.region_id)!;
      return {
        region_id: h.region_id,
        lat: h.lat,
        lon: h.lon,
        cases: h.cases,
        env_index: e.env_index,
      };
    });

  if (joined.length < 2) {
    throw new Error(
      "At least 2 matching region_id records are required across health and environmental CSVs."
    );
  }

  const casesMean =
    joined.reduce((acc, r) => acc + r.cases, 0) / joined.length;
  const xs = joined.map((r) => r.env_index);
  const ys = joined.map((r) => (r.cases > casesMean ? 1 : 0));

  const clf = new RandomForest1D(nEstimators, randomState, maxDepth);
  clf.fit(xs, ys);

  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let brierSum = 0;

  const regions: RiskRegionResult[] = joined.map((row, idx) => {
    const score = Number(clf.predictProba(row.env_index).toFixed(4));
    const predictedHigh = score >= 0.5;
    const actualHigh = ys[idx] === 1;
    brierSum += (score - ys[idx]) * (score - ys[idx]);

    if (predictedHigh && actualHigh) tp++;
    else if (predictedHigh && !actualHigh) fp++;
    else if (!predictedHigh && !actualHigh) tn++;
    else fn++;

    return {
      ...row,
      above_mean: actualHigh,
      risk_score: score,
      predicted_high_risk: predictedHigh,
      risk_level: classifyRiskLevel(score),
    };
  });

  const envValues = joined.map((r) => r.env_index);
  const envMin = Math.min(...envValues);
  const envMax = Math.max(...envValues);
  const pad = Math.max(0.1, (envMax - envMin) * 0.15);
  const curveStart = Math.max(0, envMin - pad);
  const curveEnd = envMax + pad;
  const steps = 60;
  const decisionCurve: CurvePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const envVal = curveStart + ((curveEnd - curveStart) * i) / steps;
    decisionCurve.push({
      env_index: Number(envVal.toFixed(4)),
      risk_score: Number(clf.predictProba(envVal).toFixed(4)),
    });
  }

  const geojson: RiskGeoJson = {
    type: "FeatureCollection",
    features: regions.map((r) => ({
      type: "Feature",
      properties: {
        region_id: r.region_id,
        risk_score: r.risk_score,
      },
      geometry: {
        type: "Point",
        coordinates: [r.lon, r.lat],
      },
    })),
  };

  const primarySplitThreshold =
    clf.rootThresholds.length > 0
      ? Number(
          (
            clf.rootThresholds.reduce((a, b) => a + b, 0) /
            clf.rootThresholds.length
          ).toFixed(3)
        )
      : null;

  const caseValues = joined.map((r) => r.cases);
  const precision = tp + fp > 0 ? tp / (tp + fp) : 1;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 1;

  const summary: ModelSummary = {
    regionCount: regions.length,
    healthRowCount: healthRows.length,
    envRowCount: envRows.length,
    unmatchedRegionIds: Array.from(unmatchedSet),
    casesMean: Number(casesMean.toFixed(2)),
    casesMin: Math.min(...caseValues),
    casesMax: Math.max(...caseValues),
    highRiskCount: regions.filter((r) => r.predicted_high_risk).length,
    meanRiskScore: Number(
      (
        regions.reduce((acc, r) => acc + r.risk_score, 0) / regions.length
      ).toFixed(3)
    ),
    trainingAccuracy: Number(((tp + tn) / regions.length).toFixed(3)),
    precision: Number(precision.toFixed(3)),
    recall: Number(recall.toFixed(3)),
    brierScore: Number((brierSum / regions.length).toFixed(4)),
    confusionMatrix: { tp, fp, tn, fn },
    envMin,
    envMax,
    nEstimators,
    randomState,
    maxDepth,
    primarySplitThreshold,
  };

  return {
    regions,
    summary,
    decisionCurve,
    geojson,
    healthCsv,
    envCsv,
  };
}
