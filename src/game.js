(() => {
 'use strict';
 const $=id=>document.getElementById(id),keys=new Set(),fingers=new Map();
 const fmt=n=>String(n);
 const get=(key,fallback)=>{try{return localStorage.getItem('dockstack.'+key)??fallback}catch{return fallback}};
 const save=(key,value)=>{try{localStorage.setItem('dockstack.'+key,String(value))}catch{}};
 async function start(){
   await Port.load();
   const screen=$('scene'),view=new Port(screen,$('next')),audio=new YardSound();
   const sim=new YardPhysics(event);
   const grades={perfect:0,steady:0,tilted:0};
   let best=Number(get('points.best',0))||0,enabled=get('audio','1')!=='0';
   let paused=false,finished=false,timer=0,last=performance.now(),started=false,coo=4,drag=null,target=null,queued=false,axis=0;
   const moving=()=>!paused&&!finished&&sim.phase==='aim';
   let pressedAt=0,pressedX=0,hintUntil=0,visited=false,dirShown=0;
   const tr=(field,key,fallback)=>window.dockText?.(field,key)??fallback;
   const underway=['停泊','慢行','巡航','快航','全速'];
   function course(){
     const sign=sim.tide.stage?Math.sign(sim.tide.vx)||1:0;
     if(sign===dirShown)return;
     dirShown=sign;
     $('course').dataset.dir=sign;
   }
   function showVoyage(){
     const stage=sim.tide.stage;
     $('level').textContent=tr('level','speed'+stage,underway[stage]);
     $('difficulty').classList.toggle('moored',!stage);
     document.querySelectorAll('#difficulty i').forEach((el,i)=>el.classList.toggle('active',i<(stage||sim.score)));
     course();
   }
   function departures(){
     const stage=sim.tide.stage;
     if(!sim.score || sim.score>12 || sim.score%3)return;
     if(stage===1){
       audio.play('castoff',.85);
       hint(tr('intro','castoff','开船了！提前一点松爪'),3.2);
     }else{
       audio.play('bell',.55);
       hint(tr('intro','faster','船加速了，留意航向'),2.3);
     }
   }
   view.onWings=()=>audio.play('wings',.85);
   view.onBirdHit=(pan,power)=>{
     audio.play('birdHit',.68+.32*power,pan);
     // Don't stack another double buzz on a glancing platform hit or splash.
     if(!view.reduced&&lastTouch&&navigator.userActivation?.hasBeenActive&&
        !view.blast&&view.t-view.hitAt>.09)navigator.vibrate?.(10);
   };
   // The bird takes the hit. Leave the weight and timing of the drop alone.
   view.onAirHit=(pan,power)=>audio.play('birdHit',.72+.28*power,pan);
   function wind(){
     const drift=sim.windDrift,direction=drift>0?'右':'左';
     const meter=$('wind'),strength=Math.abs(drift);
     meter.classList.toggle('left',drift<0);
     meter.classList.toggle('calm',!drift);
     meter.classList.toggle('strong',strength>=.6);
     meter.style.setProperty('--flutter',(1.2-strength*.84)+'s');
     $('windValue').textContent=drift?strength.toFixed(2)+' m':'无风';
     meter.setAttribute('aria-label',drift?'横风向'+direction+'，静止松爪预计偏移'+strength+'米':'无风');
     if(sim.score===2)hint(tr('intro','almost','再稳一箱，货船就开了'),3.1);
     if(sim.score===1)hint('风往'+direction+'吹，往'+(drift>0?'左':'右')+'留一点再松爪',4.2);
   }
   function hint(message,duration,warning=false){
     $('intro').textContent=message;
     $('hint').classList.toggle('warning',warning);
     $('hint').classList.remove('gone');
     hintUntil=view.t+duration;
   }
   function clearTip(){
     if(!sim.score&&!$('hint').classList.contains('gone'))hintUntil=view.t+.35;
   }
   // Even a tap shorter than a display frame should move the winch a little.
   function drive(){
     clearTip();
     drag=null;target=null;started=true;
     pressedAt=view.t;pressedX=sim.crane.x;
     buttons();
   }
   function brake(){
     const dir=axis;
     buttons();
     if(moving()&&dir&&!axis&&view.t-pressedAt<.075&&target===null)target=pressedX+dir*.115;
   }
   function stopInput(){screen.style.cursor='';keys.clear();fingers.clear();drag=null;target=null;queued=false;buttons()}
   function buttons(){
     const left=keys.has('KeyA')||keys.has('ArrowLeft')||[...fingers.values()].includes(-1);
     const right=keys.has('KeyD')||keys.has('ArrowRight')||[...fingers.values()].includes(1);
     $('goL').classList.toggle('down',left);$('goR').classList.toggle('down',right);
     for(const btn of $('controls').children)btn.disabled=!moving();
     $('hold').disabled=sim.phase==='over';
     $('release').classList.toggle('down',queued);
     axis=Number(right)-Number(left);
   }
   function setAudio(){
     audio.setEnabled(enabled);
     $('sound').querySelector('use').setAttribute('href',enabled?'#audio':'#mute');
     $('sound').setAttribute('aria-label',enabled?'关闭声音':'打开声音');
     $('sound').setAttribute('aria-pressed',String(enabled));
   }
   function toggleAudio(){enabled=!enabled;setAudio();save('audio',enabled?1:0);audio.play('ui',.6)}
   function score(){
     $('score').textContent=fmt(sim.points);$('score').classList.toggle('long',sim.points>=10000);$('best').textContent=fmt(best);
     showVoyage();
     if(sim.score&&sim.score<=12&&sim.score%3===0&&!view.reduced){
       $('difficulty').animate([{color:'#ffcf55',scale:1.23},{color:'#ffcf55',scale:1.08,offset:.58},{scale:1}],{duration:1450});
     }
     if(sim.score&&!view.reduced)$('score').animate([{scale:'1',color:'#ffcc47'},{scale:'1.25',offset:.3},{scale:'1'}],{duration:390});
   }
   function event(e){
     const pan=Math.max(-1,Math.min(1,(e.x||0)/view.limit));
     if(e.type==='scenery'){
       const {key,power}=e.hit;
       view.strike(e.hit);
       const sound=({shop:'fryer',lamp:'glass',beacon:'glass',tug:'horn',
         drone:'short',train:'metal',freight:'metal',post:'timber'})[key]||'timber';
       audio.play(sound,power*(key==='train'?.48:.92),pan);
       return;
     }
     if(e.type==='airStun'){view.onAirHit(pan,e.power);return}
     view.event(e);
     audio.play(e.type==='land'?e.grade:e.type,e.power??.94,pan);
     if(!view.reduced&&navigator.vibrate&&lastTouch&&navigator.userActivation?.hasBeenActive){
       const pattern=e.type==='drop'?10:e.type==='impact'&&e.power>.42?(e.rim?8:Math.round(e.power*26)):e.type==='bump'?14:e.type==='ram'?[14,25,35]:e.type==='blast'?[40,42,115]:0;
       if(pattern)navigator.vibrate(pattern);
     }
     switch(e.type){
      case 'swoop':
        if(moving())hint('鸽子从'+(e.dir>0?'左':'右')+'边冲过来了！',1.5,true);
        break;
      case 'ram':
        if(sim.held)hint('稳住吊爪，等箱子停摆',1.45);
        break;
      case 'drop':started=true;$('hint').classList.add('gone');stopInput();break;
      case 'land':grades[e.grade]++;if(sim.points>best){best=sim.points;save('points.best',best)}score();departures();break;
      case 'spawn':wind();buttons();break;
      case 'over':$('game').classList.add('lost');timer=view.shopBroken?2.32:1.55;stopInput();break;
     }
   }
   function modal(lost){
     $('flag').textContent=lost?'DOCK STACK   /   GAME OVER':'DOCK STACK   /   PAUSE';
     $('endTitle').textContent=lost?'炸弹箱落水！':'装卸暂停';
     $('result').textContent=fmt(sim.points);$('history').textContent=fmt(best);
     for(const [grade,count] of Object.entries(grades))$(grade).textContent=count;
     $('resumeBtn').hidden=lost;
     $('retry').className=lost?'action':'drive';
     $('retry').lastChild.nodeValue=lost?'再来一局':'重新开始';
     $('veil').hidden=false;$('menu').inert=true;$('controls').inert=true;
     $(lost?'retry':'resumeBtn').focus({preventScroll:true});
   }
   function dismiss(){
     $('veil').hidden=true;$('menu').inert=false;$('controls').inert=false;
     audio.setPaused(false);last=performance.now();buttons();
   }
   function togglePause(){
     if(finished||sim.phase==='over')return;
     paused=!paused;stopInput();
     if(paused){audio.setPaused(true);modal(false)}
     else{dismiss();audio.play('ui',.6)}
   }
   function restart(){
     paused=finished=false;timer=0;for(const key in grades)grades[key]=0;
     $('game').classList.remove('lost');sim.reset();view.reset();coo=4;started=false;visited=true;
     hintUntil=0;$('hint').classList.add('gone');wind();
     stopInput();dismiss();score();audio.play('reset',.7);view.render(sim,0);
   }
   function drop(){
     if(!moving()||queued)return;
     $('release').classList.add('kick');
     if(view.t-view.spawnAt<.29){queued=true;buttons()}
     else sim.drop();
   }
   $('retry').onclick=restart;$('resumeBtn').onclick=togglePause;$('hold').onclick=togglePause;$('sound').onclick=toggleAudio;
   $('release').onanimationend=()=>$('release').classList.remove('kick');
   let lastTouch=false;
   window.addEventListener('pointerdown',e=>{lastTouch=e.pointerType==='touch';audio.unlock()},true);
   for(const [button,direction] of [[$('goL'),-1],[$('goR'),1]]){
     button.onpointerdown=e=>{
       if(!moving()||e.button!==0)return;
       button.setPointerCapture(e.pointerId);fingers.set(e.pointerId,direction);drive();
     };
     button.onlostpointercapture=button.onpointercancel=button.onpointerup=e=>{if(fingers.delete(e.pointerId))brake()};
     button.onclick=e=>{if(e.detail===0&&moving())target=sim.crane.x+direction*.2};
   }
   $('release').onpointerdown=e=>{if(e.button===0)drop()};
   $('release').onclick=e=>{if(e.detail===0)drop()};
   screen.oncontextmenu=e=>e.preventDefault();
   const canVisit=()=>!paused&&!finished&&sim.phase!=='over'&&!document.hidden;
   function visitHarbor(x,y,touch,probe){
     const hit=view.pokeAt(x,y,touch,probe);
     if(!hit||probe)return hit;
     visited=true;started=true;
     if(!sim.score){$('hint').classList.add('gone');hintUntil=0}
     const pan=Math.max(-1,Math.min(1,x*2/view.w-1));
     if(hit==='shop')audio.play('knock',.9,pan);
     else{audio.play('wings',.84,pan);audio.play('pigeon',.72,pan)}
     if(touch&&!view.reduced&&navigator.userActivation?.hasBeenActive)navigator.vibrate?.(8);
     return hit;
   }
   screen.onpointerdown=e=>{
     if(e.button!==0||drag||!canVisit())return;
     const x=e.clientX,y=e.clientY;
     // Resolve a tap against the last painted frame. Do not retarget the crane
     // when a startled bird has already moved away by the time the finger lifts.
     const touch=e.pointerType!=='mouse';
     if(visitHarbor(x,y,touch,false)){
       // Ignore finger jitter on a poke. A deliberate swipe can still steer.
       if(moving()&&!axis){
         drag={id:e.pointerId,x,y,onBox:false,delta:0,moved:false,threshold:touch?14:7};
         screen.setPointerCapture(e.pointerId);
       }
       return;
     }
     if(!moving())return;
     const [wx,wy]=view.pos(x,y),b=sim.held;
     const onBox=Math.abs(wx-b.x)<b.w*.64&&wy>b.y-1.8&&wy<b.y+b.h*.54;
     drag={id:e.pointerId,x,y,onBox,delta:onBox?sim.crane.x-wx:0,moved:false};
     screen.setPointerCapture(e.pointerId);started=true;clearTip();screen.style.cursor='grabbing';
     if(!onBox)target=wx;
   };
   screen.onpointermove=e=>{
     if(!drag&&e.pointerType==='mouse'){
       screen.style.cursor=canVisit()&&visitHarbor(e.clientX,e.clientY,false,true)?'pointer':'';
     }
     if(!drag||drag.id!==e.pointerId)return;
     if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>(drag.threshold??6)){
       drag.moved=true;screen.style.cursor='grabbing';
     }
     if(drag.moved)target=view.pos(e.clientX,e.clientY)[0]+drag.delta;
   };
   screen.onpointerup=e=>{
     if(drag?.id!==e.pointerId)return;
     const release=drag.onBox&&!drag.moved;drag=null;screen.style.cursor='';if(release)drop();
   };
   screen.onpointercancel=screen.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;screen.style.cursor=''}};
   const horizontal=['KeyA','KeyD','ArrowLeft','ArrowRight'];
   window.addEventListener('keydown',e=>{
     if(e.ctrlKey||e.metaKey||e.altKey)return;
     const k=e.code;
     if(![...horizontal,'Space','Escape','KeyP','KeyR','KeyM','ArrowDown'].includes(k))return;
     if(k==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&(finished||paused))return;
     e.preventDefault();
     if(e.repeat)return;
     audio.unlock();
     if(k==='KeyM'){toggleAudio();return}
     if(k==='KeyR'){restart();return}
     if(k==='Escape'||k==='KeyP'){togglePause();return}
     if(!moving())return;
     if(horizontal.includes(k)){keys.add(k);drive()}
     else if(k==='Space'||k==='ArrowDown')drop();
   });
   window.addEventListener('keyup',e=>{if(keys.delete(e.code))brake()});
   addEventListener('blur',stopInput);
   document.addEventListener('visibilitychange',()=>{
     if(document.hidden&&started&&!paused&&sim.phase!=='over')togglePause();
     last=performance.now();
   });
   const resize=()=>{view.resize();view.render(sim,0)};
   addEventListener('resize',resize);
   new ResizeObserver(resize).observe(screen);
   function loop(now){
     requestAnimationFrame(loop);
     const dt=Math.max(0,Math.min(.08,(now-last)/1000));last=now;
     if(paused||finished||document.hidden)return;
     const x=sim.crane.x;
     if(queued&&view.t-view.spawnAt>=.29)sim.drop();
     if(!visited&&view.t>4.8){
       visited=true;
       if(!started&&moving())hint(tr('intro','visit','点点鸽子，或者敲敲薯条店'),4.3);
     }
     if(hintUntil&&view.t>=hintUntil){hintUntil=0;$('hint').classList.add('gone')}
     // Pier reactions are visual. Keep gravity, cargo and animation on one clock.
     sim.step(dt,{axis,target,limit:view.limit,viewWidth:view.w/view.s,scene:view.contacts});
     const velocity=(sim.crane.x-x)/Math.max(.002,dt);
     audio.motion(velocity/3.8,dt);
     view.drive(velocity,dt);
     view.render(sim,dt);course();
     if((coo-=dt)<0){
       if(view.dockY<view.h&&sim.phase==='aim')audio.play('pigeon',.52,Math.random()-.5);
       coo=8+Math.random()*12;
     }
     if(sim.phase==='over'&&(timer-=dt)<=0){finished=true;modal(true)}
   }
   setAudio();score();wind();buttons();view.resize();view.render(sim,0);$('boot').hidden=true;
   requestAnimationFrame(loop);
 }
 start().catch(err=>{
   console.error(err);$('boot').textContent='码头装载失败，请刷新重试。';
 });
})();
