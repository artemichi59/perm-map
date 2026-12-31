"""Build compressed 512 metre city cells and a compact address and map index."""
from geo import *
from yards import street_code,frontages
from terrain import iswater,UPPER,LOWER,cover
import zlib,base64,re,random,time
from collections import defaultdict,Counter
from scipy.spatial import cKDTree

t0=time.time()
def report(*msg):
    print(f'{time.time()-t0:5.1f}',*msg,flush=True)
def num(v,fallback=0):
    if not v:return fallback
    try:return float(v)
    except ValueError:
        m=re.match(r'(\d+(?:[.,]\d+)?)',str(v))
        return float(m[1].replace(',','.')) if m else fallback
def xy(p): return round(p.x),round(p.y)
def flat(coords,q=10,closed=False):
    a=list(coords)
    if closed and a[0]==a[-1]:a.pop()
    return [round(v*q) for pair in a for v in pair]
def rings(p,q=10):
    return [flat(p.exterior.coords,q,True),[flat(r.coords,q,True) for r in p.interiors] or 0]
def segments(g):
    if g.geom_type=='LineString':
        yield g
    elif hasattr(g,'geoms'):
        for w in g.geoms: yield from segments(w)
def split(path,limit=235):
    a=[path[0]]
    length=0
    for x,z in path[1:]:
        d=math.dist(a[-1],(x,z))
        while d+length>limit:
            u=(limit-length)/d
            pt=(a[-1][0]+(x-a[-1][0])*u,a[-1][1]+(z-a[-1][1])*u)
            if length<limit-.01:a.append(pt)
            if len(a)>=2:yield a
            a=[pt];length=0;d=math.dist(pt,(x,z))
        if d>.01:a.append((x,z));length+=d
    if len(a)>=2:yield a
def zipped(v,level=6):
    raw=orjson.dumps(v,option=orjson.OPT_SERIALIZE_NUMPY)
    return base64.b64encode(zlib.compress(raw,level)).decode()
def text(t,key='name'):
    return ' '.join(t.get(key,'').split())[:140]
def way_info(t):
    k=t.get('highway')
    rail=t.get('railway')
    barrier=t.get('barrier')
    one=t.get('oneway','no') in ('1','yes','-1','true')
    lanes=min(8,int(num(t.get('lanes'))))
    w=num(t.get('width'))
    kind,default=0,0
    if t.get('area')=='yes' or t.get('building'):return
    if rail in ('tram','rail','narrow_gauge'):
        kind,default=(8 if rail=='tram' else 7),2.9
    elif k in ('motorway','trunk','primary','trunk_link','primary_link'):
        if not lanes:lanes=(1 if k.endswith('_link') else 2 if one else 4)
        kind,default=1,lanes*3.5+.6
    elif k in ('secondary','tertiary','unclassified','secondary_link','tertiary_link','motorway_link'):
        if not lanes:lanes=1 if one or k.endswith('_link') else 2
        kind,default=2,lanes*3.35+.65
    # Keep the packed format stable. raceway-index.py separates courses in both map layers.
    elif k in ('residential','living_street','road','raceway'):
        if not lanes:lanes=1 if one else 2
        kind,default=3,5.8 if k!='living_street' else 4.7
    elif k=='service':
        kind,default=4,4 if t.get('service')!='driveway' else 3.1
    elif k in ('footway','cycleway','steps','pedestrian','platform') or rail=='platform':
        kind,default=(14,5.5) if k=='pedestrian' else (5,2.25 if k!='steps' else 1.7)
    elif k in ('path','track','bridleway'):
        kind,default=6,3.9 if k=='track' else 1.3
    elif t.get('waterway') in ('river','stream','ditch','canal','drain') and not t.get('name') in ('Кама','Чусовая','Сылва'):
        kind,default=12,5.3 if t['waterway']=='river' else 1.9
    elif barrier in ('fence','wall','hedge','guard_rail','retaining_wall'):
        kind,default={'hedge':11,'wall':10,'retaining_wall':10}.get(barrier,9),.2
    elif t.get('aeroway') in ('runway','taxiway'):kind,default=13,45 if t.get('aeroway')=='runway' else 16
    elif t.get('power')=='line':kind,default=15,2
    elif t.get('man_made')=='pier':kind,default=16,3
    if not kind:return
    if not .35<=w<=max(20,default*2):w=default
    if kind<5 and w<2.4:w=default
    if kind in (4,5) and t.get('surface') in ('ground','dirt','unpaved','fine_gravel','sand'):kind=6
    bridge=bool(t.get('bridge') and t.get('bridge') not in ('no','construction','abandoned'))
    tunnel=t.get('tunnel') in ('yes','culvert','building_passage')
    return kind,round(w*10),int(one)+int(bridge)*2+int(tunnel)*4+lanes*8
