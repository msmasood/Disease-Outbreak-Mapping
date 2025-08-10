import pandas as pd, geopandas as gpd, numpy as np, os
from disease.risk import build_and_map_risk
if __name__ == '__main__':
    os.makedirs('outputs', exist_ok=True)
    build_and_map_risk('data/sample_health.csv','data/sample_env.csv','outputs')
    print('Risk mapping complete. Check outputs/')