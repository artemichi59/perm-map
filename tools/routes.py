"""Bake public railway and tram route geometry from the local OSM extract.
All schedules and vehicle assignments in the explorer are illustrative.
"""
from geo import *
from city import split,segments,zipped,flat
from collections import Counter,defaultdict
import osmium as osm
import heapq
W={i:(t,p) for i,t,p in records('ways') if t.get('railway') in ('rail','tram') and t.get('construction') is None}
P={i:(t,p) for i,t,p in records('points')}
B={b[5]:j for j,b in enumerate(load(RAW/'catalog.json')['br'])}
# Passenger ring, two pairs of through lines and the northeastern branch.
through={19191701:'Западная линия',19193040:'Восточная линия',2326665:'Южная линия',8382151:'Западная линия',
         17987361:'Пермское центральное кольцо',17987362:'Пермское центральное кольцо',17826822:'Пермь II',17826823:'Дивья'}
relations={}
class Scan(osm.SimpleHandler):
    def relation(self,r):
        if r.tags.get('route')!='tram' and r.id not in through:return
        ways=[m.ref for m in r.members if m.type=='w' and m.ref in W]
        stops=[m.ref for m in r.members if m.type=='n' and m.role.startswith('stop') and m.ref in P]
        relations[r.id]=(dict(r.tags),ways,stops)
Scan().apply_file(str(RAW/'perm.osm.pbf'))
def point(i,s):return tuple(W[i][1].coords[s])[:2]
def direction(i,j):
    return min((math.dist(point(i,a),point(j,b)),a,b) for a in (-1,0) for b in (0,-1))
def orient(ids):
    if len(ids)<2:return ids
    r=[]
    for k,i in enumerate(ids):
        if W[i][0].get('railway')=='tram':direct=W[i][0].get('oneway')!='-1'
        elif k+1<len(ids) and direction(i,ids[k+1])[0]<.1:direct=direction(i,ids[k+1])[1]==-1
        elif k:direct=direction(ids[k-1],i)[2]==0
        else:direct=True
        r.append(i if direct else -i)
    return r
def start(i):return point(abs(i),0 if i>0 else -1)
def end(i):return point(abs(i),-1 if i>0 else 0)
arc=defaultdict(list)
for i,(t,p) in W.items():
    if t.get('tunnel')=='yes':continue
    if t.get('oneway')!='-1':arc[start(i)].append(i)
    if t.get('oneway')!='yes':arc[start(-i)].append(-i)
def via(u,v):
    if end(u)==start(v):return []
    queue=[(0,u,[])]
    seen=set()
    while queue:
        d,i,tail=heapq.heappop(queue)
        if d>5700:break
        if end(i)==start(v):return tail
        if i in seen:continue
        seen.add(i)
        for j in arc[end(i)]:
            if abs(i)==abs(j) or j==-v or W[abs(j)][0]['railway']!=W[abs(i)][0]['railway']:continue
            heapq.heappush(queue,(d+W[abs(j)][1].length,j,tail+[j]))
    return None
routes=[]
for id,(t,ids,stops) in relations.items():
    rail=id in through
    seq=orient(ids)
    links=[]
    for i,j in zip(seq,seq[1:]):
        links.append(i)
        if end(i)!=start(j):
            add=via(i,j)
            print(id,'gap',i,j,round(math.dist(end(i),start(j))),len(add or []))
            if add:links.extend(add)
    links.append(seq[-1])
    routes.append((id,links,stops,t))
    print(id,t.get('ref'),*[tuple(round(a) for a in p) for p in (start(links[0]),end(links[-1]))],round(sum(W[abs(i)][1].length for i in links)))
# At the fairground the two loops merge into an interior node of a way.
# Split the actual junctions before routing instead of drawing a chord.
def cut(i,at,left,right):
    t,g=W.pop(i)
    co=list(g.coords)
    k=co.index(at)
    W[left]=(t,shp.LineString(co[:k+1]))
    W[right]=(t,shp.LineString(co[k:]))
    arc[co[0]].remove(i)
    arc[co[0]].append(left)
    arc[co[k]].append(right)
    for id,ids,_,_ in routes:
        if i in ids:
            k=ids.index(i);ids[k:k+1]=[left,right]
cut(26131773,end(810226635),3000000100,3000000101)
cut(1484379082,point(3000000101,-1),3000000102,3000000103)


def short(s):
    for a,b in [('Микрорайон ',''),('Станция ',''),('Улица ', 'ул. '),('АО «Инкар»','Инкар'),('Школа № 107','Школа №107')]:
        s=s.replace(a,b)
    return s
def assemble(ids):
    line=[];bi=[]
    for i in ids:
        g=W[abs(i)][1]
        if not BBOX.contains(g):g=g.intersection(BBOX)
        for l in segments(g):
            p=[]
            for part in split(l.simplify(.12).coords):
                for a,b in part:
                    j=(round(a*10),round(b*10))
                    if not p or j!=p[-1]:p.append(j)
            if i<0:p.reverse()
            if len(p)<2:continue
            if line and line[-1]!=p[0]:
                if math.dist(line[-1],p[0])>3:
                    raise ValueError(('gap in mapped line',line[-1],p[0],i))
                p[0]=line[-1]
            if not line:line.append(p[0])
            if abs(i) in B:bi.append([len(line)-1,len(p)-1,B[abs(i)]])
            line.extend(p[1:])
    return line,bi

def dist(p):return shp.LineString(p).length*.1 if len(p)>1 else 0
out=[]
for id,links,stops,t in routes:
    train=id in through
    variant=t.get('ref')
    loop=id in (17987361,17987362)
    if not train and any(r[1]==variant for r in out):continue
    if not train:
        other=next(r for r in routes if r[0]!=id and r[-1].get('ref')==variant)
        ida,ids,stop2,b=other
        j=via(links[-1],ids[0])
        k=via(ids[-1],links[0])
        if j is None or k is None:raise RuntimeError('no valid return loop '+variant)
        points,bi=assemble(links+j+ids+k)
        turn=dist(assemble(links+j)[0])
        stops+=stop2
        loop=True
        to=[short(t.get('to','')),short(b.get('to',''))]
    else:
        points,bi=assemble(links)
        turn=0
        variant='ПЦК' if loop else 'ЭП' if id in (17826822,17826823) else 'ГР'
        to=[through[id]]
    guide=shp.LineString(points)
    if loop:assert points[0]==points[-1]
    halt=[]
    if variant!='ГР':
        for i in stops:
            tag,p=P[i];pt=shp.Point(p[0]*10,p[1]*10)
            if pt.distance(guide)>244:continue
            d=guide.project(pt)*.1
            if loop and abs(d-dist(points))<5:d=0
            if any(abs(d-u)<8 for u,_ in halt):continue
            stop=tag.get('name','')
            if not stop:continue
            halt.append([round(d,1),short(stop)])
        halt.sort()
    # Delta encoding also keeps long co-linear stretches compact in the bundle.
    a=np.array(points,dtype=np.int32)
    a[1:]=a[1:]-a[:-1]
    print('line',variant,id,len(points),len(halt),round(turn),round(dist(points)),halt[:1],halt[-1:])
    out.append([id,variant,to,round(turn,1),loop,a.flatten().tolist(),bi,halt])
dst=ROOT/'src/rail-lines.js'
dst.write_text('// OpenStreetMap route relations and projected stops. Generated with tools/routes.py.\nexport default "'+zipped(out,9)+'"\n',encoding='utf8')
print('Wrote',len(out),'lines in',dst.stat().st_size,'bytes')
