"""Plot local building alignment and wall edges from the compiled cells."""
from geo import *
from city import zipped
import base64,zlib,sys
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import MultipleLocator
from matplotlib import patches
d=orjson.loads((PUBLIC/'cells.js').read_bytes()[13:-1])
elev=np.load(RAW/'dem.npy')*.05
def draw(name,x,z,r):
    fig,ax=plt.subplots(figsize=(8.4,7.6))
    ax.set_xlim(-r,r);ax.set_ylim(r,-r);ax.set_aspect('equal')
    ax.xaxis.set_major_locator(MultipleLocator(10**round(math.log10(r/7))* (2 if r/10**round(math.log10(r/7))>10 else 1)))
    ax.grid(alpha=.22)
    ax.set_title(f'{name}    {x}    {z}')
    for u in range(math.floor((x-r)/512)-1,math.floor((x+r)/512)+2):
        for v in range(math.floor((z-r)/512)-1,math.floor((z+r)/512)+2):
            data=orjson.loads(zlib.decompress(base64.b64decode(d[str(u)+','+str(v)])))
            def coords(p):
                co=np.array(p).reshape(-1,2)*.1-[x,z]
                if np.any(co.min(axis=0)>r) or np.any(co.max(axis=0)<-r):return None
                return co.T
            for k,h,p,holes in data['s']:
                a=coords(p)
                if a is None:continue
                ax.fill(*a,alpha=.6,color={1:'steelblue',2:'tan',3:'pink',8:'red',13:'cyan',15:'red',17:'lightgreen',9:'green'}.get(k,'#eeeeee'))
            for k,w,f,n,p,j,*extra in data['w']:
                a=coords(p)
                if a is None:continue
                ax.plot(*a,c='dimgray' if k<5 else 'tomato' if k in (9,10,11) else 'orange' if k<7 else 'purple',lw=max(.5,w/r*7.8),alpha=.6)
                if n and k<=4 and len(a[0])>1:ax.text(*a[:,len(a[0])//2],n,clip_on=True,fontsize=7)
            for i,k,n,h,rk,p,holes,label,addr,year,*extra in data['b']:
                a=coords(p)
                if a is None:continue
                ax.fill(*a,color='lightgray',edgecolor='k',linewidth=.55,alpha=.8)
                if label or addr:ax.text(*np.mean(a,axis=1),str(label or addr)[:24],clip_on=True,fontsize=7,ha='center')
            for k,px,pz,label,h in data['n']:
                a,b=px*.1-x,pz*.1-z
                if abs(a)>r or abs(b)>r:continue
                ax.scatter(a,b,c='green' if k==6 else 'k',s=8)
                if label:ax.text(a,b,str(label)[:12],clip_on=True,fontsize=7,color='red')
    for a in range(round((x-r-X0)/16),round((x+r-X0)/16)+1,max(1,int(r/115))):
        for b in range(round((z-r-Z0)/16),round((z+r-Z0)/16)+1,max(1,int(r/115))):
            ax.text(a*16+X0-x,b*16+Z0-z,'%.1f'%elev[b,a],clip_on=True,color='#164585',fontsize=6)
    plt.tight_layout()
    fig.savefig('qa/'+name+'.png',dpi=92)
    plt.close()
if __name__=='__main__':
    for arg in sys.argv[1:]:
        name,x,z,r=arg.split(',')
        draw(name,int(x),int(z),int(r))
