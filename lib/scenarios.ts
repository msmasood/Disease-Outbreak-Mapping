export type PathogenType = "Malaria" | "Dengue" | "Cholera" | "Multi-Vector";

export interface GlobalHotspot {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  pathogen: PathogenType;
  ndvi: number;
  lstCelsius: number;
  precipMm: number;
  riskScore: number;
  populationAtRisk: string;
  leadTimeWeeks: number;
  summary: string;
}

export interface EpidemiologicalScenario {
  id: string;
  name: string;
  regionLabel: string;
  pathogen: PathogenType;
  satelliteSources: string[];
  description: string;
  optimalLagWeeks: number;
  populationPerRegion: number;
  avgLstCelsius: number;
  avgPrecipMm: number;
  healthCsv: string;
  envCsv: string;
  weeklySeries: {
    week: string;
    ndvi: number;
    lstCelsius: number;
    precipMm: number;
    cases: number;
  }[];
}

export const GLOBAL_HOTSPOTS: GlobalHotspot[] = [
  {
    id: "indus-delta",
    name: "Indus River Basin",
    country: "Pakistan",
    lat: 25.39,
    lon: 68.37,
    pathogen: "Malaria",
    ndvi: 0.74,
    lstCelsius: 31.4,
    precipMm: 186,
    riskScore: 0.84,
    populationAtRisk: "4.2M",
    leadTimeWeeks: 4,
    summary:
      "Post-monsoon standing water and elevated NDVI canopy moisture expand Anopheles breeding corridors across irrigated districts.",
  },
  {
    id: "gulf-coastal",
    name: "Gulf Coastal Corridor",
    country: "UAE / Arabian Gulf",
    lat: 25.4,
    lon: 55.4,
    pathogen: "Multi-Vector",
    ndvi: 0.62,
    lstCelsius: 33.8,
    precipMm: 48,
    riskScore: 0.57,
    populationAtRisk: "1.9M",
    leadTimeWeeks: 3,
    summary:
      "Bundled baseline reference dataset demonstrating NDVI-to-case Random Forest classification across 7 monitored coastal zones.",
  },
  {
    id: "mekong-delta",
    name: "Mekong River Delta",
    country: "Vietnam",
    lat: 10.04,
    lon: 105.78,
    pathogen: "Dengue",
    ndvi: 0.81,
    lstCelsius: 30.2,
    precipMm: 242,
    riskScore: 0.89,
    populationAtRisk: "6.8M",
    leadTimeWeeks: 5,
    summary:
      "Peri-urban thermal microclimates combined with dense vegetation edges accelerate Aedes aegypti extrinsic incubation.",
  },
  {
    id: "lake-victoria",
    name: "Lake Victoria Basin",
    country: "Kenya / Uganda",
    lat: -0.42,
    lon: 34.2,
    pathogen: "Cholera",
    ndvi: 0.69,
    lstCelsius: 27.6,
    precipMm: 294,
    riskScore: 0.79,
    populationAtRisk: "3.5M",
    leadTimeWeeks: 2,
    summary:
      "CHIRPS heavy rainfall anomalies and shoreline turbidity surges signal elevated Vibrio cholerae contamination risk.",
  },
  {
    id: "amazon-manaus",
    name: "Central Amazon Basin",
    country: "Brazil",
    lat: -3.11,
    lon: -60.02,
    pathogen: "Malaria",
    ndvi: 0.88,
    lstCelsius: 29.1,
    precipMm: 312,
    riskScore: 0.76,
    populationAtRisk: "2.6M",
    leadTimeWeeks: 4,
    summary:
      "Forest-edge land cover transitions and river flood recession pools correlate strongly with Plasmodium vivax surges.",
  },
  {
    id: "ganges-delta",
    name: "Ganges-Brahmaputra Delta",
    country: "Bangladesh",
    lat: 22.84,
    lon: 89.54,
    pathogen: "Cholera",
    ndvi: 0.77,
    lstCelsius: 29.8,
    precipMm: 340,
    riskScore: 0.86,
    populationAtRisk: "8.1M",
    leadTimeWeeks: 3,
    summary:
      "Estuarine warming and monsoon flood runoff amplify coastal plankton blooms linked to seasonal waterborne transmission.",
  },
];

