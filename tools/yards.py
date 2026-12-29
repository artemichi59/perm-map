"""Derive candidate *frontages*, never legal parcel boundaries, from house rows.
Do the spatial joins once at build time rather than in the rendering workers."""
from geo import *
from collections import defaultdict

def street_code(t,k):
    if k not in (2,3,4):return 0
    unpaved=t.get('surface') in ('gravel','fine_gravel','unsealed','ground','compacted','dirt','earth','unpaved','sand','grass','mud','pebblestone')
    living=t.get('highway')=='living_street'
    return int(unpaved)+2*int(t.get('sidewalk')=='no' or living and t.get('sidewalk') not in ('left','right','yes','both'))+4*int(living)

def frontages(cells):
    ways=[];roads=[];barriers=[];houses=[];polys=[]
    for c in cells.values():
        for b in c['b']:
            if b[1]==15 or len(b[5])<6:continue
            polys.append(shp.Polygon(np.array(b[5]).reshape(-1,2)*.1))
            if b[1]==1 and b[2]<=2 and polys[-1].area<378:houses.append((b,polys[-1]))
        for w in c['w']:
            if w[2]&6:continue
            k=w[0]
            if k not in (1,2,3,4,5,6,7,8,9,10,11):continue
            line=shp.LineString(np.array(w[4]).reshape(-1,2)*.1)
            if line.length<1:continue
            if k in (2,3,4) and (k==3 or len(w)>6 and w[6]&1) and line.length>6:
                ways.append((w,line))
            elif k<=8:roads.append(line)
            if k in (9,10,11):barriers.append(line)
    if not ways:return 0
    streets=shp.STRtree([s[1] for s in ways])
    obstacles=shp.STRtree(polys+roads)
    actual=shp.STRtree(barriers)
    rows=defaultdict(list)
    for b,p in houses:
        c=p.centroid
        j=streets.nearest(c)
        road,g=ways[j]
        if road[3]=='Ирбитская улица' and -12205<c.x<-11889:continue
        if c.distance(g)>32:continue
        s=g.project(c)
        if s<1.8 or s>g.length-1.8 or p.distance(g)<road[1]*.05+3.15:continue
        a=g.interpolate(s-.5);v=g.interpolate(s+.5)
        sign=1 if (v.x-a.x)*(c.y-a.y)>(v.y-a.y)*(c.x-a.x) else -1
        rows[j,sign].append((s,b[0],p.distance(g)))
    n=0
    for (j,side),lst in rows.items():
        w,g=ways[j]
        if len(lst)==1 and len(w)==6:continue
        if len(w)==6:w.append(0)
        w[6]|=8 # fitted residential verge
        lst.sort()
        for i,(s,bid,dist) in enumerate(lst):
            a=max(1.4,s-15.2,(lst[i-1][0]+s)*.5 if i>0 else 0)
            b=min(g.length-1.4,s+15.2,(lst[i+1][0]+s)*.5 if i+1<len(lst) else g.length)
            if b-a<6:continue
            y=side*min(dist-1.15,w[1]*.05+4.32)
            def offset(u):
                x,z=g.interpolate(u).coords[0]
                p=g.interpolate(max(0,u-.6));q=g.interpolate(min(g.length,u+.6))
                d=p.distance(q) or 1
                return (x-y*(q.y-p.y)/d,z+y*(q.x-p.x)/d)
            p,q=offset(a),offset(b)
            l=shp.LineString([p,q])
            if l.length>34 or l.length<4.5 or l.distance(g)<w[1]*.05+2.31: continue
            if len(actual.query(l,predicate='dwithin',distance=2.2)):continue
            if len(obstacles.query(l,predicate='dwithin',distance=.54)):continue
            # Reject frontage lines across a junction or the parallel road.
            if any(k!=j and l.distance(ways[k][1])<ways[k][0][1]*.05+1.1 for k in streets.query(l,predicate='dwithin',distance=8)):continue
            x,z=l.centroid.coords[0]
            c=cells.get((math.floor(x/T),math.floor(z/T)))
            if not c:continue
            c['w'].append([9,2,0,0,[round(v*10) for v in (*p,*q)],-1,16+bid%6,bid,side])
            n+=1
    return n
