import {it,expect} from 'vitest';
import {allCells,apply,identity,orientations,turn} from './math';
import {choices,goal,sameShape,shapes,topMask} from './mini';
import {equal,matches,project} from './projections';
import {Puzzle} from './state';

shapes.forEach((shape,i)=>{
 it('Задание '+(i+1)+' собирается и допускает все повороты',()=>{
  const p=new Puzzle({name:'',fixed:[shape[0]],available:allCells,limit:shape.length-1,orientation:identity(),targets:goal(i)});
  for(const cell of shape.slice(1))expect(p.place(cell)).toBe(true);
  for(const m of orientations())expect(sameShape(shape,p.cells.map(c=>apply(m,c)))).toBe(true);
  expect(sameShape(shape,shape.slice(1))).toBe(false);
  expect(sameShape(shape,shape.map(c=>turn(c,'Z')))).toBe(true);
 });
 it('Ракурс '+(i+1)+' требует поворота и имеет решение',()=>{
  expect(matches(project(shape,identity()),goal(i))).toBe(false);
  expect(orientations().some(m=>matches(project(shape,m),goal(i)))).toBe(true);
 });
 it('Тень '+(i+1)+' имеет ровно один ответ',()=>{
  expect(new Set(choices(i).map(m=>m.join())).size).toBe(3);
  expect(choices(i).filter(m=>equal(m,topMask(shape)))).toHaveLength(1);
 });
});
it('Различает зеркальные фигуры',()=>{
 const s=shapes[1];
 expect(sameShape(s,s.map(([x,y,z])=>[-x,y,z]))).toBe(false);
});
