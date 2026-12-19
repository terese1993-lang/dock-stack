// Breakable scenery shares its screen projection with the painter. Keep the
// unshaken transform fixed for all the 120 Hz ticks in a display frame.
(function(root){
  'use strict';
  const {abs,min,max,cos,sin}=Math;
  const clamp=(n,l=0,r=1)=>min(r,max(l,n));
  const dockParts=[
    // coordinates in the two original dock panels
    ['sign',328,34,522,110,.075],['sign',278,95,576,180,.075],
    ['sign',314,177,540,246,.075],
    ['chimney',96,49,186,123,.075],['chimney',136,130,222,247,.075],
    ['roof',604,166,957,248,.11],['roof',55,237,972,573,.11],
    ['leftPier',1093,503,1163,593,.06],['leftPier',8,586,1194,640,.11],
    ['lamp',1090,28,1164,144,.035],['lamp',1068,75,1130,152,.035],
    ['lamp',1138,135,1161,286,.035],
    ['post',819,84,912,284,.044],['post',704,183,808,284,.037],
    ['post',576,184,668,283,.037],['post',994,176,1076,283,.037],
    ['rightPier',9,280,1193,342,.11]
  ];
  const shopKinds=new Set(['sign','chimney','roof']);
  class HarborContacts {
    constructor(){this.reset()}
    reset(){
      this.items=[];this.hits=new Map();this.layout=null;
    }
    begin(port,dt) {
      this.items.length=0;
      this.s=port.s;this.w=port.w;this.h=port.h;
      this.ox=this.w*.5-port.x*this.s; this.oy=port.base+port.ascend*this.s;
      for(const [key,hit] of this.hits){
        hit.age+=dt;
        if(hit.age>hit.cooldown)this.hits.delete(key);
      }
    }
    // Register only the solid parts of a picture, clipped at the viewport.
    rect(kind,l,t,r,b,drag=0,key=kind){
      if(this.hits.has(key))return;
      l=max(0,l);t=max(0,t);r=min(this.w,r);b=min(this.h,b);
      if(r<=l||b<=t)return;
      this.items.push({kind,key,x:(l+r)*.5,y:(t+b)*.5,hw:(r-l)*.5,hh:(b-t)*.5,drag});
    }
    docks(layout){
      this.layout=layout;
      const {sx,sy,a,dx,dy,b}=layout;
      for(const [kind,l,t,r,bot,drag] of dockParts){
        const shop=shopKinds.has(kind),left=shop||kind==='leftPier';
        const scale=left?a:b,x=left?sx:dx,y=left?sy-590*a:dy-284*b;
        const key=shop?'shop':kind==='post'?'post'+l:kind;
        this.rect(kind,x+l*scale,y+t*scale,x+r*scale,y+bot*scale,drag,key);
      }
    }
    // Separating axes of the projected, rotated crate and each target.
    // Only released, descending cargo is passed here by the physics engine.
    contact(box,resolve){
      const {s,ox,oy}=this, x=ox+box.x*s, y=oy+box.y*s;
      const u=cos(box.a),v=sin(box.a),c=abs(u),d=abs(v);
      const hw=box.w*s*.5,hh=box.h*s*.5,rx=c*hw+d*hh,ry=d*hw+c*hh;
      if(y+ry<0||y-ry>this.h||x+rx<0||x-rx>this.w)return;
      for(const p of this.items){
        const dx=p.x-x,dy=p.y-y;
        if(abs(dx)>rx+p.hw||abs(dy)>ry+p.hh||this.hits.has(p.key))continue;
        if(abs(dx*u+dy*v)>hw+p.hw*c+p.hh*d||abs(dy*u-dx*v)>hh+p.hw*d+p.hh*c)continue;
        const left=max(x-rx,p.x-p.hw),right=min(x+rx,p.x+p.hw);
        const bottomX=x+(d>.025?Math.sign(v)*hw*u:0)-Math.sign(u)*hh*v;
        const ix=clamp(bottomX,left,right),iy=max(y-ry,p.y-p.hh);
        const cooldown={train:2.4,tug:3.5,drone:5.4,freight:4.2}[p.kind]??Infinity;
        const hit={kind:p.kind,key:p.key,age:0,cooldown,x:ix,y:iy,
          u:ix/this.w,v:iy/this.h,id:box.id,power:clamp(box.vy/10,.38,1),
          side:ix>=p.x?1:-1};
        this.hits.set(p.key,hit);
        resolve(hit,(ix-ox)/s,(iy-oy)/s,p.drag);
      }
    }
    // Local sparks, glass splinters, steam and spray for moving targets.
    draw(c,reduced){
      const scale=clamp(min(this.w,this.h)/750,.58,1.45);
      for(const hit of this.hits.values()){
        const {age:t,kind}=hit;
        if(t>1.12||!['beacon','freight','tug','train','drone'].includes(kind))continue;
        const sea=kind==='tug',glass=kind==='beacon',m=scale*(reduced?.55:1);
        const colors=sea?['#cefffc','#76c5bc','#f7fff4']:glass?['#5dfff0','#aefff5','#f5ffff']:['#ff9138','#ffd547','#fffad5'];
        c.save();c.translate(this.w*hit.u,this.h*hit.v);c.scale(m,m);
        if(t<.19){
          c.save();c.globalAlpha=1-t/.19;c.globalCompositeOperation='lighter';
          const flash=c.createRadialGradient(0,0,1,0,0,46+90*t);
          flash.addColorStop(0,colors[2]);flash.addColorStop(.4,colors[0]+'b3');flash.addColorStop(1,colors[0]+'00');
          c.fillStyle=flash;c.fillRect(-70,-70,140,140);c.restore();
        }
        for(let i=0;i<(sea?39:23);i++){
          const life=.42+.68*((i*19)%29)/29;
          if(t>life)continue;
          const a=(i*2.39996),speed=88+175*(i*17%23)/23;
          const vx=cos(a)*speed,vy=(sin(a)*.74-(sea?.8:.45))*speed;
          const x=vx*t,y=vy*t+265*t*t;
          c.save();c.translate(x,y);c.globalAlpha=clamp((life-t)*3.8);
          c.rotate(glass?i+9*t:Math.atan2(vy+530*t,vx));
          c.fillStyle=colors[i%3];c.beginPath();c.moveTo(-3-i%6,0);
          c.lineTo(1,-(glass?3:1.7));c.lineTo(4,.2);c.lineTo(1,1.4);c.fill();c.restore();
        }
        c.restore();
      }
    }
  }
  root.HarborContacts=HarborContacts;
})(globalThis);