def surface(t):
    if iswater(t):return 1
    if t.get('amenity')=='parking' and t.get('parking') not in ('underground','multi-storey'):return 2
    if t.get('highway')=='pedestrian' or t.get('place')=='square' or t.get('area:highway') or t.get('railway')=='platform':return 3
    if t.get('leisure') in ('pitch','ice_rink'):return 4
    if t.get('leisure') in ('playground','fitness_station'):return 5
    if t.get('leisure')=='track':return 6
    if t.get('natural') in ('sand','beach'):return 7
    if t.get('landuse')=='flowerbed':return 8
    if t.get('landuse')=='grass':return 9
    if t.get('amenity')=='fountain':return 13
    if t.get('landuse')=='cemetery':return 14
    if t.get('man_made')=='pier':return 15
    if t.get('aeroway') in ('apron','runway','taxiway'):return 16
    return {1:10,2:11,4:12,6:17}.get(cover(t))
def node_info(t):
    h=t.get('highway');a=t.get('amenity');r=t.get('railway')
    if h=='street_lamp':return 1
    if h=='crossing':return 2
    if h=='traffic_signals':return 3
    if h=='bus_stop' or r=='tram_stop':return 4
    if a=='bench':return 5
    if t.get('natural')=='tree':return 6
    if t.get('man_made') in ('tower','mast','water_tower'):return 7
    if t.get('man_made')=='chimney':return 8
    if t.get('historic') in ('monument','memorial') or t.get('tourism')=='artwork':return 9
    if t.get('power')=='tower':return 10
    if t.get('barrier')=='bollard':return 11
    if t.get('man_made') in ('crane',):return 12
    if a in ('waste_disposal','waste_basket'):return 13
    if a=='fountain':return 14
    if t.get('man_made')=='flagpole':return 15
def poi_info(t):
    if t.get('place') in ('suburb','neighbourhood','quarter','city_district','town','village','hamlet'):return 1
    if t.get('tourism') in ('museum','attraction','artwork','viewpoint','gallery') or t.get('historic'):return 2
    if t.get('leisure') or t.get('place')=='square':return 3
    if t.get('railway') in ('station','halt','tram_stop') or t.get('aeroway')=='aerodrome' or t.get('highway')=='bus_stop':return 4
    if t.get('amenity') in ('theatre','cinema','school','college','hospital','place_of_worship','library','townhall','university','arts_centre','community_centre','fountain'):return 5
    if t.get('shop') or t.get('amenity') in ('cafe','restaurant','pharmacy','fast_food','bar','pub','marketplace'):return 6
    if t.get('natural') or t.get('waterway'):return 7
    if t.get('building') or t.get('amenity') or t.get('landuse') or t.get('tourism'):return 8
def address(t):
    num=text(t,'addr:housenumber')
    street=text(t,'addr:street') or text(t,'addr:place')
    return (street,num) if num and street else None
# Model identifiers for custom architecture. Their footprint data still participate in navigation.
LANDMARKS={45897469:24,45959721:12,26235773:19,25347372:22,112591444:15,138261705:11,80629002:8,
 24223153:8,24268029:16,123312401:12,78630738:17,1131075531:13,1101463435:9,-13347535:11,1462752706:10,627998159:1}
