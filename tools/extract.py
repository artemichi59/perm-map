"""Convert the Perm Krai PBF into a local working set with complete multipolygons."""
from geo import *
import osmium as osm, pickle, time
from collections import Counter
path = str(RAW/'perm.osm.pbf')
factory= osm.geom.WKBFactory()
geo_keys = 'building building:part boundary place natural water waterway landuse leisure amenity man_made power highway railway barrier tourism historic aeroway shop public_transport area:highway bridge'.split()
node_keys = 'place natural tourism historic highway railway barrier shop amenity power public_transport man_made leisure addr:housenumber entrance aeroway'.split()
way_keys = 'railway highway waterway barrier power bridge man_made natural aeroway'.split()
extra = ('name name:ru name:en ref alt_name int_name short_name old_name addr:street addr:place addr:housenumber addr:city admin_level building:levels building:min_level building:material building:colour building:architecture min_height height levels roof:colour roof:shape roof:height roof:material roof:levels roof:orientation roof:direction building:use start_date layer surface material lanes oneway service tunnel width sidewalk sport type crossing species leaf_type leaf_cycle religion denomination artwork_type monument memorial tower:type building:condition building:flats location access tracktype area brand bus tram parking bench wall foot traffic_sign').split()
keep = set(geo_keys+node_keys+way_keys+extra)
def tags(obj):
    return {k:v for k,v in obj.tags if k in keep}
def write(name,data):
    if name!='points':
        print('Projecting',len(data),name,flush=True)
        # Project in batches, discarding features in the rest of the region
        out=[]
        for i in range(0,len(data),8000):
            batch=data[i:i+8000]
            gg=project(shp.from_wkb([v[2] for v in batch],on_invalid='ignore'))
            indeces=np.where(shp.intersects(gg,BBOX))[0]
            out.extend((batch[j][0],batch[j][1],gg[j]) for j in indeces)
    else:
        out=data
    print(name,len(out),Counter(t.get('building') for _,t,_ in out if 'building' in t).most_common(16),flush=True)
    with open(RAW/(name+'.pickle'),'wb') as f:
        pickle.dump(out,f,protocol=5)
def run():
    start=time.monotonic()
    window=(*ll(X0-500,Z1+500),*ll(X1+500,Z0-500))
    def near(loc):
        return window[0]<loc.lon<window[2] and window[1]<loc.lat<window[3]
    points=[]
    p= osm.FileProcessor(path,osm.osm.NODE).with_filter(osm.filter.KeyFilter(*node_keys))
    for n in p:
        if near(n.location):
            x,z=proj(n.location.lon,n.location.lat)
            if X0<x<X1 and Z0<z<Z1:
                points.append((n.id,tags(n),(round(x,2),round(z,2))))
    write('points',points)
    areas=[];ways=[];invalid=0
    p= osm.FileProcessor(path).with_areas().with_filter(osm.filter.EntityFilter(osm.osm.WAY|osm.osm.AREA)).with_filter(osm.filter.KeyFilter(*geo_keys))
    print('OSM',p.header.get('osmosis_replication_timestamp'),flush=True)
    for obj in p:
        try:
            if obj.is_way():
                if not any(k in obj.tags for k in way_keys) or not len(obj.nodes):
                    continue
                if near(obj.nodes[0].location) or near(obj.nodes[-1].location) or len(obj.nodes)>60:
                    ways.append((obj.id,tags(obj),bytes.fromhex(factory.create_linestring(obj))))
            else:
                if obj.from_way():
                    # Long ways can cross the entire region with all their vertices outside the box.
                    ring=next(iter(obj.outer_rings()))
                    if len(ring)<50 and not near(ring[0].location) and not near(ring[len(ring)//2].location):
                        continue
                areas.append((obj.orig_id()*(1 if obj.from_way() else -1),tags(obj),bytes.fromhex(factory.create_multipolygon(obj))))
        except (osm.InvalidLocationError, RuntimeError,StopIteration):
            invalid+=1
    print('Invalid or missing coordinates in Krai',invalid)
    write('areas',areas)
    write('ways',ways)
    print('Extraction took',round(time.monotonic()-start,2),'s')
if __name__=='__main__': run()