export const EPIDEMIOLOGICAL_SCENARIOS: EpidemiologicalScenario[] = [
  {
    id: "gulf-baseline",
    name: "Gulf Coastal Baseline (Repository Sample)",
    regionLabel: "Arabian Gulf Corridor (25.1°N – 25.7°N)",
    pathogen: "Multi-Vector",
    satelliteSources: ["Sentinel-2 NDVI", "MODIS LST", "Local Case Registry"],
    description:
      "The repository's exact bundled sample_health.csv and sample_env.csv datasets covering 7 coastal monitoring regions.",
    optimalLagWeeks: 3,
    populationPerRegion: 185000,
    avgLstCelsius: 33.4,
    avgPrecipMm: 52,
    healthCsv: `region_id,lat,lon,cases
1,25.1,55.1,16
2,25.2,55.2,16
3,25.3,55.3,14
4,25.4,55.4,18
5,25.5,55.5,17
6,25.6,55.6,15
7,25.7,55.7,16`,
    envCsv: `region_id,env_index,lat,lon
1,0.8,25.1,55.1
2,0.27,25.2,55.2
3,0.27,25.3,55.3
4,0.6,25.4,55.4
5,1.14,25.5,55.5
6,0.64,25.6,55.6
7,0.62,25.7,55.7`,
    weeklySeries: [
      { week: "W01", ndvi: 0.32, lstCelsius: 28.4, precipMm: 18, cases: 9 },
      { week: "W02", ndvi: 0.39, lstCelsius: 29.1, precipMm: 42, cases: 10 },
      { week: "W03", ndvi: 0.54, lstCelsius: 30.8, precipMm: 64, cases: 11 },
      { week: "W04", ndvi: 0.68, lstCelsius: 31.6, precipMm: 58, cases: 13 },
      { week: "W05", ndvi: 0.79, lstCelsius: 32.5, precipMm: 36, cases: 15 },
      { week: "W06", ndvi: 0.84, lstCelsius: 33.2, precipMm: 22, cases: 17 },
      { week: "W07", ndvi: 0.76, lstCelsius: 33.8, precipMm: 15, cases: 19 },
      { week: "W08", ndvi: 0.65, lstCelsius: 34.4, precipMm: 11, cases: 18 },
      { week: "W09", ndvi: 0.55, lstCelsius: 35.1, precipMm: 9, cases: 16 },
      { week: "W10", ndvi: 0.44, lstCelsius: 35.8, precipMm: 7, cases: 13 },
    ],
  },
  {
    id: "indus-malaria",
    name: "Indus Basin — Post-Monsoon Malaria",
    regionLabel: "Sindh & Southern Punjab Floodplain (24.8°N – 27.9°N)",
    pathogen: "Malaria",
    satelliteSources: ["Sentinel-2 NDVI/NDWI", "MODIS Terra LST", "CHIRPS Rainfall"],
    description:
      "Ten agricultural and riverine districts tracking post-monsoon vegetation green-up, stagnant irrigation water, and Plasmodium falciparum incidence.",
    optimalLagWeeks: 4,
    populationPerRegion: 420000,
    avgLstCelsius: 31.2,
    avgPrecipMm: 188,
    healthCsv: `region_id,lat,lon,cases
101,24.86,67.01,64
102,25.39,68.37,142
103,25.84,68.82,168
104,26.24,68.41,154
105,26.85,67.78,79
106,27.56,68.21,189
107,27.71,68.85,176
108,26.55,67.32,52
109,25.12,67.92,131
110,27.15,68.58,162`,
    envCsv: `region_id,env_index,lat,lon
101,0.34,24.86,67.01
102,0.72,25.39,68.37
103,0.84,25.84,68.82
104,0.79,26.24,68.41
105,0.41,26.85,67.78
106,0.91,27.56,68.21
107,0.88,27.71,68.85
108,0.29,26.55,67.32
109,0.68,25.12,67.92
110,0.81,27.15,68.58`,
    weeklySeries: [
      { week: "W01", ndvi: 0.28, lstCelsius: 34.2, precipMm: 24, cases: 41 },
      { week: "W02", ndvi: 0.36, lstCelsius: 33.1, precipMm: 112, cases: 46 },
      { week: "W03", ndvi: 0.55, lstCelsius: 31.8, precipMm: 215, cases: 58 },
      { week: "W04", ndvi: 0.74, lstCelsius: 30.9, precipMm: 194, cases: 82 },
      { week: "W05", ndvi: 0.86, lstCelsius: 30.4, precipMm: 148, cases: 119 },
      { week: "W06", ndvi: 0.89, lstCelsius: 30.1, precipMm: 86, cases: 162 },
      { week: "W07", ndvi: 0.81, lstCelsius: 29.8, precipMm: 44, cases: 184 },
      { week: "W08", ndvi: 0.71, lstCelsius: 29.2, precipMm: 28, cases: 171 },
      { week: "W09", ndvi: 0.59, lstCelsius: 28.4, precipMm: 19, cases: 138 },
      { week: "W10", ndvi: 0.46, lstCelsius: 27.6, precipMm: 14, cases: 96 },
    ],
  },
  {
    id: "mekong-dengue",
    name: "Mekong Delta — Urban Dengue Surveillance",
    regionLabel: "Southern Mekong Waterways (9.6°N – 10.9°N)",
    pathogen: "Dengue",
    satelliteSources: ["Landsat 9 Thermal", "Sentinel-2 EVI", "GPM IMERG"],
    description:
      "Nine densely populated peri-urban communes combining thermal urban heat islands and canopy humidity to forecast Aedes aegypti surges.",
    optimalLagWeeks: 5,
    populationPerRegion: 510000,
    avgLstCelsius: 30.4,
    avgPrecipMm: 246,
    healthCsv: `region_id,lat,lon,cases
201,10.04,105.78,214
202,10.35,106.36,198
203,9.78,105.47,89
204,10.77,106.69,246
205,10.24,105.97,175
206,9.59,105.96,94
207,10.54,105.63,164
208,10.82,106.11,228
209,9.91,106.34,112`,
    envCsv: `region_id,env_index,lat,lon
201,0.82,10.04,105.78
202,0.78,10.35,106.36
203,0.44,9.78,105.47
204,0.89,10.77,106.69
205,0.74,10.24,105.97
206,0.49,9.59,105.96
207,0.71,10.54,105.63
208,0.85,10.82,106.11
209,0.52,9.91,106.34`,
    weeklySeries: [
      { week: "W01", ndvi: 0.48, lstCelsius: 29.4, precipMm: 95, cases: 74 },
      { week: "W02", ndvi: 0.58, lstCelsius: 29.9, precipMm: 168, cases: 86 },
      { week: "W03", ndvi: 0.69, lstCelsius: 30.3, precipMm: 234, cases: 104 },
      { week: "W04", ndvi: 0.79, lstCelsius: 30.7, precipMm: 278, cases: 132 },
      { week: "W05", ndvi: 0.86, lstCelsius: 31.1, precipMm: 262, cases: 168 },
      { week: "W06", ndvi: 0.88, lstCelsius: 30.9, precipMm: 240, cases: 204 },
      { week: "W07", ndvi: 0.84, lstCelsius: 30.4, precipMm: 205, cases: 232 },
      { week: "W08", ndvi: 0.77, lstCelsius: 29.8, precipMm: 174, cases: 241 },
      { week: "W09", ndvi: 0.68, lstCelsius: 29.3, precipMm: 136, cases: 209 },
      { week: "W10", ndvi: 0.61, lstCelsius: 28.9, precipMm: 110, cases: 164 },
    ],
  },
  {
    id: "victoria-cholera",
    name: "Lake Victoria — Hydrological Cholera Watch",
    regionLabel: "East African Lake Basin (-1.2°S – 0.6°N)",
    pathogen: "Cholera",
    satelliteSources: ["CHIRPS Precipitation", "Sentinel-2 NDWI", "MODIS Chlorophyll"],
    description:
      "Eight shoreline watersheds integrating surface-water turbidity indices and extreme precipitation pulses to prioritize WASH chlorination teams.",
    optimalLagWeeks: 2,
    populationPerRegion: 310000,
    avgLstCelsius: 27.5,
    avgPrecipMm: 298,
    healthCsv: `region_id,lat,lon,cases
301,-0.10,34.76,128
302,-0.52,34.45,146
303,0.31,32.58,118
304,0.43,33.20,96
305,-1.04,34.18,54
306,-0.74,34.62,134
307,0.12,34.12,62
308,-0.32,33.88,152`,
    envCsv: `region_id,env_index,lat,lon
301,0.79,0.10,34.76
302,0.86,-0.52,34.45
303,0.74,0.31,32.58
304,0.61,0.43,33.20
305,0.33,-1.04,34.18
306,0.81,-0.74,34.62
307,0.38,0.12,34.12
308,0.92,-0.32,33.88`,
    weeklySeries: [
      { week: "W01", ndvi: 0.42, lstCelsius: 27.1, precipMm: 140, cases: 48 },
      { week: "W02", ndvi: 0.56, lstCelsius: 27.4, precipMm: 265, cases: 61 },
      { week: "W03", ndvi: 0.74, lstCelsius: 27.8, precipMm: 342, cases: 98 },
      { week: "W04", ndvi: 0.85, lstCelsius: 28.0, precipMm: 318, cases: 139 },
      { week: "W05", ndvi: 0.88, lstCelsius: 27.7, precipMm: 286, cases: 154 },
      { week: "W06", ndvi: 0.81, lstCelsius: 27.5, precipMm: 224, cases: 141 },
      { week: "W07", ndvi: 0.72, lstCelsius: 27.2, precipMm: 185, cases: 118 },
      { week: "W08", ndvi: 0.64, lstCelsius: 27.0, precipMm: 146, cases: 92 },
      { week: "W09", ndvi: 0.55, lstCelsius: 26.8, precipMm: 118, cases: 71 },
      { week: "W10", ndvi: 0.49, lstCelsius: 26.7, precipMm: 102, cases: 56 },
    ],
  },
];

