(() => {
  'use strict';
  const {sin, cos, PI, min, max, abs, exp} = Math;
  const clamp = a => min(1, max(0, a));
  const smooth = a => (a = clamp(a), a * a * (3 - 2 * a));
  const iron = '#0c2120';

  function dot(c, x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, PI * 2);
    c.fillStyle = color;
    c.fill();
  }

  function glow(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Bake the brushwork once at three times the nominal size. The same hull
  // supplies the narrow bands of reflection below the moving waterline.
  function tug() {
    const layer = document.createElement('canvas');
    layer.width = 720;
    layer.height = 384;
    const c = layer.getContext('2d');
    c.setTransform(3, 0, 0, 3, 360, 381);
    c.lineJoin = c.lineCap = 'round';
    function fill(d, color, rim = 0) {
      const p = new Path2D(d);
      if (rim) {
        c.strokeStyle = iron;
        c.lineWidth = rim;
        c.stroke(p);
      }
      c.fillStyle = color;
      c.fill(p);
    }
    function stroke(d, color = iron, width = 1.7) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(new Path2D(d));
    }
    function wash(x, y, dx, dy, a, b, d) {
      const g = c.createLinearGradient(x, y, dx, dy);
      g.addColorStop(0, a);
      g.addColorStop(.53, b);
      g.addColorStop(1, d);
      return g;
    }
    // Stays, whip aerials, masthead lights and the ship's horn.
    stroke('M-42 -43L15 -104L57 -43M12 -83L-5 -113M46 -72L53 -108M20 -87L34 -118', '#182f2a', 1);
    stroke('M10 -77L15 -110L19 -77M5 -99H25M3 -91H31M9 -82H36', iron, 2.6);
    stroke('M14 -107L12 -81M5 -100H25M22 -92H31', '#96a182', 1);
    fill('M20 -85H33L39 -89V-81L33 -84H20Z', '#907a4c', 1);
    dot(c, 5, -100, 2.5, '#b5693c');
    dot(c, 25, -100, 2.3, '#c9cba1');
    stroke('M-76 -33V-54M-73 -33L-80 -32M-68 -38H-49', iron, 2.6);
    // Soot-streaked stack and brass steam pipes.
    stroke('M-47 -40L-54 -71H-58M-26 -44L-29 -71H-25', iron, 5);
    stroke('M-48 -42L-54 -70H-58M-27 -44L-29 -71H-25', '#7e7454', 2);
    fill('M-45 -39L-50 -82L-32 -84L-24 -39Z', wash(-48,-72,-29,-75,'#172827','#6f7762','#142d2d'), 3);
    fill('M-49 -76L-31 -77L-29 -64L-47 -61Z', wash(-47,-65,-30,-68,'#864123','#cc7c3c','#7b371f'));
    stroke('M-48 -75L-31 -76M-46 -62L-29 -65', '#edbb6c', 1);
    fill('M-53 -85L-31 -87L-29 -80L-52 -78Z', '#192b27', 2);
    stroke('M-53 -85L-31 -87M-51 -80L-44 -81', '#81927e', 1.3);
    // Rear work deck, winch and low engine housing.
    stroke('M-101 -26V-39H-49M-89 -27V-39M-72 -27V-39M-97 -29V-34H-50M72 -32V-48L96 -51V-34M83 -36V-49', iron, 2);
    stroke('M-101 -39H-52M72 -48L96 -51', '#a69f77', 1.2);
    fill('M-84 -24V-35L-82 -40H-72L-66 -31V-24Z', '#253d36', 2);
    dot(c,-76,-35,5,iron);
    dot(c,-76,-35,2.5,'#84734c');
    fill('M-63 -26L-60 -45L-53 -49H13L19 -23Z', wash(-45,-49,-45,-27,'#778572','#40524b','#142a27'), 3);
    stroke('M-63 -45H3M-60 -47H-28', '#a7a98a', 1.5);
    for (let i=0; i<5; i++) stroke('M'+(-54+i*4)+' -41l1 9', '#192b27', 2.6);
    // Two planes of the wheelhouse. The front windows catch the last sunlight.
    fill('M-20 -24L-15 -53H52L61 -24Z', wash(1,-54,1,-25,'#7c7557','#bac0a2','#516658'), 3);
    fill('M38 -54H54L65 -25H42Z', '#445a51');
    fill('M-13 -26V-47H-1V-26Z', '#2b3b32', 1.7);
    fill('M-11 -44H-3V-37H-11Z', '#b78a4a');
    stroke('M-22 -51H62', iron, 4);
    stroke('M-23 -52H61', '#c3b075', 1.6);
    fill('M-12 -54L-16 -77H57L52 -54Z', wash(0,-76,0,-54,'#594825','#f3ae54','#966134'), 3);
    fill('M-14 -72H43L41 -68H-13ZM14 -59L20 -71H26L18 -59ZM34 -60L40 -71H43L37 -60Z', '#ffcf75');
    fill('M42 -76H56L53 -57H40Z', '#b28247');
    fill('M-13 -57L-9 -63L-5 -64L-4 -60L7 -58V-55Z', '#5b492c');
    dot(c,26,-65,3.5,'#4b422b');
    fill('M20 -55Q26 -70 32 -55Z', '#55432b');
    stroke('M-14 -74H55M-12 -57H54M-2 -74L0 -57M11 -74V-57M25 -74V-57M43 -74L40 -57', '#223029', 3);
    stroke('M-1 -71L0 -61M12 -71V-61M26 -70V-61M44 -70L42 -61', '#93815a', .95);
    fill('M-22 -80L48 -81L62 -78L62 -74H-20Z', '#354b40', 2.8);
    stroke('M-21 -80L47 -81L60 -79M-16 -75H16', '#b9ba94', 1.6);
    stroke('M-19 -46H70V-35M-20 -39H70M-20 -47V-28M4 -46V-29M28 -46V-30M51 -46V-32', '#253830', 2);
    stroke('M-17 -46H67M53 -44V-36', '#abac82', .9);
    // Canvas lifebuoy secured to the rail.
    dot(c, 16,-39,9.6,iron);
    dot(c, 16,-39,8.4,'#c4512d');
    stroke('M16 -47V-44M16 -34V-31M8 -39H11M21 -39H24', '#f4d8a1', 3.4);
    dot(c, 16,-39,4.2,iron);
    // Raised bow, rubber rubbing strakes and the chipped ochre sheer stripe.
    fill('M-109 -30Q-26 -21 57 -32L108 -42Q105 -19 84 0H-85Q-103 -10 -109 -30Z',
      wash(-8,-33,-8,0,'#596053','#173332','#0e2426'), 4);
    fill('M-107 -29Q-8 -19 59 -32L107 -42L102 -28Q22 -9 -104 -20Z',
      wash(-104,-22,95,-32,'#7f4526','#b5783e','#d09342'));
    fill('M72 -31L107 -41L102 -29L74 -23L78 -27L68 -26ZM-103 -27L-56 -22L-74 -22L-82 -20L-99 -23Z', '#e1a855');
    fill('M-96 -10Q-12 -5 94 -16L85 -3L-87 -1Z', '#622f25');
    stroke('M-107 -31Q10 -19 106 -42', iron, 5.6);
    stroke('M-106 -33Q10 -21 104 -44', '#9da784', 1.3);
    stroke('M-89 -14Q10 -6 99 -22', '#0b1b19', 3.7);
    fill('M84 -24L97 -28L94 -24L81 -21ZM78 -19L91 -22L87 -19L74 -16Z', '#c3c6a3');
    for (const x of [-93,-62,-26,12,49,83]) dot(c,x,-20-.00062*(x+28)**2,2.2,iron);
    // Deterministic dry-brush marks, kept within the hull.
    for (let i=0;i<170;i++) {
      const x=(i*79%173)-86, y=-5-(i*41%18)-.0005*(x+26)**2;
      c.fillStyle=i%3?'#071e1e85':'#edae7180';
      c.fillRect(x,y,.6+i%5,.6+i%2);
    }
    for (const x of [-78,-41,-3,36,71]) {
      c.save();
      const y=-14-.00063*(x+26)**2;
      c.translate(x,y);
      c.rotate(.13*sin(x));
      stroke('M-8 -15L-5 -4M8 -15L5 -4', iron, 2.9);
      stroke('M-8 -15L-5 -4M8 -15L5 -4', '#8e8462', 1);
      dot(c,0,0,11,'#0a1717');
      dot(c,-.6,-.8,9.5,'#32423a');
      dot(c,0,0,7.4,'#101e1e');
      dot(c,0,0,4.3,'#2c403a');
      stroke('M-9 -3Q-7 -11 2 -10M0 5Q4 5 5 1', '#717d67', 1);
      c.restore();
    }
    for (let i=0;i<105;i++) {
      const x=(i*37%65)-12, y=-56-(i*11%25);
      c.fillStyle=i%4?'#4738203d':'#ffdd9859';
      c.fillRect(x,y,.6+i%3,.45+i%2);
    }
    stroke('M-14 -72H-5M1 -72H9M14 -72H21M28 -72H39M45 -72H53', '#ffe4a5', 1);
    glow(c,22,-64,39,'#ff9e3348');
    glow(c,52,-64,18,'#ffd2754b');
    return layer;
  }

  function smoke(c,t) {
    for (let i=0;i<19;i++) {
      const a=(i/19+t*.29)%1, r=5+18*a, wobble=sin(19*i+a*8);
      const x=-41-95*a-12*a*wobble, y=-85-80*a-6*sin(8*a)-10*a*cos(4*i);
      c.save();
      c.globalAlpha*=.42*(1-a)*(1-a*.64);
      dot(c,x-r*.52,y-r*.51,r*.86,'#849278');
      dot(c,x+r*.26,y-r*.56,r*.57,'#abb597');
      dot(c,x,y,r,'#0b1b1a');
      dot(c,x-r*.47,y-r*.32,r*.76,'#3a4a3d');
      c.restore();
    }
  }

  function water(c,boat,t) {
    c.save();
    c.scale(1,-.65);
    const alpha=c.globalAlpha;
    for(let y=0;y<106;y+=3) {
      const a=1-y/106;
      c.globalAlpha=alpha*a*(.26+.12*sin(y*3.1+t*3.2));
      const drift=(sin(y*1.4+t*3.8)+cos(y*.32+t*2))*(3+y*.065);
      c.drawImage(boat,0,(124-y)*3,720,9,drift-120,-y-3,240,3.1);
    }
    c.restore();
    c.save();
    c.globalAlpha*=.62;
    for(let i=0;i<54;i++) {
      const f=(i*.618+t*.25)%1, span=5+26*(1-f);
      const x=-75-166*f, y=1+(i%2?1:-1)*(3+18*f)*(1+i%6*.12)+2*sin(t*3+i);
      c.fillStyle=i%5?'#67a69169':'#b2d5ab92';
      c.fillRect(x,y,span*(1-f),.7+1.7*(1-f));
    }
    for(let i=0;i<17;i++){
      const y=i*2.75+5, x=17+12*sin(i*5+t*2.1);
      c.fillStyle=i%2?'#ffb45858':'#fabe6a72';
      c.fillRect(x,y,4+14*abs(sin(17*i+t*1.3)),1.1);
    }
    c.restore();
  }

  function waves(c,t) {
    for(let i=0;i<46;i++){
      const f=(t*.43+i*.727)%1, bow=i%3!==0;
      const x=bow?97-168*f:-82-78*f, y=(bow?2:0)+sin(t*4+i*17)*2.1+(i%4-1.5)*f*2;
      c.save();
      c.globalAlpha*=(1-f)*.78;
      c.fillStyle=i%2?'#9bcaad':'#4e8978';
      c.beginPath();
      c.moveTo(x+8,y+1);
      c.quadraticCurveTo(x-2,y-7*(1-f),x-15,y+2);
      c.lineTo(x+3,y+.5);
      c.fill();
      c.restore();
    }
  }

  // The old silhouettes crossed the drop lane without a position to hit.
  // Fly actual pigeons through the gap, on a schedule independent of the claw.
  class CrossingPigeon {
    constructor(start, dir, duration, lane, pied) {
      this.start=start; this.dir=dir; this.duration=duration;
      this.lane=lane; this.pied=pied; this.stun=null;
    }

    dodge(t,h,reduced) {
      // Start from the current deviation, including a second tap mid-dodge.
      const start=(this.y-this.cruiseY)/this.size;
      const rise=max(-2.4,(1.35*this.size-this.cruiseY)/this.size);
      const peak=start>rise+.45?max(rise,start-(reduced?.47:1.24))
        :min((h-this.cruiseY)/this.size-1,start+(reduced?.45:.95));
      const age=t-this.start;
      const offset=this.beat-(age*24+1.2*sin(age*3.6));
      this.flare={t,start,peak,offset:Math.atan2(sin(offset),cos(offset))};
    }

    move(t,w,h,gap,s) {
      const age=t-this.start;
      const size=this.size=min(58,max(23,s*.78));
      const speed=(w+size*2.6)/this.duration;
      this.beat=age*24+1.2*sin(age*3.6);
      if (!this.stun) {
        this.x=w*.5+this.dir*(age-this.duration*.5)*speed;
        this.y=this.cruiseY=gap+s*(this.lane+.21*sin(age*2.2)+.045*sin(this.beat));
        this.pitch=-.13+.11*cos(age*2.2)+.045*cos(this.beat);
        if(this.flare){
          const {t:when,start,peak,offset}=this.flare, u=t-when;
          const up=1-(1-clamp(u/.25))**2, back=smooth((u-.24)/.52);
          this.y+=size*(start+(peak-start)*up)*(1-back);
          this.pitch+=.38*Math.sign(peak-start)*sin(PI*clamp(u/.35))-.16*peak*sin(PI*back);
          this.beat+=offset*(1-back)+2*PI*smooth(u/.43);
          if(u>=.76)this.flare=null;
        }
      } else {
        const hit=this.stun, u=hit.age=t-hit.time;
        // Carry the bird's momentum through contact, sag under the blow,
        // then climb and accelerate away. Its path no longer tracks the tower.
        // The hit feathers and the tumble share an origin through a resize.
        const x=hit.x=hit.u*w, y=hit.y=hit.v*h;
        const recover=smooth((u-.47)/.94);
        const recoil=1-(1-clamp(u/.2))**2;
        const drift=u-(1-Math.exp(-5*u))/5;
        const fly=max(0,u-.68);
        this.x=x+hit.kick*size*recoil+this.dir*speed*(.17*drift+.94*(fly-(1-Math.exp(-4*fly))/4));
        this.y=y+size*((1.58+.48*hit.power)*(1-Math.exp(-7*u))-3.43*recover+.08*sin(14*u)*recover);
        this.pitch=hit.pitch*(1-recover)-.22*recover;
      }
      return this.dir*(this.x-w*.5)<w*.5+size*1.7;
    }

    parts() {
      const {x,y,size,dir,pitch}=this, u=cos(pitch),v=sin(pitch);
      return [{x,y,r:size*.32},
        {x:x+dir*size*(.43*u+.08*v),y:y+size*(.43*v-.08*u),r:size*.195}];
    }

    stunAt(t,w,h,power,cx,hw,hh,angle,vx) {
      if (this.stun) return false;
      this.flare=null;
      // Glancing blows push the bird back. A central hit carries it past
      // the leading edge of the moving crate before the crate overtakes it.
      const span=abs(cos(angle))*hw+abs(sin(angle))*hh;
      const offset=this.x-(cx+.16*vx);
      let side=offset*this.dir<-.55*span?-this.dir:this.dir;
      if (side*(this.x-w*.5)>w*.5-this.size*1.65) side=-side;
      const kick=side*max(.58,min(3.6,(span-side*offset)/this.size+.83));
      this.stun={x:this.x,y:this.y,u:this.x/w,v:this.y/h,kick,pitch:this.pitch,time:t,age:0,power};
      return true;
    }
  }

  const droneShape = new Path2D('M-8 1L-15 -4H-20V-8H-11L-6 -3H6L11 -8H20V-4H15L8 1L5 4H-5Z');
  function drone(c,w,h,t,portrait,scene,reduced) {
    const cycle=33, phase=t+2.4, u=(phase%cycle)/16;
    if(u>1)return;
    const scale=min(w/575,h/645),x=w*(1.09-1.18*u);
    const y=h*((portrait?.53:.367)+.026*cos(9*u)+.037*sin(Math.floor(phase/cycle)*9));
    const hit=scene.hits.get('drone'),age=hit?.age||0;
    scene.rect('drone',x-23*scale,y-10*scale,x+23*scale,y+5*scale);
    scene.rect('drone',x-8*scale,y,x+8*scale,y+16*scale);
    const wobble=reduced?0:sin(12*age)*exp(-age*1.7);
    c.save();
    c.translate(x+scale*23*wobble,y+scale*74*(1-exp(-age*7))*exp(-age*1.56));
    c.scale(scale,scale);
    c.rotate(-.06+.055*sin(t*1.6)+wobble*1.25);
    if(hit&&age<1.45)glow(c,8,-4,21,'#ff9233ad');
    c.globalAlpha*=.73;
    c.fillStyle='#223831';
    c.fill(droneShape);
    c.fillRect(-5,3,10,4);
    c.fillRect(-8,6,16,10);
    c.fillStyle='#9a743c';
    c.fillRect(-6,7,12,7);
    c.fillStyle='#474731';
    c.fillRect(-3,7,1.4,7);
    c.fillRect(2,7,1.4,7);
    for (const x of [-16,16]) {
      c.fillStyle='#14332b9a';
      c.fillRect(x-10,-10,20,1.3+.5*cos(24*t));
      dot(c,x,-9,1.7,iron);
    }
    dot(c,-16,-5,1.8,'#ffbf6f');
    if(sin(t*3.8)>.62){
      glow(c,15,-5,8,'#78fcd6ab');
      dot(c,15,-5,1.6,'#a2e8ce');
    }
    c.restore();
  }

  globalThis.HarborLife = class HarborLife {
    constructor() { this.boat=tug(); this.resetFlight(); }

    resetFlight() {
      this.flyers=[]; this.pass=0; this.nextPass=0; this.gap=null;
      return this.flyers;
    }

    updateFlight(t,dt,w,h,gap,s,over) {
      if (!dt || this.gap===null) this.gap=gap;
      else this.gap+=(gap-this.gap)*(1-Math.exp(-dt*4));
      if (!over && t>=this.nextPass) {
        const n=this.pass++,dir=n%2?-1:1;
        this.flyers.push(new CrossingPigeon(this.nextPass,dir,4.6+.36*sin(n*3.8),.38*sin(n*2.1),n%3===0));
        this.nextPass+=5.15+.48*sin(n*5);
      }
      for (let i=this.flyers.length-1;i>=0;i--) {
        if (!this.flyers[i].move(t,w,h,this.gap,s)) this.flyers.splice(i,1);
      }
    }

    draw(c,w,h,t,portrait,reduced,scene) {
      c.save();
      if(reduced)t=0;
      drone(c,w,h,t,portrait,scene,reduced);
      const s=min(w/(portrait?880:1450),h/(portrait?1240:870));
      const trip=t/(portrait?32:46)+(portrait?.203:.297);
      const direction=Math.floor(trip)%2?1:-1;
      const margin=s*123, u=trip%1;
      const x=(direction>0?u:1-u)*(w+2*margin)-margin;
      const y=h*(portrait?.764:.79);
      // Only the parts of the boat visible between the quays can be hit.
      const layout=scene.layout;
      const left=layout?max(0,layout.sx+968*layout.a):0;
      const right=layout?min(w,layout.dx+580*layout.b):w;
      for(const [lo,hi,top] of [[-103,105,-37],[-52,57,-81],[8,23,-110]]){
        const a=max(left,x+(direction>0?lo:-hi)*s),b=min(right,x+(direction>0?hi:-lo)*s);
        const l=scene.ox-2.4*scene.s,r=scene.ox+2.4*scene.s;
        if(y<scene.oy)scene.rect('tug',a,y+s*top,b,y);
        else{
          scene.rect('tug',a,y+s*top,min(l,b),y);
          scene.rect('tug',max(r,a),y+s*top,b,y);
        }
      }
      const strike=scene.hits.get('tug');
      const rock=strike&&!reduced?sin(11*strike.age)*exp(-2.65*strike.age):0;
      c.translate(x,y);
      c.scale(direction*s,s);
      c.globalAlpha*=.94*smooth((x/w-.055)/.15)*smooth((1.02-x/w)/.15);
      water(c,this.boat,t);
      c.save();
      c.translate(0,1.1*sin(2.8*t)+16*rock);
      c.rotate(.012*sin(2.1*t)+.005*cos(3.8*t)+rock*.28*(strike?.side||1)*direction);
      smoke(c,t);
      c.drawImage(this.boat,-120,-127,240,128);
      const lamp=.5+.5*cos(t*2.7);
      glow(c,15,-110,8+3*lamp,'#ee703453');
      dot(c,15,-110,1.65,'#ffc176');
      c.restore();
      waves(c,t);
      c.restore();
    }
  };
})();
