import {it,expect} from 'vitest';
import {Economy,economyKey,miniProgressKey} from './economy';
import {miniSkins} from './motya-skins';
import {giftSkinIds} from './gifts';

function fixture(){
 const data=new Map<string,string>();
 const storage={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)};
 const load=()=>new Economy(storage,{completed:[],bestSolved:0});
 const progress=(counts:number[])=>storage.setItem(miniProgressKey,JSON.stringify(counts));
 return {load,progress,storage};
}
it.each([[2,0,1],[5,4,0],[5,5,5]])('Миграция задач %i/%i/%i ровно один раз',(a,b,c)=>{
 const {load,progress}=fixture(),old=load().balance;
 const counts=[a,b,c];progress(counts);
 for(let i=0;i<3;i++){
  const e=load();expect(e.balance).toBe(old+20*(a+b+c));expect(e.syncMini()).toBe(0);
  miniSkins.forEach((skin,j)=>{
   expect(e.hasMiniSkin(skin)).toBe(counts[j]===5);
   expect(e.editProfile({avatar:{skin,emotion:'SHOCK'}})).toBe(counts[j]===5);
   expect(giftSkinIds).not.toContain(skin);
  });
 }
});
it('Первая победа, повтор, завершение и повторное прохождение',()=>{
 const {load,progress}=fixture(),e=load(),initial=e.balance;
 for(let i=1;i<=5;i++){
  progress([i,0,0]);expect(e.syncMini()).toBe(20);expect(e.syncMini()).toBe(0);
  expect(e.hasMiniSkin('archivist')).toBe(i===5);
 }
 progress([1,0,0]);expect(e.syncMini()).toBe(0);
 expect(load().balance).toBe(initial+100);
 expect(load().hasMiniSkin('archivist')).toBe(true);
});
it('После сбоя записи кошелька платит при запуске один раз',()=>{
 const {load,progress,storage}=fixture(),e=load(),initial=e.balance;
 progress([0,5,0]);const save=storage.setItem;
 storage.setItem=(key,value)=>{if(key===economyKey)throw Error();return save(key,value);};
 expect(e.syncMini()).toBeNull();expect(e.balance).toBe(initial);
 storage.setItem=save;
 expect(load().balance).toBe(initial+100);expect(load().balance).toBe(initial+100);
});
