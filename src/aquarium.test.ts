import {it,expect} from 'vitest';
import {Quaternion,Vector3} from 'three';
import {Aquarium} from './aquarium';

it('Вода реагирует на поворот модели и успокаивается относительно мира',()=>{
 const water=new Aquarium(),q=new Quaternion(),up=new Vector3(0,1,0);
 water.update(q,0);
 for(let i=0;i<60;i++)water.update(q,1/60);
 expect(water.normal.equals(up)).toBe(true);
 for(const axis of [new Vector3(1,0,0),up,new Vector3(0,0,1)]){
  const start=q.clone(),end=q.clone().premultiply(new Quaternion().setFromAxisAngle(axis,Math.PI/2));
  let peak=0;
  for(let i=1;i<=25;i++){
   const t=i/25;
   water.update(q.slerpQuaternions(start,end,t*t*(3-2*t)),1/60);
   peak=Math.max(peak,water.normal.angleTo(up));
  }
  expect(peak).toBeGreaterThan(.03);
  const tilt=water.normal.clone().cross(up);
  let reversed=false;
  for(let i=0;i<35;i++){
   water.update(q,1/60);
   if(tilt.dot(water.normal.clone().cross(up))<0)reversed=true;
  }
  expect(reversed).toBe(true);
  for(let i=0;i<200;i++)water.update(q,1/60);
  expect(water.normal.angleTo(up)).toBeLessThan(.001);
 }
});
