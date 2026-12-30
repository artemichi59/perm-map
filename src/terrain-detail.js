// Refine small patches at abrupt changes in slope. On an
// unrefined neighbour, interpolate the outer edge of the parent triangle
// so that the extra vertices can't open a slit in the terrain.
export function patchGrid(m,vertex,cells,grid,points,detail,n=6,cut=null){
  const L=n+1
  m.reserve(cells.length*L*L,cells.length*n*n*6)
  const height=k=>m.a[k*10+1]
  for(const [x,z,k] of cells){
    const x0=height(k),x1=height(k+1),x2=height(k+points+1),x3=height(k+points+2)
    const cx=x+grid*.5,cz=z+grid*.5
    const left=detail(cx-grid,cz),right=detail(cx+grid,cz)
    const top=detail(cx,cz-grid),bottom=detail(cx,cz+grid)
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const a=m.n,b=m.i
      let y
      if(i===0&&!left)y=x0+(x2-x0)*j/n
      if(i===n&&!right)y=x1+(x3-x1)*j/n
      if(j===0&&!top)y=x0+(x1-x0)*i/n
      if(j===n&&!bottom)y=x2+(x3-x2)*i/n
      vertex(x+grid*i/n,z+grid*j/n,y,y!==undefined)
      if(i===n||j===n)continue
      if(cut&&cut(x+grid*(i+.5)/n,z+grid*(j+.5)/n))continue
      b[m.count++]=a;b[m.count++]=a+L;b[m.count++]=a+1
      b[m.count++]=a+1;b[m.count++]=a+L;b[m.count++]=a+L+1
    }
  }
}
