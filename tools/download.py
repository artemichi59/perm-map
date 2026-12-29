"""Download openly licensed source files to raw/. No API keys or credentials required."""
from pathlib import Path
import argparse, concurrent.futures, json, time, requests
ROOT=Path(__file__).resolve().parent.parent
RAW=ROOT/'raw'
RAW.mkdir(exist_ok=True)
SOURCES={
    'perm.osm.pbf':'https://download.openstreetmap.fr/extracts/russia/volga_federal_district/perm_krai-latest.osm.pbf',
    'summer.tif':'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/40/V/DK/2025/8/S2C_40VDK_20250802_0_L2A/TCI.tif'
}
for zone in ['N58_00_E056_00','N57_00_E056_00','N58_00_E055_00','N57_00_E055_00']:
    stem='Copernicus_DSM_COG_10_'+zone+'_DEM'
    SOURCES[zone+'.tif']=f'https://copernicus-dem-30m.s3.amazonaws.com/{stem}/{stem}.tif'
SKIES={'amber':'evening_road_01_puresky','sunset':'qwantani_sunset_puresky','blue':'kloofendal_48d_partly_cloudy_puresky','clouds':'kloofendal_overcast_puresky','dawn':'kloppenheim_06_puresky','night':'qwantani_moonrise_puresky','twilight':'qwantani_dusk_2_puresky'}
MATERIALS=['leafy_grass','asphalt_02','brick_pavement_02','gravelly_sand','red_bricks_02','rough_plaster_03','brushed_concrete','bark_brown_02','aerial_grass_rock','snow_02','weathered_brown_planks','pavement_03']
HEAD={'User-Agent':'PermCityViewer/1.0 (local interactive city, noncommercial)'}
def get(target,url):
    target=RAW/target
    if target.is_file() and target.stat().st_size: return
    tmp=target.with_suffix('.tmp')
    for i in range(3):
        try:
            with requests.get(url,headers=HEAD,timeout=(15,90),stream=True) as response:
                response.raise_for_status()
                with open(tmp,'wb') as out:
                    for p in response.iter_content(1024*256): out.write(p)
            tmp.replace(target)
            print(target.name,target.stat().st_size,flush=True)
            return
        except Exception as e:
            print(target.name,e,flush=True)
            if i==2: raise
            time.sleep(2)
def asset(label,name):
    meta=RAW/(name+'.json')
    get(meta,'https://api.polyhaven.com/files/'+name)
    data=json.loads(meta.read_text())
    if label in SKIES:
        get(label+'.hdr',data['hdri']['4k']['hdr']['url'])
    else:
        get(name+'.jpg',data['Diffuse']['1k']['jpg']['url'])
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--only',choices=['map','textures','skies','all'],default='all')
    mode=p.parse_args().only
    jobs=[]
    with concurrent.futures.ThreadPoolExecutor(3) as ex:
        if mode in ('map','all'): jobs+=[ex.submit(get,file,url) for file,url in SOURCES.items()]
        if mode in ('skies','all'): jobs+=[ex.submit(asset,k,v) for k,v in SKIES.items()]
        if mode in ('textures','all'): jobs+=[ex.submit(asset,k,k) for k in MATERIALS]
    for j in jobs: j.result()
