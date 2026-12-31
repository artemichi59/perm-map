"""Identify OSM raceway ways in both packed city layers without repacking the city."""
from city import records, split, flat, segments, BBOX
from pathlib import Path
import json

def key(p):
    return ','.join(map(str, (p[0], p[1], p[-2], p[-1], len(p))))

paths, overview = {}, {}
for i,t,g in records('ways'):
    if t.get("highway") != "raceway" or not BBOX.intersects(g):
        continue
    dirt = t.get('surface') in ('dirt','ground','unpaved') or 'motor' in t.get('sport','')
    style = 2 if dirt else 1
    for line in segments(g.intersection(BBOX) if not BBOX.contains(g) else g):
        line = line.simplify(.12)
        if line.length > 14:
            overview[key(flat(line.simplify(5).coords,1))] = style
        coords = list(line.coords)
        if t.get('oneway') == '-1':
            coords.reverse()
        for part in split(coords):
            paths[key(flat(part))] = style
js = '// OSM highway=raceway. Generated with tools/raceway-index.py. 1 paved or unspecified, 2 dirt.\n'
for name, entries in [('circuits',paths),('overview',overview)]:
    js += 'export const '+name+'='+json.dumps(entries,indent=2)+'\n'
js += """
// Raw points are in decimetres for cells, metres for the atlas. Match before scaling.
export function circuitKind(p,large=false){
  const style=(large?overview:circuits)[p[0]+','+p[1]+','+p.at(-2)+','+p.at(-1)+','+p.length]
  return style?style+17:3
}
"""
(Path(__file__).resolve().parents[1]/'src/raceway-index.js').write_text(js, encoding='utf8')
print(len(paths), 'track sections,', len(overview), 'overview lines')