def building_info(i,t,p,industrial,nearest):
    a=p.area
    use=t.get('building') or t.get('building:part') or 'yes'
    year=int(num(t.get('start_date')));year=year if 1500<year<2100 else 0
    mat=t.get('building:material','')
    n=max(0,min(55,round(num(t.get('building:levels')))))
    h=min(195,num(t.get('height')))
    rng=random.Random(i)
    name=text(t)
    known=bool(n or h)
    if h>3 and not n:n=max(1,round(h/3.25))
    if use in ('roof','carport','porch','entrance','canopy','terrace') or t.get('building:part')=='roof':
        kind=15
    elif use in ('church','chapel','cathedral','mosque','temple','synagogue','monastery') or t.get('amenity')=='place_of_worship':kind=10
    elif t.get('man_made') in ('storage_tank','silo') or use in ('storage_tank','silo'):kind=11
    elif use in ('garage','garages','parking'):kind=13
    elif use in ('shed','hut','service','ruins','greenhouse','barn','stable','farm_auxiliary','transformer_tower','outbuilding','toilets') or (a<35 and not n):kind=0
    elif use in ('warehouse','industrial','hangar','factory','manufacture','cowshed') or (industrial and use=='yes' and n<4 and not address(t)):kind=8 if a>145 else 0
    elif use in ('school','university','kindergarten','hospital','college','public','train_station','civic') or t.get('amenity') in ('kindergarten','school','university','hospital','college'):
        kind=14 if 0<year<1960 else 12
    elif use in ('supermarket','retail','shop','kiosk','mall') or (t.get('shop') and n<3):kind=9
    elif use in ('commercial','office','hotel','business') and not 0<year<1965:kind=7 if a>500 else 9
    elif a>4500 and n<3 and use not in ('residential','apartments'):kind=8 if not name else 9
    elif (use in ('house','detached','bungalow','semidetached_house','cabin','farm','dacha') and n<4 and a<540) or (a<236 and n<3 and use!='apartments'):
        kind=1 if a>=45 or address(t) else 0
    else:
        if not n:
            if a<360:n=2 if rng.random()<.7 else 3
            elif industrial:n=2
            else:
                near=nearest(p)
                if near and (a>500 or use=='apartments'):n=max(2,min(17,near))
                elif a<600:n=rng.choice([2,3,4,5])
                else:n=rng.choice([3,5,5,5,9])
        if 0<year<1919 or mat=='plaster' and n<5:kind=5
        elif 0<year<1958:kind=14 if n>2 else 5
        elif n>=14 or year>=2003:kind=6
        elif n>=8:kind=4
        elif n>=4:kind=3 if mat not in ('brick','bricks') and rng.random()<.65 else 2
        elif not year and math.hypot(p.centroid.x-650,p.centroid.y+1400)<1550:kind=5 if rng.random()<.76 else 2
        else:kind=2
    if not n:
        n={1:1+int(a>116 and rng.random()<.55),7:3 if a<1800 else 5,8:1,9:1+int(a>800),10:2,12:2+int(a>1000),14:3}.get(kind,1)
    if h<=1:
        h={0:3.1,1:3.05*n+.6,2:n*3.08+1.0,3:n*2.91+1.25,4:n*2.97+1.5,5:3.87*n+1,6:3.16*n+1.7,7:3.78*n+.8,8:max(n*3.7,6 if a<600 else 9 if a<2000 else 12),9:n*4.12+.5,10:7 if a<90 else 12,11:rng.choice([5.5,8,11]),12:3.65*n+1,13:3.1*n,14:3.68*n+1.2,15:3.55}[kind]
    h=LANDMARKS.get(i,h)
    roof=t.get('roof:shape','')
    if roof=='flat':style=0
    elif roof in ('gabled','half-hipped','gable'):style=1
    elif roof in ('hipped','mansard','pyramidal'):style=2
    elif kind in (1,5,14) or (kind==2 and (n<=4 or year and year<1970)):style=1 if kind==1 and rng.random()<.65 else 2
    elif kind==0 and a>28 and rng.random()>.5:style=1
    else:style=0
    return kind,n,round(h*10),style,year,known

