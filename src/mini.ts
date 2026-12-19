import {apply,identity,key,orientations,rotate,type Axis,type Vec} from './math';
import {project} from './projections';

export const shapes:Vec[][]=[
 [[0,0,0],[1,0,0],[0,1,0]],
 [[0,0,0],[-1,0,0],[0,0,1],[0,1,1]],
 [[0,0,0],[1,0,0],[1,1,0],[0,0,-1],[-1,0,-1]],
 [[0,0,0],[0,1,0],[0,1,-1],[1,0,0],[1,-1,0],[1,-1,1],[-1,0,0]],
 [[0,0,0],[0,1,0],[-1,1,0],[-1,1,1],[0,0,-1],[1,0,-1],[1,-1,-1],[1,-1,0],[0,-1,0]]
];
const turns=['Y','XZ','YY','YZX','XXY'];
export function goal(i:number){
 const m=Array.from(turns[i]).reduce((m,a)=>rotate(m,a as Axis),identity());
 return project(shapes[i],m);
}
function signature(cells:Vec[]){
 const min=[0,1,2].map(i=>Math.min(...cells.map(p=>p[i])));
 return cells.map(p=>key(p.map((x,i)=>x-min[i]) as Vec)).sort().join('|');
}
export function sameShape(a:Vec[],b:Vec[]){
 const target=signature(a);
 return a.length===b.length&&orientations().some(m=>signature(b.map(p=>apply(m,p)))===target);
}
export function topMask(cells:Vec[]){
 const mask=Array<boolean>(9).fill(false);
 for(const [x,,z] of cells)mask[(z+1)*3+x+1]=true;
 return mask;
}
export function choices(i:number){
 const mask=topMask(shapes[i]);
 const variants=[-1,1].map(d=>mask.map((_,j)=>mask[(j+9+d)%9]));
 variants.splice([1,0,2,1,2][i],0,mask);
 return variants;
}
