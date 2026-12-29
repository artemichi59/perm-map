"""Bake elevation, land classes and canopy probability, in the same projection as OSM."""
from geo import *
import rasterio as rio
from rasterio.warp import reproject, Resampling
from rasterio.features import rasterize
from scipy import ndimage as ndi
import cv2, zlib, base64
STEP=16
W=DX//STEP
H=DZ//STEP
# Two impoundments meet at the hydroelectric dam. The lower pool is the local datum.
UPPER={-3651984,-1484367,-1383425,-2303788,-18314449,-14648915,-1231464,104878385,119103034}
LOWER={-3429966,-13288958,-13295941,-13288960,-13295675,42448131}
def iswater(t):
    return t.get('natural')=='water' or t.get('waterway')=='riverbank' or t.get('landuse') in ('reservoir','basin')
def cover(t):
    u,n,l,a=[t.get(k) for k in ('landuse','natural','leisure','amenity')]
    if iswater(t): return 11
    if n in ('wood','scrub') or u=='forest': return 4
    if u=='residential' or a in ('school','kindergarten','hospital'): return 1
    if u in ('industrial','construction','garages','railway','retail','commercial','brownfield','quarry','landfill') or t.get('aeroway'): return 2
    if u in ('farmland','meadow','farmyard','logging'): return 3
    if u in ('allotments','orchard','plant_nursery'): return 5
    if u in ('cemetery','recreation_ground') or l in ('park','garden'): return 6
    if n in ('beach','sand','bare_rock'): return 7
    if u in ('grass','flowerbed') or n in ('grassland','heath'): return 8
    if l in ('pitch','stadium','playground','track') or a=='parking' or t.get('highway')=='pedestrian': return 9
    if n=='wetland': return 10
    return 0
def dem():
    # Copernicus at 58 degrees is 2400 x 3600. Coordinates refer to pixel centres.
    src=np.empty((7200,4800),'f')
    for lat in (57,58):
        for lon in (55,56):
            with rio.open(RAW/f'N{lat}_00_E0{lon}_00.tif') as ds:
                j=(58-lat)*3600;i=(lon-55)*2400
                src[j:j+3600,i:i+2400]=ds.read(1)
    x=np.arange(X0,X1+1,STEP);z=np.arange(Z0,Z1+1,STEP)
    lon,lat=ll(x,z)
    elev=cv2.remap(src,*np.meshgrid(((lon-55)*2400).astype('f'),((59-lat)*3600-1).astype('f')),cv2.INTER_CUBIC)-88
    print('Raw elevation bounds',elev.min(),elev.max())
    return elev
def satellite():
    path=RAW/'summer.tif'
    with rio.open(path) as ds:
        img=np.zeros((3,H*2,W*2),'uint8')
        trans=rio.Affine(8/SX,0,LON+X0/SX,0,-8/SZ,LAT-Z0/SZ)
        reproject(rio.band(ds,[1,2,3]),img,dst_transform=trans,dst_crs='EPSG:4326',resampling=Resampling.bilinear,num_threads=4)
    print('Satellite RGB percentiles',np.percentile(img,[1,5,50,90,99]),'blank',np.mean(img[1]==0))
    return img
def main():
    areas=records('areas')
    d=dem()
    print('Smoothing urban and forest surface heights')
    # Remove local spikes from buildings and canopies before smoothing the bare ground.
    classes=sorted([(clean(g),k) for _,t,g in areas if (k:=cover(t))],key=lambda x:x[1])
    land=rasterize(classes,out_shape=(H*2,W*2),transform=rio.Affine(8,0,X0,0,8,Z0),dtype='uint8')
    land0=cv2.resize(land,(W+1,H+1),interpolation=cv2.INTER_NEAREST)
    avg=lambda a,s:cv2.GaussianBlur(a.astype('f'),(0,0),s)
    forest=avg((land0==4),2)
    dense=avg((land0==1)|(land0==2)|(land0==6),3)
    d=d-forest*9-dense*3
    ground=cv2.morphologyEx(d,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
    d=avg(ground*.61+d*.39,1.9)
    for level,ids in [(0,LOWER),(18.5,UPPER)]:
        polys=[clean(g) for i,t,g in areas if i in ids]
        mask=rasterize(polys,out_shape=(H+1,W+1),transform=rio.Affine(STEP,0,X0-8,0,STEP,Z0-8),dtype='uint8')
        dist=cv2.distanceTransform(1-mask,cv2.DIST_L2,5)*STEP
        bank=np.maximum(.0,dist-15)
        # Put structural quays above the reservoir and limit slopes on the navigation paths.
        ramp=np.minimum(1,bank/105)
        target=level+np.maximum(0.18,bank*.037)
        d=np.where(dist>220,d,np.maximum(d,target))
        d=np.where(dist>150,d,np.minimum(d,level+bank*.235+ramp*ramp*12))
        d=np.where(dist<=14,level-.13,d)
        d=avg(d,.67)
        d=np.where(dist<=16,level-.16,d)
    # The river port and the promenade run along a constructed shelf at the foot of the bluff.
    x=np.arange(X0,X1+1,STEP)[None,:]; z=np.arange(Z0,Z1+1,STEP)[:,None]
    face=z+.43*(x-1220)+2353
    weight=np.minimum(np.minimum((x-500)/160,(1800-x)/220),np.minimum((face+22)/22,(face+42)/47))
    w=np.clip(weight,0,1)*np.clip((104-face)/50,0,1)
    d=d*(1-w)+np.clip(1.6+face*.055,0,6)*w
    elev=np.rint(d*20).astype('<i2')
    np.save(RAW/'dem.npy',elev)
    delta=np.diff(elev,axis=1,prepend=np.zeros((H+1,1),dtype='<i2')).astype('<i2')
    data=base64.b64encode(zlib.compress(delta.tobytes(),8)).decode()
    (PUBLIC/'height.js').write_text('window.HEIGHT="'+data+'";',encoding='ascii')
    print('Elevation pack',round(len(data)/1e6,2),'MB')
    sat=satellite()
    # Use red/green separation and intensity to locate real forest clearings, rows and gardens.
    green=sat[1].astype('f')
    red=sat[0].astype('f')
    ratio=(green-red)/(green+red+8)
    vege=np.clip((ratio-.006)*5,0,1)*np.clip((130-green)/55,0,1)
    base=np.take(np.array([.015,.067,.009,.004,.68,.14,.155,.0,.027,.0,.07,.0],'f'),land)
    bonus=np.take(np.array([.56,.33,.1,.04,.26,.25,.47,0,.08,0,.27,0],'f'),land)
    density=(base+bonus*vege)
    density=np.where((green<16) & (land!=4),.005,density)
    np.save(RAW/'trees.npy',np.rint(density*255).astype('uint8'))
    print('Tree density by land class',[(k,round(float(np.mean(density[land==k])),3)) for k in range(12) if (land==k).any()])
    # RGB weights for the distant landscape shader. The full satellite raster stays offline.
    water=land==11
    grass=np.clip(vege*.94 + np.take(np.array([.27,.36,.095,.62,.76,.39,.65,.05,.78,.085,.49,0],'f'),land),0,1)
    shade=np.clip((green+red)*.004+.2,.13,.99)
    urb=(land==2)|(land==1)|(land==9)
    y=np.clip(shade+.12*urb,0,1)
    field=np.stack([grass,y,np.where(water,1,density*.68)],axis=2)
    field=cv2.resize(field,(W,H),interpolation=cv2.INTER_AREA)
    np.rint(field*255).astype('uint8').tofile(RAW/'surface.rgb')
    print('Ground ready',W,H)
if __name__=='__main__': main()