def build():
    a=records('areas');ways=records('ways');ns=records('points')
    report('Loaded',len(a),len(ways),len(ns))
    buildings=[];surface_list=[];industrial=[]
    districts=[];place=[];streets=defaultdict(list);water=[];wood=[];roads=[];bridges=[]
    for i,t,g in a:
        if i==-1084793: boundary=g
        if i in range(-1268699,-1268691) and t.get('admin_level')=='9':
            districts.append((t['name'],g))
        if 'building' in t or t.get('man_made') in ('storage_tank','silo'):
            if t.get('location')=='underground' or t.get('building') in ('no','demolished'):continue
            for p in polygons(clean(g)):
                if p.area>3:buildings.append((i,t,p))
        else:
            typ=surface(t)
            if typ:surface_list.append((typ,i,t,clean(g)))
            if typ==11:industrial.append(g)
        if t.get('name') and (k:=poi_info(t)):
            x,z=xy(g.centroid)
            if X0<x<X1 and Z0<z<Z1:place.append([text(t),x,z,k,i])
    assert len(districts)==7
    shp.prepare(boundary)
    cells=defaultdict(lambda:dict(b=[],s=[],w=[],n=[]))
    addr=[];counts=Counter();inside=Counter()
    def cell(x,z):return cells[math.floor(x/T),math.floor(z/T)]
    apts=[(p.centroid.x,p.centroid.y,int(t['building:levels'])) for i,t,p in buildings
       if t.get('building:levels','').isdigit() and t.get('building') not in ('industrial','retail','warehouse','commercial') and 2<=int(t['building:levels'])<=30 and p.area>450]
    pts=np.array(apts)
    kd=cKDTree(pts[:,:2])
    def nearest(g):
        d,index=kd.query(g.centroid.coords[0],k=3)
        return int(np.median(pts[index,2])) if d[1]<245 else 0
    tree=shp.STRtree(industrial)
    buildings=sorted(buildings,key=lambda b:b[0])
    assigned=set()
    report('Building footprints',len(buildings))
    for i,t,p in buildings:
        c=p.centroid;x,z=xy(c)
        if not (X0<x<X1 and Z0<z<Z1):continue
        ind=len(tree.query(c,predicate='within'))!=0
        kind,n,h,style,y,known=building_info(i,t,p,ind,nearest)
        if known:counts['tagged']+=1
        counts['buildings']+=1
        if shp.contains_xy(boundary,x,z):
            inside['buildings']+=1
            if known:inside['tagged']+=1
            if address(t):inside['addressed']+=1
        p=shp.orient_polygons(p.simplify(.13))
        shape,holes=rings(p)
        if len(shape)<6:continue
        ad=address(t)
        if ad and i not in assigned:
            addr.append([ad[0],ad[1],x,z,i])
            assigned.add(i)
        b=[i,kind,n,h,style,shape,holes,text(t) or 0,', '.join(ad) if ad else 0,y]
        if kind in (1,2,3,4,5,6,7,9,12,14) and (t.get('building:material') or t.get('roof:shape') or t.get('roof:colour')):
            b.append([t.get('building:material') or 0,t.get('roof:shape') or 0,t.get('roof:colour') or 0])
        cell(x,z)['b'].append(b)
    report('Classified',counts,'inside Perm',inside)
    for kind,i,t,g in surface_list:
        if g.is_empty:continue
        if kind in (1,12,17) and g.area>6500:
            for p in polygons(shp.clip_by_rect(g,X0,Z0,X1,Z1)):
                if p.area<5500: continue
                simple=p.simplify(7 if kind==1 else 17)
                if kind==1:water.append(rings(simple,1))
                else:wood.append(rings(simple,1))
        # Continuous polygons are clipped per cell so forests and water have no radius limit.
        if kind in (10,11,12,17) and g.area<50:continue
        extra=185 if i in UPPER else 0 if i in LOWER else -300 if kind==1 else 0
        x0,z0,x1,z1=g.bounds
        g=g.simplify(.3 if kind!=12 else 1.4)
        for u in range(max(X0//T,int(x0//T)),min(X1//T,int(x1//T)+1)):
            for v in range(max(Z0//T,int(z0//T)),min(Z1//T,int(z1//T)+1)):
                cut=shp.clip_by_rect(g,u*T,v*T,(u+1)*T,(v+1)*T)
                for p in polygons(cut):
                    if p.area<1:continue
                    cells[u,v]['s'].append([kind,extra,*rings(p)])
    report('Surface areas',len(surface_list))
    for i,t,g in ways:
        wi=way_info(t)
        if not wi:continue
        kind,w,flags=wi
        if not BBOX.contains(g):g=g.intersection(BBOX)
        name=text(t) if kind in (1,2,3,4,5,6,7,8,12,14) else ''
        if name and kind<5 and len(name)>2:
            c=g.interpolate(.5,normalized=True)
            streets[name].append((c.x,c.y,g.length))
        if kind<=6:counts['streets_m']+=round(g.length)
        if kind==8:counts['tram_m']+=round(g.length)
        for line in segments(g):
            if line.length<.4:continue
            line=line.simplify(.12 if kind<9 else .26)
            if kind in (1,2,3,7,8,12,13) and line.length>14:
                roads.append([kind,flat(line.simplify(5).coords,1)])
            bindex=-1
            if flags&2:
                bindex=len(bridges)
                bridges.append([kind,w,flags,name or 0,flat(line.coords),i])
            co=list(line.coords)
            if t.get('oneway')=='-1':co.reverse()
            for path in split(co):
                x,z=path[len(path)//2] if len(path)>2 else ((path[0][0]+path[1][0])/2,(path[0][1]+path[1][1])/2)
                code=street_code(t,kind)
                cell(x,z)['w'].append([kind,w,flags,name or 0,flat(path),bindex]+([code] if code else []))
    report('Roads',len(roads),'bridges',len(bridges))
    report('Inferred private frontages',frontages(cells))
    for name,pts in streets.items():
        center=np.average(np.asarray(pts)[:,:2],axis=0,weights=np.asarray(pts)[:,2])
        x,z,_=min(pts,key=lambda p:math.dist(p[:2],center))
        place.append([name,round(x),round(z),9,0])
    for i,t,(x,z) in ns:
        k=node_info(t)
        if k:
            cell(x,z)['n'].append([k,round(x*10),round(z*10),text(t) or 0,int(num(t.get('height')))])
            if k==4:counts['stops']+=1
            if k==6:counts['trees']+=1
        if t.get('name') and (pk:=poi_info(t)):
            place.append([text(t),round(x),round(z),pk,0])
        if (ad:=address(t)):addr.append([ad[0],ad[1],round(x),round(z),0])
    districtMap=[[name,[rings(p.simplify(5),1) for p in polygons(g)],int(round(g.area/1e4))/100] for name,g in districts]
    counts['addresses']=len(addr);counts['places']=len(place)
    counts['districts']=len(districts)
    stats={'world':dict(counts),'perm':dict(inside),'districts':[]}
    xyB=shp.points([p.centroid.coords[0] for i,t,p in buildings])
    for name,g in districts:
        shp.prepare(g)
        stats['districts'].append([name,int(np.sum(shp.contains(g,xyB)))])
    idx=dict(d=districtMap,a=sorted(addr),p=place,w=water,f=wood,r=roads,br=bridges,stats=stats)
    save(RAW/'catalog.json',idx)
    save(PUBLIC/'coverage.json',stats)
    (PUBLIC/'city.js').write_text('window.CITY="'+zipped(idx,8)+'";',encoding='ascii')
    report('Map index',stats)
    # Pack a quantised 8 m canopy grid beside each cell's geometry.
    density=np.load(RAW/'trees.npy')
    packs={}
    for u in range(X0//T,X1//T):
        for v in range(Z0//T,Z1//T):
            c=cells[u,v];x=(u*T-X0)//8;z=(v*T-Z0)//8
            d=density[z:z+64,x:x+64]//32
            q=(d[:,::2]*16+d[:,1::2]).tobytes()
            c['d']=base64.b64encode(q).decode()
            packs[str(u)+','+str(v)]=zipped(c)
    (PUBLIC/'cells.js').write_bytes(b'window.CELLS='+orjson.dumps(packs)+b';')
    report('Ready',len(packs),'cells',sum(map(len,packs.values()))//1000,'KB')
if __name__=='__main__':build()