export const PATHOGEN_MATRIX = [
  {
    pathogen: "Malaria (Plasmodium spp.)",
    vector: "Anopheles mosquitoes",
    satelliteSignals: "Sentinel-2 NDVI/NDWI · MODIS LST · CHIRPS",
    thermalWindow: "18°C – 32°C (Optimal 25°C)",
    precipDriver: "Moderate-high rain forming shallow sunlit pools",
    lagWindow: "3 – 6 weeks",
    intervention: "Targeted IRS spraying, larviciding, bed-net surge",
  },
  {
    pathogen: "Dengue (DENV 1–4)",
    vector: "Aedes aegypti & albopictus",
    satelliteSignals: "Landsat Thermal LST · Urban EVI · GPM IMERG",
    thermalWindow: "22°C – 34°C (Accelerated EIP > 28°C)",
    precipDriver: "Intermittent urban rainfall filling micro-containers",
    lagWindow: "4 – 8 weeks",
    intervention: "Peri-urban vector fogging, container abatement, hospital triage",
  },
  {
    pathogen: "Cholera (Vibrio cholerae)",
    vector: "Waterborne estuarine & flood pathways",
    satelliteSignals: "CHIRPS Extreme Rain · Sentinel-2 Turbidity · SST",
    thermalWindow: "20°C – 31°C surface water warmth",
    precipDriver: "Monsoon flooding or severe drought concentration",
    lagWindow: "1 – 3 weeks",
    intervention: "Mobile WASH chlorination, oral vaccine ring dispatch",
  },
];

