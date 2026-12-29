"""Prepare small triangulated inscription meshes from the local OFL Manrope font."""
from geo import *
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
import mapbox_earcut as ear
class Pen(BasePen):
    def __init__(self,ss):
        super().__init__(ss)
        self.lines=[]
    def _moveTo(self,p):self.lines.append([p])
    def _lineTo(self,p):self.lines[-1].append(p)
    def _closePath(self):pass
    def _qCurveToOne(self,p1,p2):
        p0=self.lines[-1][-1]
        for t in np.arange(.2,1.01,.2):
            self._lineTo(tuple(a*(1-t)**2+2*b*t*(1-t)+c*t**2 for a,b,c in zip(p0,p1,p2)))
    def _curveToOne(self,p1,p2,p3):
        p0=self.lines[-1][-1]
        for t in np.arange(.2,1.01,.2):
            self._lineTo(tuple(a*(1-t)**3+3*b*t*(1-t)**2+3*c*t**2*(1-t)+d*t**3 for a,b,c,d in zip(p0,p1,p2,p3)))
out={}
for subset,chars in [('cyrillic','АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'),('latin','0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-')]:
    f=TTFont(f'public/fonts/manrope-{subset}-800-normal.woff2')
    s=f.getGlyphSet()
    cap=f['OS/2'].sCapHeight
    for ch in chars:
        key=f.getBestCmap().get(ord(ch))
        if not key:continue
        letter=s[key]
        pen=Pen(s);letter.draw(pen)
        shapes=shp.GeometryCollection()
        for ln in pen.lines:
            if len(ln)>2:shapes=shapes.symmetric_difference(clean(shp.Polygon(ln)))
        nodes=[];tris=[];edges=[]
        for g in polygons(shapes):
            g=shp.orient_polygons(g.simplify(2.5))
            corners=[];ends=[]
            for ring in [g.exterior,*g.interiors]:
                a=len(nodes)+len(corners)
                corners.extend(list(ring.coords)[:-1]);ends.append(len(corners))
                edges.append([a,len(nodes)+len(corners)])
            tris.extend((ear.triangulate_float64(np.array(corners),np.array(ends,dtype='uint32'))+len(nodes)).tolist())
            nodes.extend(corners)
        out[ch]=[round(letter.width/cap,3),np.round(np.array(nodes)/cap,4).ravel().tolist(),tris,edges]
save('src/letters.json',out)
print('Glyphs',len(out),''.join(out))
