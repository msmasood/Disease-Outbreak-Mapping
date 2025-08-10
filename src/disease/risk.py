import pandas as pd, geopandas as gpd, numpy as np, json, os
from sklearn.ensemble import RandomForestClassifier
def build_and_map_risk(health_csv, env_csv, out_dir='outputs'):
    dfh = pd.read_csv(health_csv)
    dfe = pd.read_csv(env_csv)
    # simple join on region id
    df = dfh.merge(dfe, on='region_id')
    X = df[['env_index']].values
    y = (df['cases']>df['cases'].mean()).astype(int)
    clf = RandomForestClassifier(n_estimators=10, random_state=0)
    clf.fit(X,y)
    df['risk_score'] = clf.predict_proba(X)[:,1]
    # write geojson (mock regions)
    features = []
    for i,row in df.iterrows():
        features.append({'type':'Feature','properties':{'region_id':row.region_id,'risk_score':float(row.risk_score)},'geometry':{'type':'Point','coordinates':[row.lon,row.lat]}})
    gj = {'type':'FeatureCollection','features':features}
    with open(os.path.join(out_dir,'risk_map.geojson'),'w',encoding='utf-8') as f:
        json.dump(gj,f,indent=2)