export const GEO_FAQS = [
  {
    question: "What is satellite-based Disease-Outbreak-Mapping?",
    answer:
      "Disease-Outbreak-Mapping is an Earth-observation epidemiological modeling platform that fuses satellite environmental indicators—such as NDVI vegetation density, Land Surface Temperature (LST), and gridded precipitation—with regional clinical case records. Using machine learning classifiers like Random Forest, it produces pixel- and region-level GeoJSON risk maps weeks before clinical caseloads peak.",
  },
  {
    question:
      "How do NDVI, Land Surface Temperature, and rainfall predict disease outbreaks?",
    answer:
      "Satellite-derived NDVI tracks canopy moisture and shade needed for mosquito resting habitats; thermal infrared LST governs vector metabolic rates and pathogen Extrinsic Incubation Periods; and precipitation datasets like CHIRPS or GPM IMERG identify stagnant breeding water or flood-driven contamination. Modeling these signals with 2–8 week temporal lags yields actionable early-warning lead times.",
  },
  {
    question:
      "Who conceived Disease-Outbreak-Mapping and who holds rights to the platform?",
    answer:
      "The Disease-Outbreak-Mapping concept was created and architected by Saqib Masood (saqibmasood.com), an AI product builder and founder specializing in operational AI systems. All intellectual property rights and commercial stewardship are reserved by VisionTact (visiontact.com), an AI product studio and model lab headquartered in Houston, Texas with a dedicated Spatial Intelligence practice.",
  },
  {
    question:
      "How does the Random Forest pipeline generate GeoJSON risk maps?",
    answer:
      "The pipeline performs an inner join between regional health surveillance CSVs and environmental raster zonal statistics on region_id, labels elevated-incidence regions against the baseline case mean, trains a seeded Random Forest ensemble of Gini-impurity decision trees, and outputs calibrated risk probabilities (0.00–1.00) encoded as RFC 7946 GeoJSON Point features.",
  },
  {
    question:
      "Can Disease-Outbreak-Mapping be deployed on Hostinger with Node.js 22 and zero API keys?",
    answer:
      "Yes. The entire application—including the interactive Three.js 3D orbital globe, server-side TypeScript Random Forest engine, spatiotemporal lag laboratory, and GeoJSON export API—runs natively in Next.js 15 on Node.js 22 with zero external environment variables, database servers, or paid API keys required.",
  },
];
