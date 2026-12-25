// A depth buffer for articulated pixel art. Coordinates are projected at sprite
// resolution, with larger z in front. Flat pigments keep the edges clean.
export type V = [number, number, number];
export function relief(W:number, H:number, project:(p:V)=>V) {
  const depth=new Float32Array(W*H).fill(-Infinity), ink:string[]=[];
  function face(color:string,...points:V[]) {
    const p=points.map(project),[ax,ay,az]=p[0];
    for(let i=2;i<p.length;i++){
      const [bx,by,bz]=p[i-1],[cx,cy,cz]=p[i], det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
      if(Math.abs(det)<.01)continue;
      const r=Math.ceil(Math.max(ax,bx,cx)), bottom=Math.ceil(Math.max(ay,by,cy));
      for(let y=Math.floor(Math.min(ay,by,cy));y<bottom;y++)
        for(let x=Math.floor(Math.min(ax,bx,cx));x<r;x++){
          const u=((x+.5-ax)*(cy-ay)-(y+.5-ay)*(cx-ax))/det;
          const v=((y+.5-ay)*(bx-ax)-(x+.5-ax)*(by-ay))/det;
          if(u<-.00001||v<-.00001||u+v>1.00001)continue;
          const j=x+y*W,z=az+(bz-az)*u+(cz-az)*v;
          if(z>=depth[j]-.0001){depth[j]=z;ink[j]=color;}
        }
    }
  }
  return {face, ink};
}
