"""Select unused storage tracks. Never stage vehicles on running routes."""
from geo import *
from collections import Counter
import base64, zlib, random, subprocess
sizes=orjson.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {stock} from './src/rail-spec.js'; console.log(JSON.stringify(stock))"]))
lines=orjson.loads(zlib.decompress(base64.b64decode((ROOT/'src/rail-lines.js').read_text(encoding='utf8').split('"')[1])))
live=shp.STRtree([shp.LineString(np.array(p).reshape(-1,2).cumsum(0)*.1) for *_,p,spans,stops in lines])
tracks=[];blocks=[]
for i,t,g in records('ways'):
    if t.get('railway') in ('tram','rail') and g.geom_type=='LineString':tracks.append((i,t,g))
    if t.get('highway') and not t.get('bridge') and not t.get('tunnel'):
        r={'footway':1.2,'steps':1,'path':.8,'track':2,'service':2.4,'residential':3.3}.get(t['highway'],6)
        blocks.append(g.buffer(r+.45,quad_segs=2))
    if t.get('railway')=='platform':blocks.append(g.buffer(2))
    if t.get('barrier') in ('fence','wall'):blocks.append(g)
for i,t,g in records('areas'):
    if t.get('building') or t.get('railway')=='platform':blocks.append(g)
for i,t,xy in records('points'):
    if t.get('railway') in ('level_crossing','crossing','switch'):blocks.append(shp.Point(xy).buffer(6))
obstacles=shp.STRtree(blocks)
allTracks=shp.STRtree([g for i,t,g in tracks])
depots=[(-3912,-240,'shed'),(-3414,-714,'cars'),(-4722,-320,'tram'),(-2155,2562,'tram'),
        (7043,-9316,'shed'),(-3096,-721,'cars'),(-7448,-3996,'yard'),(-12317,-5222,'kurya')]
used=Counter();zones=Counter();out=[];parked=[]
counts=Counter()
def depot(g):
    candidates=[(g.distance(shp.Point(x,z)),k) for x,z,k in depots]
    d,k=min(candidates)
    return k if d<195 else ''
def order(item):
    j,(i,t,g)=item
    return (not depot(g),-g.length,i)
for j,(i,t,line) in sorted(enumerate(tracks),key=order):
    tram=t['railway']=='tram'
    service=t.get('service')
    zone=depot(line)
    if t.get('bridge') or t.get('tunnel') or line.length<30 or not BBOX.covers(line):continue
    if tram:
        if service!='yard' or zone!='tram':continue
    elif service not in ('yard','siding') and not(zone and service=='spur'):continue
    if not zone and len(allTracks.query(line.interpolate(.5,normalized=True),predicate='dwithin',distance=45))<4:continue
    r=random.Random(i)
    if not zone and r.random()>.385:continue
    if zone=='tram' and r.random()>.66:continue
    width=1.32 if tram else 1.78
    # Extract straight intervals bounded by switches, buildings and road crossings.
    margin=4 if tram else 11
    points=line.interpolate(np.arange(margin,line.length-margin,2.))
    if len(points)<5:continue
    bad=np.zeros(len(points),dtype=bool)
    for tree,radius in [(obstacles,width+.45),(allTracks,width+(1.37 if tram else 1.79)),(live,width+2.26)]:
        u,v=tree.query(points,predicate='dwithin',distance=radius)
        bad[u[v!=j] if tree is allTracks else u]=True
    free=np.diff(np.r_[0,(~bad).astype(int),0])
    opts=[(2*(b-a-1),2*a+margin) for a,b in zip(*[np.where(free==k)[0] for k in [1,-1]])]
    for L,start in sorted(opts,reverse=True):
        if L<19:continue
        if tram:
            tags=['5865','middle','reverse'] if L>37 and r.random()<.36 else [r.choice(['061','061','452'])]
        elif (zone=='cars' or zone=='kurya' and zones[zone]==2) and L>81:
            tags=['express']+['coach']*(3 if L>130 else 2 if L>105 else 1)+['rear']
        elif zone=='shed' or L<52:
            tags=['loco','booster'] if L>36 else [r.choice(['tank','gondola'])]
        else:
            tags=['loco','booster'] if L>130 and r.random()<.4 else []
            for _ in range(r.randint(1,3)):
                tags.extend([r.choice(['tank','gondola','container','gondola'])]*r.randint(3,7))
            tags=tags[:r.randint(6,14)]
            while tags and sum(sizes[k][0]+.87 for k in tags)>L-3:tags.pop()
            if len(tags)<3:continue
        gap=.8 if tram else .46 if 'express' in tags else .86
        total=sum(sizes[k][0]+gap for k in tags)-gap
        if total>L-1: continue
        # Bias the station sidings towards the platforms, stagger neighbouring ends.
        d0=start+(L-total)*r.uniform(.12,.88)
        if zone=='kurya':
            d0=max(start+1,min(start+L-total-1,line.project(shp.Point(-12317,-5222))-total*r.uniform(-.7,1.6)))
        mid=line.interpolate(d0+total/2)
        cell=(int(mid.x//342),int(mid.y//342))
        if used[cell]>=(32 if zone else 22):continue
        a=line.interpolate(d0);b=line.interpolate(d0+total)
        chord=shp.LineString([a,b])
        if chord.length<total-.24 or max(chord.distance(line.interpolate(d0+u)) for u in np.linspace(0,total,15))>.37:continue
        if any(chord.distance(old)<3.85 for old in parked):continue
        if len(obstacles.query(chord,predicate='dwithin',distance=width+.19)) or len(live.query(chord,predicate='dwithin',distance=width+2.16)):continue
        if r.random()<.5:a,b=b,a
        out.append([i,round(a.x,2),round(a.y,2),round(b.x,2),round(b.y,2),tags])
        parked.append(chord)
        counts.update(tags);used[cell]+=len(tags);zones[zone]+=1
        break
print(len(out),sum(counts.values()),counts,zones)
(ROOT/'src/sidings.js').write_text('// OSM way, endpoints of a straight storage interval, consist. Generated by tools/sidings.py.\nexport default '+orjson.dumps(out).decode()+'\n',encoding='utf8')
