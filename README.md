# Disease-Outbreak-Mapping

**Satellite & Clinical Geospatial Outbreak Risk Intelligence**  
Concept by [Saqib Masood](https://saqibmasood.com) · All rights reserved by [VisionTact](https://visiontact.com).

## Overview
Disease-Outbreak-Mapping integrates multispectral Earth observation indicators (Sentinel-2 NDVI/NDWI, NASA MODIS Land Surface Temperature, and CHIRPS/GPM IMERG precipitation grids) with regional health surveillance CSVs to train seeded Random Forest classifiers and export RFC 7946 GeoJSON outbreak risk maps.

## Architecture & Demo Modules
- **Landing Page (`/`)**: Interactive Three.js 3D Orbital Earth globe with switchable NDVI, Thermal LST, Precipitation, and Composite Risk layers, Earth-to-Clinic architecture, Pathogen Vector Matrix, GEO-optimized FAQ, Schema.org JSON-LD `@graph`, `robots.ts`, `sitemap.ts`, and `public/llms.txt`.
- **Interactive Demo Studio (`/demo`)**:
  1. **Orbital Risk Observatory**: 3D Orbital Earth Globe & WGS 84 Spatial Risk Projection.
  2. **Satellite & Health Data Ingestion**: Editable/uploadable CSV feeds & Inner-Join Integrity Audit.
  3. **Spatiotemporal Lag Lab**: 0–4 week Pearson lag correlation explorer & Pathogen Habitat Matrix.
  4. **Random Forest Model Studio**: Hyperparameter tuning (`n_estimators`, `random_state`, `max_depth`), confusion matrix, Brier score, and probability response curve.
  5. **Early Warning & GeoJSON Export**: Alert cutoff simulator, field response dispatcher, and one-click RFC 7946 GeoJSON / CSV export via `/api/risk-mapping`.

## Hostinger & Node.js 22 Deployment (Zero Env Vars Required)
No external API keys, databases, or `.env` variables are required.

```bash
npm install
npm run build
npm run start
```
