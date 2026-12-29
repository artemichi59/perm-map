"""Recover service lanes, canopy axes and pump islands from the local OSM extract."""
from geo import *
from shapely.affinity import rotate, translate

def rectangle(p):
    q=list(p.minimum_rotated_rectangle.exterior.coords)
    a,b,c=q[:3]
    w,d=math.dist(a,b),math.dist(b,c)
    if d>w:a,b=b,c;w,d=d,w
    return [(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2,w,d,math.atan2(b[1]-a[1],b[0]-a[0])%math.pi]

def footprint(x,z,w,d,a):
    return translate(rotate(shp.box(-w/2,-d/2,w/2,d/2),a,use_radians=True),x,z)
def fuel(t):return t.get('amenity')=='fuel' or t.get('building')=='fuel'
def canopy(t):return t.get('building') in ('roof','carport','canopy')
def small(t,p):
    return (t.get('building') in ('yes','retail','fuel','commercial') and
            t.get('building:levels','1') in ('0','1') and 14<p.area<650)
def compact(rect):return [round(k,4 if i==4 else 2) for i,k in enumerate(rect)]
def axis(a,angle):return abs(math.cos(angle-a))
def point(u,v):return (x+C*u-S*v,z+S*u+C*v)
def index(rows):return shp.STRtree([g for i,t,g in rows])
def around(q,rows,r):
    return sorted([rows[j] for j in q.query(pt,predicate='dwithin',distance=r)],
                  key=lambda b:(b[-1].distance(pt),b[0]))

areas=records('areas')
sites=[(i,t,shp.Point(*g)) for i,t,g in records('points') if fuel(t)]
sites += [(i,t,p) for i,t,p in areas if fuel(t)]
bs=[(i,t,g) for i,t,g in areas if t.get('building') and g.area>3]
ways=[(i,t,g) for i,t,g in records('ways') if t.get('highway') in (
    'service','living_street','residential','unclassified','primary','trunk','secondary','tertiary',
    'primary_link','secondary_link','trunk_link','motorway','motorway_link')]
bq=index(bs);wq=index(ways)
result=[]
used=set()
for site,t,p in sorted(sites,key=lambda e:(not bool(e[1].get('building')),e[0])):
    if site in (1497676599,1490430439) or not BBOX.contains(p.centroid):continue
    pt=p.centroid
    local=around(bq,bs,49)
    streets=around(wq,ways,70)
    lanes=[g for _,tags,g in streets if tags['highway']=='service']
    public=[g for _,tags,g in streets if tags['highway']!='service']
    service=shp.MultiLineString(lanes) if lanes else None
    # Include a lane through a building mapped as building=yes. These are
    # drive-through roofs. A freestanding shop normally has no through lane.
    def crosses(q):
        return service is not None and q.buffer(-.6).intersection(service).length>3
    cover=next((b for b in local if b[0] not in used and canopy(b[1]) and 25<b[2].area<1700 and b[2].distance(pt)<32),None)
    if not cover:
        cover=next((b for b in local if b[0] not in used and (small(*b[1:]) or b[0]==site)
                    and b[2].distance(pt)<6 and (crosses(b[2]) or b[2].area>270)),None)
    roofId=cover[0] if cover else 0
    def shopCandidate(b):
        i,t,g=b
        if i in used or i==roofId or canopy(t):return False
        if i==site or i==39672008:return True
        if t.get('name') and t.get('name')!='Маркет':return False
        if not small(t,g) or g.area>375 or crosses(g):return False
        if g.contains(pt):return True
        return (g.distance(cover[2] if cover else pt)<(15 if cover else 21)
                and (not public or g.distance(pt)<public[0].distance(pt)))
    kiosk=next((b for b in local if shopCandidate(b)),None)
    shopId=kiosk[0] if kiosk else 0
    shop=rectangle(kiosk[2]) if kiosk else []
    shopArea=kiosk[2] if shop else None
    x,z=pt.coords[0]
    if cover:
        x,z,w,d,a=rectangle(cover[2])
    elif p.area and not t.get('building'):
        x,z,w,d,a=rectangle(p)
        w=min(24,max(9,w));d=min(12,max(7,d))
    else:
        w,d=16,9.4
        a=shop[4] if shop else 0.
    if lanes and lanes[0].distance(pt)<26:
        lane=min(lanes,key=lambda q:q.distance(shp.Point(x,z)))
        s=lane.project(shp.Point(x,z))
        u1,v1=lane.interpolate(max(0,s-6)).coords[0]
        u2,v2=lane.interpolate(s+6).coords[0]
        heading=math.atan2(v2-v1,u2-u1)
        if not cover:
            if shop and shopArea.distance(pt)<4:
                x,z=lane.interpolate(s).coords[0]
            a=(heading+math.pi/2)%math.pi
        elif axis(a,heading)>.72 and w/d<1.94:
            w,d,a=d,w,(a+math.pi/2)%math.pi
    # If a lane is missing, leave the register against the short end.
    if site==1106833162:
        w,d=13.4,10.54
    C,S=math.cos(a),math.sin(a)
    barriers=[g for i,tags,g in local if i!=roofId]
    def clear(q,pad=.65):
        return (not any(g.distance(q)<pad for g in barriers)
                and not any(g.distance(q)<5.6 for g in public))
    if not roofId:
        def guesses():
            for dx,dz in [(0,0),(0,3),(0,-3),(4,0),(-4,0),(0,9),(0,-9),(9,0),(-9,0),(0,15),(0,-15)]:
                for wx in (w,10.2,7.7):
                    u,v=point(dx,dz)
                    if clear(footprint(u,v,wx,d,a)):yield u,v,wx
        guess=next(guesses(),None)
        if guess:x,z,w=guess
        else: w=0
    w=min(w,62);d=min(d,23)
    # Select offsets with a strip of clear asphalt to either side. Preserve
    # the centreline of curved entries along the entire length of each island.
    pumps=[]
    if w:
        limit=max(.6,w/2-1.28)
        count=max(1,min(6,round(w/6.65)))
        opts=[]
        for u in np.arange(-limit,limit+.01,.205):
            q=shp.LineString([point(u,-1.92),point(u,1.92)])
            gap=q.distance(service) if service is not None else 9.
            if not clear(q,1.12):continue
            score=min(gap,2.68)*5-abs(u)*.033
            opts.append((score,round(float(u),2),gap))
        for j in range(count):
            target=(j-(count-1)/2)*w/count
            choice=max(((score-abs(u-target)*.77,u,gap) for score,u,gap in opts
                        if all(abs(other-u)>4.81 for other in pumps)),default=None)
            if choice and (choice[2]>1.92 or (count==1 and choice[2]>1.63)):pumps.append(choice[1])
        if not pumps and opts and max(opts)[2]>1.51:pumps.append(max(opts)[1])
    if not pumps:
        if not shop:print('no fit',site);continue
        # Model the actual shop even in a tight lot.
        w=0
    if cover and not pumps:roofId=0
    if not shop and pumps:
        for u,v in [(w/2+3.99,0),(-w/2-3.99,0),(0,-d/2-7.2),(0,d/2+7.2)]:
            q=[*point(u,v),7.6,5.5,(a+math.pi/2)%math.pi if u else a]
            poly=footprint(*q)
            if clear(poly) and (service is None or poly.distance(service)>2.43):
                shop=q;shopArea=poly;break
    sign=[]
    if pumps:
        for side in [1,-1]:
            for frac in [-.48,.48,-.32,.32,.72,-.72]:
                u,v=point(w*frac,side*(d/2+5.1))
                q=shp.Point(u,v)
                if clear(q,2) and (service is None or q.distance(service)>3.7) and (not shop or q.distance(shopArea)>2.6):
                    rank=public[0].distance(q) if public else 2
                    sign.append((rank,[round(u,2),round(v,2)]))
    brand=t.get('brand') or t.get('name') or 'АЗС'
    brand=brand.upper().replace('ГАЗПРОМ НЕФТЬ','ГАЗПРОМНЕФТЬ')
    if len(brand)>17 or brand.startswith(('ООО ','ИП ')):brand='АЗС'
    result.append([brand,roofId,shopId,compact([x,z,w,d,a]),sorted(pumps),compact(shop),min(sign)[1] if sign else []])
    used.update([roofId,shopId])
file=ROOT/'src'/'fuel-sites.js'
file.write_text('// OSM contributors, ODbL. Generated with tools/fuel.py.\nexport const sites='+orjson.dumps(result).decode()+'\n',encoding='utf8')
print(len(result),'forecourts',sum(bool(s[4]) for s in result),'canopies',sum(len(s[4]) for s in result),'islands',sum(bool(s[5]) for s in result),'shops')
