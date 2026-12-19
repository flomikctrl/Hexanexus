import {miniProgressKey,readMini,type Economy} from './economy';
import {miniSkins,miniTitles as titles,skinById,skinSprite,type MotyaSkinId,type MotyaEmotion} from './motya-skins';
import './modes.css';
import {Scene} from './scene';
import {Puzzle} from './state';
import {allCells,identity,type Axis,type Vec} from './math';
import {equal} from './projections';
import {choices,goal,sameShape,shapes,topMask} from './mini';
import type {AppearanceSettings} from './customization';


const descriptions=['Запомните фигуру и соберите её заново.','Поверните фигуру под два силуэта.','Угадайте вид фигуры сверху.'];

const button=(id:string,label:string,primary=false)=>`<button data-action="${id}" class="${primary?'primary':''}">${label}</button>`;
const grid=(mask:boolean[])=>mask.map(v=>`<i class="${v?'lit':''}"></i>`).join('');

export class Modes{
 private launches=["open-arcade","open-duels"].map(id=>document.getElementById(id) as HTMLButtonElement);
 root=document.createElement('section');
 scene?:Scene;
 private puzzle!:Puzzle;
 private mode=0;
 private index=0;
 private building=false;
 private frame=0;
 private progress:number[]=[0,0,0];
 constructor(private economy:Economy,private settings:()=>AppearanceSettings,private skin:()=>MotyaSkinId,private home:()=>void){
  this.launches.forEach(b=>b.remove());
  this.root.id='modes';
  this.root.hidden=true;
  document.getElementById('app')!.append(this.root);
  this.progress=readMini(localStorage);

 }
 close(){
  cancelAnimationFrame(this.frame);
  this.scene?.dispose();
  this.scene=undefined;
  this.root.hidden=true;
  this.root.replaceChildren();
 }
 back(){if(this.scene)this.list();else this.home();}
 list(mini=true){
  this.close();
  this.root.hidden=false;
  this.root.innerHTML=`<header><h2>${mini?'Мини-игры':'Режимы'}</h2>${button('home','← Меню')}</header><main></main>`;
  this.action('home',this.home);
  const items=[
   ['∞','Бесконечный режим','Решайте на время. У вас три жизни.'],
   ['1×1','Мотье побоище 1x1','Одна сеть Wi-Fi, интернет не нужен'],
   ...titles.map((t,i)=>[['◈','↻','▦'][i],t,descriptions[i]])
  ];
  items.forEach(([icon,name,desc],i)=>{
   if((i>=2)!==mini)return;
   const card=document.createElement('article');
   card.innerHTML=`<b>${icon}</b><div><h3>${name}</h3><p>${desc}</p>${i>1?'<small>'+skinById(miniSkins[i-2]).name+' · '+this.progress[i-2]+' / '+shapes.length+'</small>':''}</div>`;
   const launch=this.launches[i]??document.createElement('button');
   launch.textContent='Играть';
   launch.setAttribute('aria-label','Играть · '+name);
   if(i>=2)launch.onclick=()=>this.start(i-2,this.progress[i-2]%shapes.length);
   card.append(launch);
   this.root.querySelector('main')!.append(card);
  });
 }
 private action(id:string,fn:()=>void){
  this.root.querySelector<HTMLButtonElement>(`[data-action="${id}"]`)!.onclick=fn;
 }
 private get shape(){return shapes[this.index];}
 private make(cells:Vec[],build=false){
  return new Puzzle({name:titles[this.mode],fixed:cells,available:build?allCells:[],limit:build?this.shape.length-1:0,orientation:identity(),targets:goal(this.index)});
 }
 private start(mode:number,index:number){
  this.mode=mode;this.index=index;this.building=false;
  this.root.innerHTML=`<header><div><small>Задание ${index+1} / ${shapes.length}</small><h2>${titles[mode]}</h2></div>${button('back','← Мини-игры')}</header><p id="mini-note"></p><div id="mini-stage"></div><footer></footer>`;
  this.action('back',()=>this.list());
  const stage=this.root.querySelector<HTMLElement>('#mini-stage')!;
  const v=this.scene=new Scene(stage,this.settings());
  v.setMenu(false);
  v.controls.enabled=mode!==2;
  v.resetCamera();
  v.camera.position.set(mode===2?3:6,mode===2?5:4.8,8).setLength(mode===1?10:7.6);
  v.controls.update();
  v.directions.visible=false;
  v.panels.forEach(p=>p.visible=mode===1);
  this.puzzle=this.make(this.shape);
  v.setInteraction('place',0);
  v.sync(this.puzzle,false,false,'normal');
  v.onCell=cell=>{
   if(!this.building)return;
   if(v.tool==='place'?this.puzzle.place(cell):this.puzzle.remove(cell))this.build(v.tool);
  };
  v.onSettled=()=>{if(mode===1&&this.puzzle.won)this.finish(true);};
  if(mode===0){
   this.bar('Покрутите фигуру и запомните её форму.',button('ready','Запомнил',true));
   this.action('ready',()=>{this.puzzle=this.make([[0,0,0]],true);this.build('place');});
  }else if(mode===1){
   this.bar('Совместите фигуру с обоими силуэтами.',(['X','Y','Z'] as Axis[]).map((a,i)=>button(a,['Вперёд','Вправо','Набок'][i]+' 90°')).join(''));
   for(const axis of ['X','Y','Z'] as Axis[])this.action(axis,()=>{
    if(v.busy||this.puzzle.won)return;
    this.puzzle.turn(axis,1);v.sync(this.puzzle,true,false,'normal');
    if(!v.busy)v.onSettled();
   });
  }else{
   const masks=choices(index);
   this.bar('Как выглядит фигура сверху?',masks.map((m,i)=>`<button data-action="${i}" class="mini-mask" aria-label="Вариант ${i+1}">${grid(m)}</button>`).join(''));
   masks.forEach((m,i)=>this.action(String(i),()=>this.reveal(equal(m,topMask(this.shape)))));
  }
  if(mode===0)this.say(index===0?'Привет! Запомни форму, а я пока спрячу образец.':'Готов к новой фигуре?');
  if(index===0&&mode===1)this.say('Поворачивай саму фигуру кнопками. Свайп меняет только ракурс.');
  if(index===0&&mode===2)this.say('Какую тень ты увидишь, если посмотришь прямо сверху?');
  v.resize();
 }
 private say(text:string,emotion:MotyaEmotion='IDLE'){
  const note=this.root.querySelector('#mini-note')!;
  const img=new Image();
  img.src=skinSprite(this.skin(),emotion);
  img.alt='Мотя';
  note.replaceChildren(img,text);
 }
 private bar(note:string,html:string){
  this.root.querySelector('#mini-note')!.textContent=note;
  this.root.querySelector('footer')!.innerHTML=html;
 }
 private build(tool:'place'|'remove'){
  this.building=true;
  const v=this.scene!,left=this.puzzle.level.limit-this.puzzle.placed.length;
  v.setInteraction(tool,left);v.sync(this.puzzle,false,false,'normal');
  this.bar('Воссоздайте фигуру · Осталось кубиков '+left,button('place','Поставить',tool==='place')+button('remove','Удалить',tool==='remove')+button('check','Проверить'));
  this.action('place',()=>this.build('place'));
  this.action('remove',()=>this.build('remove'));
  this.action('check',()=>this.compare());
 }
 private compare(){
  this.building=false;
  const v=this.scene!,cells=this.puzzle.cells;
  v.resetCamera();v.controls.enabled=false;v.directions.visible=false;
  v.camera.position.setLength(6.7);v.controls.update();
  v.ring.visible=false;
  const pair=document.createElement('div');pair.id='mini-pair';
  for(const [i,figure] of [this.shape,cells].entries()){
   v.sync(this.make(figure),false,false,'normal');v.renderer.render(v.scene,v.camera);
   const item=document.createElement('div'),c=v.renderer.domElement;
   const photo=document.createElement('canvas'),s=Math.min(c.width,c.height);
   photo.width=photo.height=s;
   photo.getContext('2d')!.drawImage(c,(c.width-s)/2,(c.height-s)/2,s,s,0,0,s,s);
   item.append(photo,i?'Ваша фигура':'Образец');pair.append(item);
  }
  v.host.append(pair);
  this.finish(sameShape(this.shape,cells));
 }
 private reveal(ok:boolean){
  const v=this.scene!,start=performance.now(),from=v.camera.position.clone();
  this.bar('Смотрим сверху…','');
  const tick=(now:number)=>{
   const t=Math.min(1,(now-start)/750);
   v.camera.position.copy(from).lerp(from.clone().set(0,7,.01),t*t*(3-2*t));
   v.controls.update();
   if(t<1)this.frame=requestAnimationFrame(tick);
   else this.finish(ok,`<div class="mini-mask">${grid(topMask(this.shape))}</div>`);
  };
  this.frame=requestAnimationFrame(tick);
 }
 private finish(ok:boolean,extra=''){
  let reward='';
  if(ok){
   this.progress[this.mode]=Math.max(this.progress[this.mode],this.index+1);
   try{
    localStorage.setItem(miniProgressKey,JSON.stringify(this.progress));
    const paid=this.economy.syncMini();
    if(paid===null)reward=' Награда будет начислена при перезапуске.';
    else if(paid>0)reward=' +'+paid+' гексиков.'+(this.index===4?' Открыта '+skinById(miniSkins[this.mode]).name+'!':'');
   }
   catch{this.root.querySelector('header small')!.textContent='Прогресс сохранён только до выхода';}
  }
  const last=this.index===shapes.length-1;
  this.bar('',extra+button('next',ok?last?'К мини-играм':'Дальше':'Ещё раз',true));
  const reaction=ok?['Точно как в образце!','Оба силуэта совпали!','Верно! Вот тень сверху.'][this.mode]:extra?'Почти! Вот правильная тень.':'Сравни фигуры. Попробуем ещё раз?';
  this.say((ok&&last?'Все задания пройдены! ':reaction)+reward,ok?'IDLE':'SAD');
  this.action('next',()=>{
   if(ok&&last)return this.list();
   this.scene?.dispose();this.scene=undefined;
   this.start(this.mode,this.index+Number(ok));
  });
 }
}
