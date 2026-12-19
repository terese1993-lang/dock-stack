(() => {
 'use strict';
 const urls={harbor:'art/harbor.webp',mobile:'art/mobile.webp',machine:'art/machine.webp',bomb:'art/variety.webp',shop:'art/shop.webp'};
 const crates=[[94,35,466,268],[721,81,637,229],[147,338,308,296],[585,393,885,244],[196,663,214,336],[849,732,350,243]];
 const centers=[.157,.16,.128,.146,.105,.148];
 const cargo=[];
 const {sin,cos,PI,min,max,abs,exp}=Math;
 const clamp=(x,lo=0,hi=1)=>max(lo,min(x,hi)),ease=x=>(x=clamp(x),x*x*(3-2*x));
 function spot(c,x,y,r,rgb,alpha){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(.4,'rgba('+rgb+','+alpha*.42+')');g.addColorStop(1,'rgba('+rgb+',0)');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 function line(c,x,y,a,b,w,tint){
   c.lineWidth=w;c.strokeStyle=tint;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
 }
 function plate(c,x,y,w,h,r,fill,edge){
   c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.lineTo(x+w,y+r);c.lineTo(x+w,y+h-r);c.lineTo(x+w-r,y+h);
   c.lineTo(x+r,y+h);c.lineTo(x,y+h-r);c.lineTo(x,y+r);c.closePath();c.fillStyle=fill;c.fill();
   if(edge){c.lineWidth=.025;c.strokeStyle=edge;c.stroke()}
 }
 function canvas(w,h){const layer=document.createElement('canvas');layer.width=w;layer.height=h;return layer}
 // Each grade has one small high-resolution stamp. Only the sprite moves
 // during the score animation, including on high-density phone screens.
 const awards=new Map();
 function awardStamp(points){
   if(awards.has(points))return awards.get(points);
   const layer=canvas(480,224),c=layer.getContext('2d'),word='+'+points;
   const [rim,face,low,side]=points===100?['#fffbd9','#ffe582','#ffb637','#88411d']:
     points===60?['#e3fff0','#aaffdc','#67dfbe','#256153']:['#ffefd6','#ffba86','#fa8952','#913d27'];
   c.font='italic 900 128px "Arial Black",Arial,sans-serif';
   c.lineJoin='round';c.textAlign='center';c.translate(240,162);
   c.strokeStyle='#081d1e';c.lineWidth=20;
   c.strokeText(word,0,12);c.strokeText(word,0,0);
   c.fillStyle=side;c.fillText(word,0,9);
   c.fillStyle=rim;c.fillText(word,-1,-3);
   const paint=c.createLinearGradient(0,-96,0,1);
   paint.addColorStop(0,rim);paint.addColorStop(.22,face);
   paint.addColorStop(.67,face);paint.addColorStop(1,low);
   c.fillStyle=paint;c.fillText(word,0,1);
   awards.set(points,layer);return layer;
 }
 const art={};
 // Sweep the box and the bird together. Both may travel a full bird width
 // between frames, in opposite directions. Coordinates are CSS pixels.
 function touches(load,parts,previous=parts){
   const {x,y,dx,dy,a,da,hw,hh,radius}=load;
   for(let i=0;i<parts.length;i++){
     const p=parts[i],old=previous[i]||p;
     const rx=old.x-x,ry=old.y-y,mx=p.x-old.x-dx,my=p.y-old.y-dy;
     const extent=radius+max(p.r,old.r);
     if(abs(rx)>extent+abs(mx)||abs(ry)>extent+abs(my))continue;
     const travel=Math.hypot(mx,my)+radius*abs(da);
     const steps=clamp(Math.ceil(travel/max(1,p.r*.7)),1,48);
     for(let j=0;j<=steps;j++){
       const f=j/steps,angle=a+f*da,u=cos(angle),v=sin(angle);
       const px=rx+f*mx,py=ry+f*my,r=old.r+(p.r-old.r)*f;
       if(max(0,abs(px*u+py*v)-hw)**2+max(0,abs(py*u-px*v)-hh)**2<=r*r)return true;
     }
   }
   return false;
 }
 class Port{
  static async load(){
    await Promise.all(Object.entries(urls).map(async ([key,path])=>{
      const img=new Image();img.src=path;await img.decode();art[key]=img;
    }));
    // Keep emblems and rivets in proportion when the panel around them is wider.
    crates.forEach(([x,y,w,h],i)=>{
      const panel=canvas([380,415,316,636,227,320][i],h),cw=panel.width;
      const a=panel.getContext('2d'),r=13;
      a.beginPath();a.moveTo(r,0);a.lineTo(cw-r,0);a.lineTo(cw,r);a.lineTo(cw,h-r);a.lineTo(cw-r,h);a.lineTo(r,h);a.lineTo(0,h-r);a.lineTo(0,r);a.clip();
      a.imageSmoothingQuality='high';
      if(i===1||i===3){
        const icon=i===1?161:151,edge=(w-icon)/2,dst=(cw-icon)/2;
        a.drawImage(art.bomb,x,y,edge+1,h,0,0,dst+1,h);
        a.drawImage(art.bomb,x+w-edge-1,y,edge+1,h,cw-dst-1,0,dst+1,h);
        a.drawImage(art.bomb,x+edge,y,icon,h,dst,0,icon,h);
      }else a.drawImage(art.bomb,x,y,w,h,0,0,cw,h);
      cargo.push(panel);
    });
  }
  constructor(screen,next){
    this.cv=screen;this.c=screen.getContext('2d',{alpha:false});this.next=next.getContext('2d');
    this.contacts=new HarborContacts();this.shop=new FryShop();this.pier=new Breakwater();
    this.birds=new DockPigeons();this.harbor=new HarborLife();this.fx=new DockFX();this.reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.clock=0;
    this.reset();this.resize();
    // The score grows and localizing the wordmark can move the readouts.
    // Track their actual bounds without a layout read on every physics step.
    if(typeof ResizeObserver!=='undefined'){
      this.watchHud=new ResizeObserver(()=>this.measureHud());
      for(const [el] of this.hud)if(el)this.watchHud.observe(el);
    }
  }
  reset(){
    this.t=this.ascend=this.x=this.shock=this.sunken=0;this.release=this.flash=this.blast=null;
    this.power=this.velocity=this.spin=0;this.bumpAt=this.brakeAt=this.hitAt=-2;
    this.falls=new WeakMap();this.airParts=new Map();this.scarePower=this.wind=this.dust=0;this.hit=null;
    this.contacts.reset();this.shop.reset();this.pier.reset();this.shopBroken=false;
    this.flyers=this.harbor.resetFlight();
    this.birds.reset();this.fx.reset();this.kind=-1;this.spawnAt=-2;this.zoom=1;
  }
  measureHud(){
    this.hud=['wordmark','tally','cargo'].map(id=>{
      const el=document.getElementById(id);return [el,el?.getBoundingClientRect()];
    });
  }
  resize(){
    const w=this.w=this.cv.clientWidth||innerWidth,h=this.h=this.cv.clientHeight||innerHeight;
    this.portrait=w/h<.92;
    const d=this.d=min(window.devicePixelRatio||1,2,Math.sqrt(3350000/(w*h)));
    this.cv.width=Math.round(w*d);this.cv.height=Math.round(h*d);
    this.measureHud();
    this.s0=min(w/9.27,h*(this.portrait?.070:h<540?.079:.084));
    // Keep the moving landing surface and its direction lights above the thumb pads.
    // Read the live layout only on resize or a host safe-area change.
    const pad=document.getElementById('controls')?.getBoundingClientRect().top||h;
    this.padTop=pad;
    const bottom=Math.max(h*.59,pad-1.58*this.s0-8);
    this.base=min(h*(h<540?.73:this.portrait?.736:.738),bottom);
    this.falls=new WeakMap();this.airParts=new Map();
    this.c.imageSmoothingQuality='medium';
    this.bg=canvas(this.cv.width,this.cv.height);
    const c=this.bg.getContext('2d'),img=this.portrait?art.mobile:art.harbor;
    c.scale(d,d);c.imageSmoothingQuality='high';
    const dw=this.portrait?w:max(w,h*1.35),dh=this.portrait?h:max(h,w*.464);
    // Keep the far bank above the foreground waterline on ultrawide screens too.
    const shore=img.height*(this.portrait?.77:.809),horizon=min(h*.746,this.base+h*.022),top=min(0,horizon-dh*.81);
    this.city={dw,top,span:horizon-top};
    c.drawImage(img,0,0,img.width,shore,(w-dw)/2,top,dw,horizon-top);
    c.drawImage(img,0,shore-1,img.width,img.height-shore+1,(w-dw)/2,horizon-1,dw,h-horizon+2);
    const tint=c.createLinearGradient(0,0,0,h);
    tint.addColorStop(0,'#04232266');tint.addColorStop(.47,'#06313236');tint.addColorStop(.8,'#00242460');tint.addColorStop(1,'#001314a0');
    c.fillStyle=tint;c.fillRect(0,0,w,h);
    const vignette=c.createRadialGradient(w*.5,h*.44,0,w*.5,h*.44,Math.hypot(w,h)*.56);
    vignette.addColorStop(.18,'#051b1a00');vignette.addColorStop(1,'#03121299');c.fillStyle=vignette;c.fillRect(0,0,w,h);
  }
  // Pick against the current drawing, including the counter's walking pigeon.
  // Art coordinates come from the same crop and zoom as the collision panels.
  pokeAt(x,y,touch,probe=false){
    if(this.birds.poke(x,y,this.flyers,this.t,this.w,this.h,touch?12:4,probe))return 'bird';
    const layout=this.contacts.layout;
    if(!layout||this.shopBroken)return null;
    const {sx,sy,a}=layout, u=(x-sx)/a,v=(y-sy)/a+590;
    const pad=(touch?6:2)/a;
    const hit=(l,t,r,b)=>u>=l-pad&&u<=r+pad&&v>=t-pad&&v<=b+pad;
    if(!hit(46,235,967,583)&&!hit(262,25,591,250)&&!hit(575,158,953,283)&&!hit(85,50,230,238))return null;
    if(probe||this.shop.knock(u,v))return 'shop';
    return null;
  }
  strike({kind,key,x,y,power}){
    const layout=this.contacts.layout;
    if(!layout)return;
    const {sx,sy,a,dx,dy,b}=layout;
    if(key==='shop'){
      this.shopBroken=true;
      this.shop.hit((x-sx)/a,(y-sy)/a+590,power,kind);
    }else if(key==='leftPier'){
      this.pier.hit(kind,(x-sx)/a,(y-sy)/a+590,power);
    }else if(['rightPier','lamp','post'].includes(kind)){
      this.pier.hit(kind,(x-dx)/b,(y-dy)/b+284,power);
    }
  }
  beacon(c,x,y,s){
    const hit=this.contacts.hits.get('beacon');
    this.contacts.rect('beacon',x-s*35,y-s*60,x+s*35,y+s*62);
    const flicker=hit&&hit.age<.35&&sin(66*hit.age)>.2;
    if(hit)y+=s*23*ease(hit.age/.24);
    // Enamel berth sign bolted to the right-hand warehouse, with bent glass tubing.
    c.save();c.translate(x,y);c.transform(s,-.12*s,0,s,0,0);
    for(const yy of [-44,44]){
      line(c,-33,yy,72,yy,8,'#081410');line(c,-33,yy-3,72,yy-3,2,'#524a33');
    }
    c.lineWidth=2;c.strokeStyle='#091514';c.beginPath();c.moveTo(17,36);c.bezierCurveTo(27,147,50,89,59,-15);c.stroke();
    c.globalAlpha=.89;
    c.fillStyle='#101e1b';c.fillRect(-35,-60,70,120);
    c.strokeStyle='#445148';c.strokeRect(-34,-59,66,117);
    c.globalAlpha=1;
    if(hit&&!flicker){
      c.strokeStyle='#385850';c.lineWidth=2;
      for(let i=0;i<6;i++)line(c,-16+6*i,-37,10+5*i,24,1.6,'#30473e');
      line(c,-35,-21,9,4,2,'#091b19');line(c,9,4,-12,58,2,'#091b19');
      c.restore();return;
    }
    spot(c,0,0,108,'0,222,186',.13);
    c.lineJoin=c.lineCap='round';
    const tubes=new Path2D('M-27 -38V-53H27V-22 M-27 14V50H12M23 50H27V15 M-17 0L-16 -9L-23 -6Q-17 11 0 12Q17 11 23 -6L16 -9L17 0 M0 7V-27 M-13 -18H13 M0 -27A6.5 6.5 0 1 1 .1 -27 M-16 21H-6L-5 23V38L-7 40H-16L-18 38V23Z M3 21H17L7 40');
    c.shadowColor='#3affca';c.shadowBlur=11*s;c.strokeStyle='#14b795';c.lineWidth=3.1;c.stroke(tubes);
    c.shadowBlur=5*s;c.lineWidth=1.42;c.strokeStyle='#a9ffe5';c.stroke(tubes);
    c.restore();
  }
  event(e){
    const t=this.t;
    switch(e.type){
      case 'drop':this.release={...e,t};this.shock=.056;break;
      case 'ram':this.shock=max(this.shock,.10*e.power);break;
      case 'bump':this.bumpAt=t;this.shock=max(this.shock,e.power*.087);break;
      case 'spawn':this.release=null;this.spawnAt=t;break;
      case 'impact':
        // A crate tipping past the rim already rolls hard. Keep the pier still.
        this.fx.emit(e);
        if(!e.rim)this.shock=max(this.shock,e.power*.145);
        this.hitAt=t;this.hit=e;break;
      case 'land':this.flash={...e,t};break;
      case 'blast':this.shock=.21;this.sunken=e.id;this.blast={...e,y:1.5,t};this.fx.emit(this.blast);break;
    }
    // Defer the flock response until contact with the falling cargo has been tested.
    if(e.type==='blast')this.scarePower=1;
    else if(e.type==='land'&&abs(e.x)>1.75&&this.dockY<this.h)this.scarePower=.36;
  }
  checkBirds(boxes){
    const {s,w,h,birds,seats}=this;
    if(this.blast&&!this.scarePower)return;
    const previous=this.airParts;
    this.airParts=new Map();
    const flying=birds.airborneTargets();
    for(const b of this.flyers){
      if(!b.stun)flying.push({bird:b,x:b.x,y:b.y,parts:b.parts()});
    }
    for(const target of flying){
      const key=target.bird??target.index;
      target.previous=previous.get(key);
      this.airParts.set(key,target.parts);
    }
    // Use the unshaken projection so camera feedback cannot manufacture hits.
    for(const box of boxes){
      if(box.vy<=.12){this.falls.delete(box);continue}
      const sinking=box.id===this.sunken;
      const end={x:w*.5+((sinking?this.blast.x:box.x)-this.x)*s,
                 y:this.base+((sinking?1.5:box.y)+this.ascend)*s,a:box.a};
      const start=this.falls.get(box)||end;
      this.falls.set(box,end);
      const hw=box.w*s*.5,hh=box.h*s*.5;
      const load={...start,dx:end.x-start.x,dy:end.y-start.y,da:end.a-start.a,
                  hw,hh,radius:Math.hypot(hw,hh)};
      const power=clamp(Math.hypot(box.vx,box.vy)/11,.35,1);
      for(const target of flying){
        const {x,y,parts,bird,index}=target;
        if(x<0||x>w||y<0||y>h||!touches(load,parts,target.previous))continue;
        const hit=bird?bird.stunAt(this.t,w,h,power,end.x,hw,hh,end.a,box.vx*s):birds.hitAirborne(index,power);
        if(hit)this.onAirHit?.(2*x/w-1,power);
      }
      for(const [i,spot] of seats.entries()){
        if(spot.y-spot.size>h||!birds.canHit(i)||!touches(load,birds.hurtboxes(i)))continue;
        if(birds.hit(i,spot.x<w*.5?1:-1,power))this.onBirdHit?.(2*spot.x/w-1,power);
      }
    }
    if(this.scarePower&&birds.scare(this.scarePower))this.onWings?.();
    this.scarePower=0;
  }
  pos(x,y){return [(x-this.ox)/this.s,(y-this.oy)/this.s]}
  drive(v,dt){
    if(abs(this.velocity)>1.4&&abs(v)<.82)this.brakeAt=this.t;
    this.velocity=v;
    this.power+=(min(abs(v)/4,1)-this.power)*(1-exp(-dt*18));
    this.spin+=dt*(this.power*10+1.2);
  }
  render(sim,dt){
    this.t+=dt;
    this.clock+=dt;
    const {w,h,c,t,d,s0}=this;
    if(this.kind!==sim.nextKind){
      this.kind=sim.nextKind;const n=this.next;n.clearRect(0,0,158,108);
      const [width,height]=sim.nextSize??[2.12,1.5],pw=width*55,ph=height*55;
      n.imageSmoothingQuality='high';n.drawImage(cargo[this.kind],79-pw/2,54-ph/2,pw,ph);
    }
    // A dead zone leaves the camera still while the player is lining up a drop.
    const chase=1-exp(-dt*9);
    const tower=max(0,-sim.top),extra=max(0,tower-4.85);
    const fit=(this.base-h*(this.portrait?.215:.016))/(min(4.85,tower)+(this.portrait?7.8:8.6));
    const deckX=sim.samplePlatformX();
    let tx=0,track=extra;
    const boxes=sim.sampleBoxes();
    const focus=this.blast||boxes.reduce((out,b)=>{
      if(b.vy>1.45&&(b.y>sim.top+.1||abs(b.x-deckX)>2.65&&b.y>sim.top-2.5)&&(!out||b.y>out.y))return b;
      return out
    },null);
    if(focus){
      // Lead a fast fall by the camera's response time. Stop at the water, never above it.
      track=min(extra,max(0,-focus.y-2.2-(focus.vy||0)*.14));
      // Only pan for a load that would otherwise leave the viewport.
      const edge=w*.5/(s0*this.zoom)-.55;
      tx=focus.x-clamp(focus.x,-edge,edge);
    }
    this.x+=(tx-this.x)*(1-exp(-dt*11));
    this.ascend+=(track-this.ascend)*(focus?1-exp(-dt*15):chase);
    if(focus)this.ascend=min(this.ascend,max(0,-focus.y+.5));
    this.zoom+=(min(1,fit/s0)-this.zoom)*chase;
    this.shock*=exp(-dt*10);
    const s=this.s=s0*this.zoom,amp=this.reduced?0:this.shock*s;
    // Let a crate overhang the edge while keeping its suspension visible.
    this.limit=max(3.2,w*.5/s-.46);
    this.wind+=((sim.windDrift||0)-this.wind)*(1-exp(-dt*4.8));
    this.dust+=dt*(.24+this.wind*3);
    const rise=this.ascend;
    const ox=this.ox=w*.5-this.x*s+sin(t*92)*amp,oy=this.oy=this.base+rise*s+cos(t*115)*amp;
    c.setTransform(1,0,0,1,0,0);c.drawImage(this.bg,0,0);c.setTransform(d,0,0,d,0,0);
    this.contacts.begin(this,dt);
    this.shop.update(dt,this.reduced);this.pier.update(dt,this.reduced);
    this.industry();
    if(w/h>1.2&&h>500)this.beacon(c,w*.932,h*.396,h*.00094);
    // Only the strip of tug visible beyond the deck can be struck. Keep the
    // world's projection unchanged for all of the actual collision tests.
    const harborScene=this.harborScene??=Object.create(this.contacts);
    harborScene.ox=this.contacts.ox+deckX*s;
    this.harbor.draw(c,w,h,this.clock,this.portrait,this.reduced,harborScene);
    const gap=max(.30*h,this.base+(rise+sim.top-2.72)*s);
    this.harbor.updateFlight(t,dt,w,h,gap,s,sim.phase==='over');
    this.district(dt,clamp(rise*s0*.31,0,.54*h),boxes);
    for(const b of this.flyers)if(!b.stun)this.birds.drawFlyer(c,b,this.reduced);
    c.save();c.translate(ox,oy);c.scale(s,s);
    if(oy<h+1.65*s)this.barge(c,deckX,sim.tide);
    for(const box of boxes){
      if(box.id===this.sunken||box.y*s+oy>h+2*s||box.y*s+oy< -2*s)continue;
      this.box(c,box);
    }
    this.grab(c,sim);
    if(sim.raider)this.birds.drawRaider(c,sim.raider,s,this.reduced);
    if(this.hit&&t-this.hitAt<.28&&this.hit.power>.32){
      const k=(t-this.hitAt)/.28,hit=this.hit;
      for(const j of [-1,1]){
        for(let i=0;i<4;i++)spot(c,hit.x+j*(.24*i+k*(1+.18*i)),hit.y-.03-k*.16*i,.16+.3*k,'206,209,177',.29*(1-k)*hit.power);
      }
    }
    if(oy<h)this.water(c,boxes,deckX);
    this.fx.draw(c,dt);
    c.restore();
    this.contacts.draw(c,this.reduced);
    const layout=this.contacts.layout;
    this.pier.drawFront(c,art.shop,layout);
    this.shop.drawFront(c,art.shop,layout.sx,layout.sy,layout.a);
    this.birds.drawFront(c,this.seats);
    for(const b of this.flyers)if(b.stun)this.birds.drawFlyer(c,b,this.reduced);
    // A compact screen can put the hanging load near a readout. Clear its silhouette.
    for(const [el,bounds] of this.hud){
      if(!bounds)continue;
      const b=sim.held;
      el.classList.toggle('clearance',!!(b&&sim.phase==='aim'&&oy+(b.y-b.h/2-1.32)*s<bounds.bottom+3
        &&oy+(b.y+b.h/2)*s>bounds.top-3
        &&ox+(b.x+b.w/2+.15)*s>bounds.left&&ox+(b.x-b.w/2-.15)*s<bounds.right));
    }
    if(this.flash&&!this.blast){
      const f=this.flash,k=(t-f.t)/.95;
      if(k>1)this.flash=null;
      else{
        const labelX=boxes[f.id-1]?.x??f.x;
        c.save();c.translate(ox+labelX*s,oy+(f.y-1.44-ease(k)*.77)*s);
        const kick=this.reduced?1:1+.33*sin(min(1,k*3.5)*PI);
        c.scale(kick,kick);c.globalAlpha=min(1,(1-k)*3);
        const stamp=awardStamp(f.gain),unit=clamp(s*.63,24,53)/128;
        c.drawImage(stamp,-240*unit,-162*unit,stamp.width*unit,stamp.height*unit);
        c.restore()
      }
    }
  }
  industry(){
    const {c,w,h,portrait,city:{dw,top,span}}=this;
    const t=this.reduced?0:this.clock;
    const sy=top+span;
    // Painted water, sampled from the back buffer in rippling horizontal strips.
    if(!this.reduced){
      c.save();c.globalAlpha=.55;
      for(let i=0;i<43;i++){
        const depth=(i+.5)/43, y=sy+h*.246*depth**1.36;
        const size=max(1,depth*h*.005),ofs=sin(i*2.7+t*(1.3+depth))*depth*.009*w;
        c.drawImage(this.bg,0,y*this.d,this.bg.width,size*this.d,ofs,y,w,size);
      }
      c.restore();
    }
    const px=x=>w*.5+(x-.5)*dw,py=y=>top+span*y;
    const scale=portrait?min(w/900,h/1300):min(dw/1500,h/820);
    // Moving lights and cars on the viaduct.
    c.save();
    const tx=px(portrait?.331:.382),ty=py(portrait?.945:.858);
    const brake=this.contacts.hits.get('train')?.age;
    c.translate(tx,ty);c.scale(scale,scale);
    const length=dw*(portrait?.385:.298)/scale,train=((t+5)%23)/23*(length+530)-160;
    c.beginPath();c.rect(0,-90,length,95);c.clip();
    for(let i=0;i<5;i++){
      const x=train-i*52;if(x< -50||x>length+50)continue;
      const opacity=.75*clamp(min(x+36,length-x)/80);
      if(opacity>.1)this.contacts.rect('train',tx+max(0,x-49)*scale,ty-15*scale,tx+min(length,x)*scale,ty);
      c.save();c.translate(x,0);
      c.globalAlpha=opacity;
      if(brake!=null){
        c.translate(0,-11*exp(-4*brake)*abs(sin(21*brake-i*.47)));
        c.fillStyle='#fd7131';c.fillRect(-31,-17,7,2);
      }
      c.fillStyle='#365554';c.fillRect(-49,-12,48,11);
      c.fillStyle='#506965';c.fillRect(-47,-15,42,3);
      c.fillStyle='#294a46';c.fillRect(-52,-4,53,3);
      for(let j=0;j<5;j++){
        c.fillStyle=(j+i)%4?'#e8c57b':'#719386';c.fillRect(-44+8*j,-10,4.7,4.2);
      }
      if(!i){spot(c,-1,-6,23,'255,199,99',.54);c.fillStyle='#ffdf90';c.fillRect(-3,-8,3,4)}
      c.restore();
    }
    c.restore();
    // The farther crane works its own freight line. The counterweight and signal
    // stay behind the in-play layer, and the hoist lowers on a separate cycle.
    const ax=px(portrait?.729:.711),ay=py(portrait?.789:.551);
    c.save();c.translate(ax,ay);c.scale(scale,scale);c.globalAlpha=.73;
    const tug=this.contacts.hits.get('freight');
    const kick=tug&&!this.reduced?sin(tug.age*10.3)*exp(-tug.age*1.35)*tug.side:0;
    const drop=37+(portrait?48:91)*(.5+.5*cos(.59*t)),dx=sin(t*.83)*4+kick*46;
    this.contacts.rect('freight',ax+(dx-26)*scale,ay+(drop+6)*scale,ax+(dx+26)*scale,ay+(drop+31)*scale);
    this.contacts.rect('freight',ax-4*scale,ay-2*scale,ax+4*scale,ay+drop*scale);
    for(const d of [-3,3]){
      line(c,d,0,dx+d,drop,1.3,'#294845');
      line(c,dx+d,drop,dx+d*6,drop+10,1.5,'#304e48');
    }
    c.fillStyle='#243d38';c.fillRect(dx-4,drop-5,8,9);
    c.fillStyle='#5d5340';c.fillRect(dx-26,drop+10,52,21);
    c.fillStyle='#86664c';c.fillRect(dx-25,drop+11,50,2);
    for(let i=-22;i<26;i+=5){c.fillStyle='#41473c';c.fillRect(dx+i,drop+14,2,16)}
    c.fillStyle='#d6985c';c.fillRect(dx+14,drop+15,8,4);
    spot(c,0,0,16,'255,112,38',.4+.36*sin(3*t));
    c.fillStyle='#ffc676';c.fillRect(-2,-2,4,4);c.restore();
    // Localized plumes follow the painted chimney stacks and bend downwind.
    for(const [x,y,m] of (portrait?[[.695,.755,.93],[.24,.854,.52]]:[[.679,.45,1],[.304,.675,.72],[.203,.56,.46]])){
      for(let j=0;j<14;j++){
        const q=(t*.138+j/14)%1;
        const u=px(x)+m*scale*((30+175*this.wind)*q+10*sin(12*q+t)),v=py(y)-scale*m*155*q;
        spot(c,u,v,(16+56*q)*scale*m,'147,171,150',.17*sin(PI*q));
      }
    }
  }
  district(dt,rise,boxes){
    const {c,w,h,t,portrait}=this;
    const unit=min(w,h),u=unit/800;
    // Small, irregular strands of reflected light on the estuary.
    for(let i=0;i<72;i++){
      const f=((i*97)%73)/73,y=h*(.811+.18*f);
      const x=w*(.035+((i*31)%71)/76)+sin(t*1.8+i)*unit*.012;
      c.fillStyle=i%5?'#a2f7d51d':'#ffc07545';c.fillRect(x,y+sin(t*1.2+i)*u,(5+f*33+sin(t*1.7+i)*6)*u,max(.64,u*1.5));
    }
    for(let i=0;i<(portrait?25:52);i++){
      const f=i%5/5,cycle=31+f*17;
      const x=w*(((i*.343+this.dust/cycle)%1+1)%1),y=h*(.78-(i*.731+t/(cycle*1.7))%.78)+sin(t*(.5+f)+i)*13;
      c.globalAlpha=(.15+.18*(1+sin(i+t*1.52)));c.fillStyle=i%3?'#d7eed7':'#ffcb73';
      c.fillRect(x,y,u*(1.3+1.8*f),u*(1.2+f));
    }
    c.globalAlpha=1;
    const shopW=portrait?min(.368*w,.265*h):min(.355*w,.59*h),sx=-shopW*(portrait?.155:.115),sy=min((portrait?.822:.817)*h,this.base+1.82*this.s,portrait?this.padTop-11:h)+rise;
    const dockW=portrait?w*.297:min(w*.29,h*.53),dx=w-dockW*(portrait?.93:.98),dy=min(.838*h,this.base+1.63*this.s,portrait?this.padTop-11:h)+rise;
    this.dockY=sy;
    const a=shopW/1199,b=dockW/1199;
    this.contacts.docks({sx,sy,a,dx,dy,b});
    if(sy<h+shopW){
      if(!this.shopBroken)for(let i=0;i<11;i++){
        const age=(i/11+t*.235)%1;
        spot(c,sx+a*(140+age*224+sin(age*12)*37),sy-a*(530+age*390),a*(31+age*134),'200,221,197',.2*(1-age));
      }
      // The timber continues below the sprited band into shadow and water.
      for(const [x,y,scale,posts,top] of [[sx,sy,a,[44,271,493,808,1113],50],[dx,dy,b,[67,251,344,445,609,951,1068],76]]){
        for(const p of posts){
          c.fillStyle='#0f1a18';c.fillRect(x+(p-26)*scale,y+top*scale,52*scale,h);
          c.fillStyle='#26332b';c.fillRect(x+(p-23)*scale,y+top*scale,8*scale,h);
        }
      }
      const thief=this.birds.birds[0]?.flight;
      this.shop.draw(c,art.shop,sx,sy,a,this.reduced?0:t,
        thief?.trip&&!thief.flee&&thief.age>1&&thief.age<2.12);
      this.pier.drawRight(c,art.shop,dx,dy,b);
      c.globalCompositeOperation='screen';
      if(!this.shopBroken)spot(c,sx+480*a,sy-211*a,a*300,'255,149,18',.16+.036*sin(4*t));
      if(!this.shopBroken)spot(c,sx+426*a,sy-441*a,a*283,'255,126,0',.13+.05*sin(4.25*t));
      if(!this.pier.damage.lamp)spot(c,dx+1104*b,dy-178*b,b*219,'255,158,38',.30+.043*sin(t*5));
      c.globalCompositeOperation='source-over';
    }
    const z=clamp(unit*.052,19,58);
    const seats=portrait?[
      {x:sx+757*a,y:sy-423*a,size:z*.88,face:-1},
      {x:dx+216*b,y:dy,size:z,face:1}
    ]:[
      {x:sx+734*a,y:sy-423*a,size:z*.88,face:-1},
      {x:sx+1026*a,y:sy+1,size:z*.94,face:-1},
      {x:dx+123*b,y:dy,size:z,face:1},
      {x:dx+753*b,y:dy-99*b,size:z*.84,face:-1}
    ];
    this.seats=seats;
    // Let the roof bird react to direct contact before it takes flight.
    const startled=this.shop.age>(this.birds.birds[0]?.flight?.trip ? .07 : .145);
    this.birds.snack(sx,sy,a,startled,this.reduced);
    this.birds.draw(c,dt,seats,()=>this.checkBirds(boxes));
  }
  water(c,boxes,deckX=0){
    const {s,t,ox,oy,h,w,bg,d}=this;
    const y=oy+1.5*s;
    if(y>h+2)return;
    c.save();c.setTransform(d,0,0,d,0,0);
    // Refraction progressively covers immersed cargo and the base of the pilings.
    const deck=ox+deckX*s;
    const L=max(0,deck-2.05*s),R=min(w,deck+2.05*s);
    for(const b of boxes){
      if(b.y<.1||b.id===this.sunken)continue;
      const center=ox+b.x*s, l=clamp(center-1.72*s,0,w),r=clamp(center+1.72*s,0,w);
      if(l>=r)continue;
      const y0=y-.08*s;
      c.save();c.globalAlpha=.78;
      c.translate(center,oy+b.y*s);c.rotate(b.a);
      c.beginPath();c.rect(-.5*b.w*s,-.5*b.h*s,b.w*s,b.h*s);c.clip();
      c.setTransform(d,0,0,d,0,0);
      if(y0<h)c.drawImage(bg,l*d,y0*d,(r-l)*d,(h-y0)*d,l,y0,r-l,h-y0);
      c.restore();
      const radius=clamp(b.y+.08)*.84*s;
      for(let j=0;j<15;j++){
        const u=sin(12*j+4*t);
        c.fillStyle=j%4?'#a7d7b383':'#e0e6cba6';
        c.fillRect(center+u*radius-.08*s,y0+cos(j*33+t*3)*.06*s,radius*(.06+.22*abs(u)),1.3);
      }
    }
    if(R>L&&h>y){
      c.globalAlpha=.72;
      c.drawImage(bg,L*d,y*d,(R-L)*d,(h-y)*d,L,y,R-L,h-y);
      for(let i=0;i<28;i++){
        const f=i/28,yy=y+i*.024*s,ofs=.055*sin(t*3+i*.92)+.035*cos(7*i+t);
        if(yy>=h)break;
        c.globalAlpha=(1-f)*(.22+.09*cos(t*4+i*.74));
        c.drawImage(art.machine,0,904+(1-f)*185,1254,7,deck+(-2.4+ofs)*s,yy,4.8*s,.024*s);
      }
      for(const j of [-1,1]){
        for(let i=0;i<18;i++){
          c.globalAlpha=.26*(.55+.45*sin(t*3+i*17));
          c.fillStyle=i%3?'#86ffe7':'#ffd795';
          c.fillRect(deck+s*(1.9*j+.18*cos(i*13+t*2)-.22),y+i*.036*s,s*(.24+.24*sin(i*44+t)),1.75);
        }
      }
    }
    c.restore();
  }
  barge(c,x,tide){
    const {vx,stage}=tide;
    const t=this.reduced?0:this.t, speed=min(1,abs(vx)/.74), dir=vx<0?-1:1;
    c.save();c.translate(x,0);c.lineJoin='round';c.lineCap='round';
    // The wheelhouse and mast sit on the far gunwale, behind the cargo lane.
    c.lineCap='round';
    for(let i=0;i<5&&!this.reduced;i++){
      const p=(t*(stage?.66:.24)+.2*i)%1;
      const dx=-2.15-dir*p*(.12+speed*.53)+.058*sin(t*1.6+i);
      c.fillStyle='rgba(179,205,187,'+(.25*(1-p)*(stage?1:.45))+')';
      c.beginPath();c.arc(dx,-1.04-.7*p,.064+p*.105,0,PI*2);c.fill();
    }
    plate(c,-2.27,-1.02,.22,1.07,.04,'#1c3130','#0e1d1d');
    c.fillStyle='#ae4c2e';c.fillRect(-2.27,-.93,.22,.18);
    line(c,-2.3,-1.03,-2.02,-1.03,.07,'#0e201f');
    line(c,-1.76,-.74,-1.76,-1.47,.04,'#0a1e1d');
    line(c,-1.98,-1.15,-1.54,-1.15,.034,'#dfbe76');
    line(c,-2.14,-.77,-1.76,-1.42,.014,'#0b1d1b');
    line(c,-1.76,-1.42,-1.43,-.77,.014,'#0b1d1b');
    c.fillStyle='#df6a39';
    c.beginPath();c.moveTo(-1.74,-1.4);c.lineTo(-1.3,-1.29+.043*sin(8*t));c.lineTo(-1.74,-1.2);c.fill();
    plate(c,-2.09,-.75,.83,.86,.05,'#0b2426','#0b1b1a');
    plate(c,-2.05,-.72,.75,.74,.03,'#c6ae79','#172523');
    plate(c,-2.08,-.67,.83,.36,.04,'#193c3d','#132422');
    for(let i=0;i<3;i++){
      const u=-2.02+i*.252;
      plate(c,u,-.632,.193,.223,.014,i===2?'#ffca65':'#eeb35b','#081f20');
      line(c,u+.028,-.563,u+.158,-.563,.054,'#ffedac');
      line(c,u+.023,-.411,u+.136,-.624,.028,'#874626');
    }
    line(c,-2.15,-.78,-1.16,-.78,.105,'#112423');
    line(c,-2.12,-.811,-1.18,-.811,.042,'#8b9e83');
    line(c,-2.02,-.23,-1.34,-.23,.042,'#8e4e2e');
    spot(c,-1.66,-.51,.67,'255,177,72',.2);
    plate(c,-1.98,-.94,.14,.12,.02,stage?'#7affd1':'#ffb238','#152421');
    spot(c,-1.9,-.89,.34,stage?'59,255,222':'255,168,26',.48+.21*sin(4*t));
    for(let i=0;i<4;i++){
      const u=1.65+.212*i;
      line(c,u,-.19,u,.09,.036,'#132929');
    }
    line(c,1.65,-.21,2.29,-.21,.04,'#b3b185');
    // The deck shares the 4.8 m collision surface.
    
    c.beginPath();c.moveTo(-2.39,.12);c.lineTo(2.3,.12);c.lineTo(2.49,.025);
    c.bezierCurveTo(2.32,.79,2.22,1.22,1.85,1.53);
    c.lineTo(-1.91,1.53);c.bezierCurveTo(-2.26,1.12,-2.38,.75,-2.39,.12);
    c.closePath();
    const hull=c.createLinearGradient(0,.14,0,1.55);
    for(const [k,color] of [[0,'#0e1e22'],[.3,'#23595a'],[.53,'#143438'],[.54,'#efc083'],
      [.59,'#cd955e'],[.6,'#af3b29'],[.86,'#672b22'],[1,'#132628']])hull.addColorStop(k,color);
    c.fillStyle=hull;c.fill();c.strokeStyle='#071516';c.lineWidth=.06;c.stroke();
    for(let i=-3;i<=3;i++){
      const u=i*.47;
      line(c,u,.32,u,1.38,.032,'#071c2266');
      line(c,u+.019,.36,u+.019,1.25,.015,'#d7cd9238');
      line(c,u+.09,1.1,u+.105,1.1,.037,'#ec985c');
    }
    c.drawImage(art.machine,0,904,1254,95,-2.4,-.02,4.8,.36);
    for(const j of [-1,1]){
      // Hanging tyre fenders, mooring chains and port/starboard lamps.
      const u=j*1.7;
      for(const a of [-.13,.13])line(c,u+a,.27,u+.5*a,.85,.069,'#292728');
      c.drawImage(art.shop,740,1148,127,130,u-.34,.55,.68,.69);
      plate(c,j*2.11-.15,.37,.3,.14,.044,j<0?'#ff6945':'#63ffda','#152229');
      spot(c,j*2.11,.45,.42,j<0?'255,79,23':'23,253,216',.58);
    }
    // The three running lights reverse at slack water, on the hull only.
    plate(c,-.84,.39,1.68,.49,.11,'#0d2125','#708378');
    for(let i=0;i<5;i++){
      const u=-.75+i*.375;
      c.fillStyle='#250e0a80';c.beginPath();c.arc(u,1.18,.083,0,2*PI);c.fill();
      c.fillStyle=i===2?'#ac6942':'#efbf7c';c.beginPath();c.arc(u,1.175,.048,0,2*PI);c.fill();
    }
    c.save();c.scale(dir,1);
    if(!stage){
      const ochre='#ffd886';
      c.strokeStyle=ochre;c.lineWidth=.045;c.beginPath();c.arc(0,.5,.053,0,2*PI);c.stroke();
      line(c,0,.55,0,.81,.046,ochre);line(c,-.1,.605,.1,.605,.047,ochre);
      c.beginPath();c.moveTo(-.2,.68);c.quadraticCurveTo(0,.935,.2,.68);c.stroke();
      for(const side of [-1,1])for(let j=0;j<3;j++){
        const u=side*(.4+.106*j);
        line(c,u-.044,.714,u+.044,.55,.047,'#f6aa4b');
      }
    }
    for(let i=0;stage&&i<3;i++){
      const u=(i-1)*.44;
      const glow=.66+speed*(.16+.18*cos(12*t-i*2));
      c.globalAlpha=glow;
      line(c,u-.1,.49,u+.08,.625,.092,'#62ffed');
      line(c,u+.08,.625,u-.1,.76,.092,'#62ffed');
      spot(c,u,.625,.34,'26,235,229',.21);
    }
    c.restore();
    for(const j of [-1,1]){
      const trailing=j!==dir;
      for(let i=0;i<12;i++){
        const f=(i/12+.82*t)%1;
        const a=1.88+f*(.49+speed*(trailing?1.52:.72));
        const y=1.46+.073*sin(23*f+i*3)+.15*f;
        c.globalAlpha=(1-f)*(.45+.54*speed);
        line(c,j*a,y,j*(a+.1+.28*f),y-.03,.039+.032*(1-f),i%3?'#d3fff1':'#67c9c4');
      }
    }
    c.restore();
  }
  box(c,b){
    c.save();c.translate(b.x,b.y);c.rotate(b.a);
    c.drawImage(cargo[b.kind],-.5*b.w,-.5*b.h,b.w,b.h+.013);
    const a=sin(this.t*5+b.id*2.33)**8;
    const led=(centers[b.kind]-.5)*b.h;
    spot(c,.008,led,.18,'255,39,8',.2+.8*a);
    c.fillStyle='rgba(255,213,123,'+a+')';c.beginPath();c.arc(.008,led,.035,0,2*PI);c.fill();
    c.restore();
  }
  grab(c,sim){
    const {t,release:r}=this,cr=sim.crane;
    let load=sim.held,open=0;
    if(!load&&r){
      const elapsed=t-r.t,lift=ease((elapsed-.09)/.75);
      if(lift===1)return;
      open=ease(elapsed/.104)*(.91-.67*lift+.13*sin(elapsed*34)*exp(-elapsed*5));
      load={x:cr.x+(r.x-cr.x+r.vx*elapsed*.46)*exp(-elapsed*5),y:cr.y+2.95-max(4.8,this.oy/this.s+cr.y+4.3)*lift,a:r.a*exp(-elapsed*5),w:r.w,h:r.h};
    }
    if(!load)return;
    const entry=1-ease((t-this.spawnAt)/.29);
    const b=entry&&sim.held?{...load,y:load.y-max(4.7,this.oy/this.s+load.y+1.1)*entry}:load;
    const ax=cr.x,ay=min(cr.y,-this.oy/this.s);
    const {x,y,a}=b;
    // Two steel hoist cables, loaded from a travelling pulley.
    const mount=.9+b.h/2;
    const bx=x+mount*sin(a),by=y-mount*cos(a);
    for(const i of [-1,1]){
      const left=ax+.19*i,right=bx+.14*i;
      line(c,left,ay-.45,right,by,.088,'#0a1617');
      line(c,left-.013,ay-.45,right-.013,by,.042,'#52635d');
      c.setLineDash([.018,.089]);line(c,left,ay-.45,right,by,.067,'#161c1c');c.setLineDash([]);
    }
    c.save();c.translate(ax,min(cr.y,ay+.125));plate(c,-.52,-.38,1.04,.54,.13,'#192b2a','#071517');
    plate(c,-.38,-.16,.76,.22,.06,'#6b5b37','#141d1c');
    for(let i=-2;i<3;i++)line(c,i*.13-.034,.025,i*.13+.034,-.128,.073,i===0?'#9ffff4':'#dfa646');c.restore();
    c.save();c.translate(x,y);c.rotate(a);
    if(sim.held)this.box(c,{...b,x:0,y:0,a:0});
    c.translate(0,.75-b.h/2);
    const span=b.w/2-.44;
    for(const side of [1,-1]){
      c.save();c.scale(side,1);
      if(span>.62){
        line(c,-.61,-.99,-span,-.99,.19,'#101a19');
        line(c,-.61,-.99,-span,-.99,.11,'#bba47f');
      }
      c.translate(-span,-.99);c.rotate(open-.014);
      const arm=(b.h+.20)/.868;
      c.drawImage(art.machine,851,79,365,672,-.696,-.125*arm,.9,arm);
      c.restore();
    }
    const half=clamp(span+.19,.5,.81);
    c.drawImage(art.machine,45,206,732,495,-half,-1.868,half*2,1.102);
    const limit=t-this.bumpAt<.28,release=r?clamp(1-(t-r.t)/.34):0;
    spot(c,.018,-1.25,.57+this.power*.28,limit?'255,74,4':'32,240,231',limit?.98:.19+this.power*.43+release*.64+sin(t*4)*.075);
    if(!this.reduced){
      c.save();c.translate(.018,-1.25);c.rotate(this.spin);c.beginPath();
      c.arc(0,0,.165,0,1.5);c.strokeStyle='#c7fff8cf';c.lineWidth=.024;c.stroke();c.restore();
      const vent=release||clamp(1-(t-this.brakeAt)/.2)*.65;
      if(vent>0)for(const j of [-1,1]){
        for(let i=1;i<=4;i++)spot(c,j*(.47+i*.21*(1-vent)), -1.6-.12*i*(1-vent)+.053*sin(i+t*25),.06+i*.075*(1-vent),'224,255,254',vent*.58);
      }
    }
    c.restore();
  }
 }
 globalThis.Port=Port;
})();
