"""Shared local metric coordinates. X is east, Z south. Distances in metres."""
import sys, os, math
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT)
sys.path.insert(0,str(ROOT/'raw/deps'))
import numpy as np
import shapely as shp
import orjson
RAW = ROOT/'raw'
PUBLIC = ROOT/'public'
RAW.mkdir(exist_ok=True)
PUBLIC.mkdir(exist_ok=True)
LON = 56.23
LAT = 58.0
SX = 59133.0
SZ = 111378.0
X0, Z0, X1, Z1 = -28672, -23040, 28672, 18944
BBOX = shp.box(X0,Z0,X1,Z1)
T = 512
DX = X1-X0
DZ = Z1-Z0
def proj(lon,lat):
    return (lon-LON)*SX,(LAT-lat)*SZ
def ll(x,z):
    return LON+x/SX,LAT-z/SZ
def project(gs):
    return shp.transform(gs,lambda a:(a-[LON,LAT])*[SX,-SZ])
def polygons(g):
    if g.is_empty:
        return
    if g.geom_type=='Polygon':
        yield g
    elif hasattr(g,'geoms'):
        for geom in g.geoms:
            yield from polygons(geom)
def clean(g):
    return g if g.is_valid else g.buffer(0)
def save(path,d):
    Path(path).write_bytes(orjson.dumps(d,option=orjson.OPT_SERIALIZE_NUMPY))
def load(path):
    return orjson.loads(Path(path).read_bytes())
def records(kind):
    """Read a list of (original OSM id, tags, projected geometry). Relation ids are negative."""
    import pickle
    with open(RAW/(kind+'.pickle'),'rb') as f:
        return pickle.load(f)
def named(kind,query):
    import re
    for id,t,g in records(kind):
        if re.search(query,t.get('name',''),re.I):
            p=g.centroid
            print(id,round(p.x),round(p.y),t.get('name'),t.get('addr:street',''),t.get('addr:housenumber',''),t.get('building',''),t.get('building:levels',''),round(g.area))
