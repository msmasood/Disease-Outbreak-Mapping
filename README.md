# Disease Outbreak Risk Mapping

**Overview**
Demo showing how to combine environmental raster indicators (NDVI-like) and sample health case CSV to produce a risk map using a simple RandomForest model and GeoPandas for outputs.

## Quickstart
```bash
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python src/run_risk_mapping.py
jupyter notebook notebooks/risk_mapping.ipynb
```
