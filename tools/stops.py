"""Index the actual platform beside each tram stop_position in the Perm extract."""
from geo import *
import json
from collections import Counter
stops=[]
points=[]
platforms=[]
for i,t,p in records("points"):
    if t.get("railway")=="tram_stop":
        stops.append((t,shp.Point(p[:2])))
    elif t.get("tram")=="yes" and t.get("public_transport")=="platform":
        points.append((t,shp.Point(p[:2])))
for name in ["ways","areas"]:
    for i,t,g in records(name):
        if t.get("public_transport")=="platform" and t.get("tram")=="yes":
            platforms.append((t,g))
def match(t,p,collection,cutoff):
    a=[]
    for tags,geom in collection:
        dist=geom.distance(p)
        if dist>cutoff:continue
        if t.get('name') and tags.get('name') and tags['name']!=t['name']:continue
        a.append((dist,tags,geom))
    if a:return min(a,key=lambda r:r[0])[1:]
    return {},None
js={}
cnt=Counter()
for t,p in stops:
    tag,q=match(t,p,points,15)
    data,g=match(t,q if q is not None else p,platforms,4 if q is not None else 7.25)
    if q is None and g is not None:q=g.interpolate(.5,normalized=True) if g.geom_type=='LineString' else g.centroid
    bench=tag.get('bench',data.get('bench'))
    u=int(round(p.x*10));v=int(round(p.y*10))
    key=f'{u},{v}'
    js[key]=[round(q.x,2),round(q.y,2),-1 if bench=='no' else 1 if bench=='yes' else 0] if q is not None else []
    cnt[(q is not None,bench)]+=1
(ROOT/'src/tram-platforms.js').write_text('// OSM platform points and bench tags. Generated with tools/stops.py.\nexport default '+json.dumps(js,separators=(',',':'))+'\n')
print(len(js),cnt,js.get('1285,-13164'),js.get('1212,-13183'))
