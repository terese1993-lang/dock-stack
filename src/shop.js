(() => {
  'use strict';
  const {PI, sin, cos, abs, min, max, exp} = Math;
  const clamp = x => max(0, min(1, x));
  const ease = x => (x = clamp(x), x*x*(3 - 2*x));
  const ink = '#221d21';
  const paths = new Map();
  function shape(c, fill, d, rim = 0, color = ink) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    if (rim) { c.strokeStyle = color; c.lineWidth = rim; c.stroke(path); }
    if (fill) { c.fillStyle = fill; c.fill(path); }
  }
  function oval(c, tint, x, y, w, h = w) {
    c.fillStyle = tint;
    c.beginPath(); c.ellipse(x,y,w,h,0,0,2*PI); c.fill();
  }
  function halo(c,x,y,r,rgb) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgb+'d9'); g.addColorStop(.46,rgb+'69'); g.addColorStop(1,rgb+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }

  // Draw cut faces, fried edges and the narrow underside independently as it turns.
  function fry(c, light, spin) {
    const width = .73 + .27 * abs(cos(spin));
    c.scale(1, width);
    shape(c, '#b74c19', 'M-49 -9L-40 -13L46 -12L52 -7L49 10L-43 12L-51 6Z', 5, '#532918');
    shape(c, light ? '#ffb533' : '#ee9322', 'M-50 -8L-42 -12L45 -12L49 -7L44 3L-44 6L-50 2Z');
    shape(c, '#ffe477', 'M-47 -9L-40 -13L44 -12L38 -8L17 -8L7 -5L-24 -7L-41 -3Z');
    shape(c, '#fff1a5', 'M-46 -9L-38 -12L-20 -11L-32 -8ZM18 -10L33 -11L29 -8L19 -7Z');
    shape(c, '#ffd658', 'M45 -10L51 -7L48 8L42 4Z');
    shape(c, '#c4671b', 'M-40 4L-33 1L-24 4ZM9 5L15 1L25 4Z');
  }

  function dizzy(c, age) {
    c.save();
    c.rotate(-.16 + .1 * sin(age * 7));
    c.beginPath();c.ellipse(0,0,55,12,0,0,2*PI);
    c.lineWidth=2.8;c.strokeStyle='#fff692';c.stroke();
    for (let i=0;i<3;i++) {
      const u = age * 8 + i * 2*PI/3;
      const r = 1 + .13*sin(u);
      c.save();c.translate(55*cos(u),12*sin(u));c.rotate(.65*u);c.scale(r,r);
      shape(c,'#ffd33d','M0 -15L5 -5L16 -4L8 4L10 15L0 9L-10 15L-8 4L-16 -4L-5 -5Z',4);
      shape(c,'#fff9bb','M0 -13L1 -2L-11 -4L-4 -4Z');
      c.restore();
    }
    c.restore();
  }

  function arm(c, side, toss, t) {
    c.save();c.scale(side,1);c.translate(22,-13);
    c.rotate(.88 - 1.84*toss + .27*sin(t*18 + side)*toss);
    shape(c,'#e2c092','M-6 -10Q4 -19 20 -10L32 -6L31 10L20 12Q1 18 -7 8Z',5);
    shape(c,'#fff1ca','M-3 -10Q5 -17 21 -8L23 -2L8 1L-5 -3Z');
    shape(c,'#a74722','M22 -11L31 -10L31 11L22 12Z',3);
    if (side === 1) {
      c.save();c.translate(40,0);c.rotate(.32-.9*toss);
      shape(c,'#884728','M-12 -3H27V3H-12Z',4);
      shape(c,'#95a5a2','M25 -4L34 -13L54 -14L58 -11V11L54 14L34 13L25 4Z',5);
      shape(c,'#fff2cd','M32 -7L35 -12L56 -12L55 -7Z');
      shape(c,null,'M38 -4H51M38 3H51',2.7,'#434745');
      c.restore();
    }
    oval(c,ink,39,0,13,12);oval(c,'#f5a05a',39,-1,10,9);
    oval(c,'#ffbb77',36,-7,6,5);
    c.restore();
  }

  function chef(c,t,toss,lid,working=false,alert=0,leaning=false) {
    for(const side of [-1,1]) {
      c.save();c.scale(side,1);c.translate(12,23+8*(1-toss));
      c.rotate(-.32 + toss*(.81+.22*sin(18*t+side)));
      shape(c,'#3e4850','M-10 -3L13 -5L26 12L13 21L-7 14Z',6);
      shape(c,'#4f3024','M12 9L24 3Q35 3 39 16L37 25H12Q6 19 12 9Z',5);
      shape(c,'#9f6544','M13 9Q25 -3 34 10L28 8L20 13Z');
      shape(c,'#2e2325','M11 18H38L37 24H12Z');
      c.globalAlpha*=1-toss;
      oval(c,ink,37,15,9,14);oval(c,'#794127',37,15,6,11);
      shape(c,null,'M34 10H40M34 16H40M34 21H39',2,'#49291d');
      c.restore();
      const stir=.27+.12*sin(6.5*t)+.28*alert;
      arm(c,side,working?(side===1?stir:.05):toss,t);
    }
    shape(c,'#e0c297','M-27 -22Q-40 3 -36 23Q-32 36 1 37Q34 36 35 20L32 -9Q27 -26 12 -29Z',7);
    shape(c,'#fff4da','M-25 -15Q-34 5 -27 19Q-9 28 21 20L28 10L23 -15Z');
    shape(c,'#167069','M-21 -20H-14L-11 -3L11 -3L16 -19H22L18 -4L28 24Q4 34 -25 25L-17 -5Z',3);
    shape(c,'#2e9b85','M-12 -1Q4 4 15 -1L20 15Q3 21 -19 15Z');
    shape(c,'#185551','M-10 9H13V17L-4 20L-11 17Z');
    for(const x of [-14,14]) oval(c,'#ffc757',x,0,2.8);
    shape(c,'#bf3722','M-24 -30L18 -32L26 -17L9 -10L20 -3L5 -3L0 -10L-13 -4L-9 -13L-26 -17Z',4);
    shape(c,'#ff7c3b','M-20 -22L6 -16L-3 -13L-18 -18Z');
    if(leaning)return;
    c.save();c.translate(working?5:0,-46);
    c.rotate(working?.065*sin(t*3)+.17*alert:-.24+.12*sin(11*t)*toss+.065*sin(5*t)*(1-toss));
    head(c,t,toss,lid,working,alert);
    c.restore();
  }

  function head(c,t,toss,lid,working,alert,peek=null) {
    const turn=peek?.turn||0;
    oval(c,ink,0,0,36,33);oval(c,'#683b24',-1,1,34,30);
    for(const side of [-1,1]){
      oval(c,ink,side*33,5,9,11);oval(c,'#ed844b',side*33,5,6.5,7.5);
    }
    c.save();
    c.translate(turn*6,0);
    oval(c,'#e48949',1,3,31,26);oval(c,'#ffc37e',3,0,28,23);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      oval(c,'#ee774a',22,9,8,5);
      if(peek){
        const {look,open,curious}=peek;
        c.save();c.translate(14-2*side*turn,-1);
        c.scale(1-.19*max(0,side*turn),1);
        c.save();c.translate(0,-10-3*curious-2*side*turn);
        c.rotate(.15*side*turn);
        shape(c,null,'M-7 0 Q1 -6 8 -1',4,'#47291d');
        c.restore();
        if(open>.15){
          oval(c,ink,0,0,11,11*open);
          oval(c,'#fffde5',0,0,9.5,9.7*open);
          const x=side*look*4.5;
          oval(c,ink,x,0,5.3,7.2*open);
          oval(c,'#fff',x-1.3*side,-2.7*open,1.8,1.8*open);
        }else shape(c,null,'M-9 0 Q0 4 9 -1',4,'#47291d');
        c.restore();
      }else if(working&&t%4.1<3.97){
        shape(c,null,'M9 -10Q17 -16 23 -11',3.7,'#47291d');
        oval(c,'#fff4d6',15,-2,7,6+2*alert);
        oval(c,ink,15+side*3,-1+alert,4.2,5+alert);
        oval(c,'#fffde5',15+side*2,-3+alert,1.5);
      }else shape(c,null,'M9 -9Q17 -15 23 -10M9 0Q16 6 22 -1',3.7,'#47291d');
      shape(c,'#39251e','M1 12Q9 4 17 13Q25 19 32 10C31 23 16 30 1 18Z',2.5);
      c.restore();
    }
    c.translate(turn*4,0);
    oval(c,'#a44925',1,10,11,8);oval(c,'#ff9951',2,8,10,7);oval(c,'#ffdb95',4,5,4,2);
    oval(c,'#56271c',0,23,4,3+2*(peek?.curious||0));
    c.restore();
    c.save();c.translate(-3,-22-lid);c.rotate(-.1-.15*toss-.13*turn);
    shape(c,'#e9d1a6','M-28 8L-30 -5C-53 -8 -50 -40 -26 -36C-20 -58 14 -58 21 -38C49 -46 55 -12 30 -6L28 9Q3 1 -28 8Z',6);
    shape(c,'#fff7de','M-39 -16Q-46 -35 -24 -33Q-17 -49 1 -49Q15 -48 18 -30Q42 -42 43 -20Q36 -11 28 -13L25 -22L20 -12L13 -9L11 -20L7 -10L-9 -10L-16 -23L-14 -10L-27 -11Z');
    shape(c,'#fff0cc','M-27 -4Q0 -11 28 -4L27 5Q0 0 -26 5Z');
    shape(c,null,'M-27 4Q2 -3 27 4',3,'#c38f4c');
    c.restore();
  }

  // His hands stay on the sill as he leans left and right. The front of the
  // cap and both cheeks come out past the awning instead of clipping to it.
  function grip(c,side) {
    c.save();c.scale(side,1);
    shape(c,'#f2d2a4','M-31 -4Q-29 -16 -19 -16Q-8 -17 6 -9L11 0L-3 7Z',4);
    shape(c,'#fff3cf','M-25 -11L-17 -15L1 -9L-12 -6Z');
    shape(c,'#bf3722','M-13 -11L-8 -12L-11 3L-16 1Z',2.8);
    oval(c,ink,0,-1,13,10);oval(c,'#ffbc74',0,-2,11,8);
    for(let i=1;i>=-1;i--){
      const x=6*i,y=3-1.7*i*i;
      oval(c,ink,x,y,4.9,7.4);oval(c,'#f69753',x,y-.6,3.5,5.9);
      oval(c,'#ffd896',x-1,y-3,2,2.4);
    }
    c.restore();
  }

  function atWindow(c,knock,t,a,reduced,alert,out) {
    const {age,side,pulse,x,y}=knock;
    const ramp=(at,duration)=>ease((age-at)/duration);
    // The eyes lead each turn. Keep the face legible at phone scale without
    // growing the entire building, changing its hit area or moving the perch.
    const scan=delay=>side*(ramp(.43+delay,.16)-2*ramp(1.09+delay,.19)+ramp(1.94+delay,.22));
    const turn=scan(.1)*out,look=scan(0)*out;
    const blink=at=>ramp(at,.058)-ramp(at+.09,.075);
    const open=1-max(blink(.035),blink(.84),blink(1.75),blink(2.64));
    const curious=out*(1-.63*ramp(.5,.39)+.54*ramp(1.91,.5));
    const bob=reduced?0:5*sin(PI*ramp(.28,.25))-2.2*sin(PI*ramp(.53,.2));
    const unit=max(2.13,min(4.28,.403/a)),size=.91+(unit-.91)*out;
    const start=401+8*sin(1.6*t)+.91*5;
    const shoulders=start+(488-start)*out;
    const cx=shoulders+turn*(reduced?7:15)*unit;
    const cy=(452+2*sin(5*t)-.91*46)*(1-out)+(496-unit*(34+2*curious+bob+1.5*sin(5*age)))*out
      +(reduced?0:9*sin(PI*ramp(0,.17)));
    c.save();
    c.globalAlpha*=ease(out/.56);
    oval(c,'#1d0f11bb',shoulders,497,56*size,7*size);
    c.translate(shoulders+turn*5*size,494);c.scale(size,size+1.65*(1-out));
    shape(c,'#fff2ce','M-28 1L-23 -18Q0 -29 23 -18L28 1Z',4);
    shape(c,'#167069','M-20 -18L-14 -17L-11 -7H11L14 -17L20 -18L18 2H-18Z',3);
    shape(c,'#ba3320','M-23 -18L23 -20L21 -11L5 -6L10 2H3L-2 -5L-13 1L-9 -7L-22 -10Z',3);
    c.restore();
    c.save();c.translate(cx,cy);c.scale(size,size);
    c.rotate((.065*sin(t*3)+.17*alert)*(1-out)+.13*turn-.1*curious);
    head(c,t,0,bob*.7,true,alert,out>.08?{open,turn,look,curious}:null);
    c.restore();
    for(const sign of [-1,1]){
      c.save();c.translate(shoulders+sign*39*size,495);c.scale(size,size);
      c.globalAlpha*=ease(out/.56);grip(c,sign);c.restore();
    }
    // A small hand-drawn question mark floats clear of the hat and counter.
    const ask=ramp(.34,.15)-ramp(2.28,.28);
    if(ask>0){
      const s=max(2.25,min(5,.46/a))*ask;
      c.save();c.translate(488+unit*77,cy-unit*33);c.scale(s,s);
      c.rotate(.14+(reduced?0:.09*sin(6*age)));
      shape(c,'#ffdc59','M-13 -6C-13 -23 14 -24 14 -8Q14 0 6 4Q3 6 3 9H-5Q-6 1 2 -3Q9 -9 3 -12Q-4 -14 -5 -6Z',4);
      oval(c,ink,-1,16,6.6);oval(c,'#fff293',-1,16,4.2);
      shape(c,null,'M-9 -11Q-6 -17 3 -17',2,'#fffac2');
      c.restore();
    }
    if(pulse<.29){
      c.save();c.translate(x,y);c.scale(unit,unit);
      c.globalAlpha*=1-ease((pulse-.08)/.21);
      for(let i=0;i<5;i++){
        c.rotate(2*PI/5);c.save();c.translate(0,-6-(reduced?0:8*ease(pulse/.25)));
        shape(c,'#ffe677','M-2 -10L3 -11L1 0H-1Z',2);c.restore();
      }
      c.restore();
    }
  }

  function throwChef(c,t,a,reduced) {
    const u = clamp((t-.035)/.78), peak=4*u*(1-u);
    const land = max(0,t-.815), lift = sin(PI*clamp(land/.25));
    const toss = 1-ease((u-.64)/.36);
    const unit = max(1.45,min(3.75,.359/a));
    const size = .77+(unit-.77)*ease(u/.32);
    const x=379+585*u+47*ease(land/.22);
    const y=434+(584-unit*45-434)*u - (reduced?290:584)*peak - 64*lift;
    if (u>.68) oval(c,'#160f14ac',x,585,55*unit*ease((u-.68)/.32),9*unit);
    c.save();c.translate(x,y);
    const squash=.17*sin(PI*clamp(land/.095));
    c.scale(size*(1+squash),size*(1-squash));
    c.rotate(-.16 + (reduced?0:.76*sin(u*PI*2)) - .3*exp(-6*land)*sin(land*19));
    const lid = 23*peak + 10*lift;
    chef(c,reduced?0:t,toss,lid);
    if (t>.23) {
      c.translate(3,-139-lid);c.globalAlpha*=ease((t-.23)/.14);
      dizzy(c,reduced?0:t);
    }
    c.restore();
  }

  function patch(c,img,x,y,w,h) {
    c.drawImage(img,x,y,w,h,x,y,w,h);
  }

  // The pier stays level. The container skin buckles around the floor beam,
  // breaking the rail and leaving the illuminated sign hanging by one edge.
  function wreck(c,img,event,t,reduced) {
    const k=ease(t/.29), bounce=sin(t*24)*exp(-t*4.4)*(reduced?.12:1);
    const roof=event.kind==='roof', pipe=event.kind==='chimney';
    patch(c,img,0,570,1199,147);
    c.save();
    c.translate(497,575);
    c.transform(1-.032*k,.036*k+.026*bounce,.13*k,(1-.21*k)-.06*bounce,0,0);
    c.translate(-497,-575);
    c.save();
    c.translate(179,240);c.rotate((pipe?-1.36:-.76)*k-.35*bounce);c.translate(-179,-240);
    patch(c,img,70,16,170,228);
    c.restore();
    c.save();
    c.translate(599,248);c.rotate((roof?.48:.29)*k+.16*bounce);c.translate(-599,-248);
    patch(c,img,594,143,389,100);
    c.restore();
    c.save();
    c.clip(new Path2D('M0 234H974V334L945 349L968 367L990 479L966 584H0Z'));
    patch(c,img,0,232,990,351);
    c.drawImage(img,143,246,117,21,308,234,245,24);
    c.globalAlpha=.78*k;
    shape(c,'#241e20','M261 320L337 372L346 344L386 371L428 293L455 338L482 305L511 369L597 298L579 375L673 359L631 404L715 434L619 452L660 541L557 501L533 548L499 520L435 559L419 492L314 543L353 463L267 451L329 416Z');
    shape(c,'#140f11','M308 356L370 396L423 335L447 378L521 332L503 396L634 368L605 414L668 442L577 446L606 501L506 475L465 531L414 475L346 499L375 446L313 417L364 406Z');
    shape(c,null,'M340 399L273 366L246 280L195 251M342 433L224 449L194 488L91 509M562 428L678 376L732 411L820 372L842 308L939 279M571 456L740 502L765 468L924 497',10,'#120f13');
    shape(c,null,'M334 407L267 371L241 298M569 434L676 385L733 418L824 380M573 463L739 508L771 476',4,'#cf7136');
    c.restore();
    // A piece of the striped awning peels down over the till.
    c.save();c.translate(759,293);c.rotate(-.58*k+.17*bounce);c.translate(-759,-293);
    c.clip(new Path2D('M565 276H762L804 324L777 353L737 343L703 365L671 354L649 363L597 342Z'));
    patch(c,img,553,270,259,104);
    c.restore();
    c.restore();
    if(t<1.3) {
      c.save();c.globalAlpha*=ease((1.3-t)/.47);
      halo(c,457,443,210+18*sin(t*24),'#ff7c24');
      c.restore();
    }
    c.save();
    const u=clamp(t/.59), jab=4*u*(1-u);
    const angle=(event.kind==='sign' ? -.57 : -.4)*ease(u)+.15*bounce;
    c.translate(435+104*ease(u),145+264*ease(u)-(reduced?34:177)*jab);
    c.rotate(angle-.35*jab);c.translate(-435,-145);
    c.clip(new Path2D('M272 92L297 76L305 44L336 35L346 12L398 10L435 0H527L530 41L576 49L606 106L541 263H318Z'));
    patch(c,img,265,0,351,265);
    c.globalAlpha=.46*k;
    shape(c,'#311d16','M455 66L443 128L465 140L422 204L433 159L416 144Z');
    c.restore();
  }

  function pieces(power,hitX,hitY) {
    let seed=38921+Math.round(hitX+hitY);
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    const list=[];
    const kick=.8+.2*power;
    for(let i=0;i<78;i++){
      const chip=i<63;
      const x=chip?370+random()*214:hitX;
      const y=chip?384+random()*84:hitY;
      const far=i%3===0;
      const target=far?1100+random()*965:random()*1050+53;
      const height=kick*(far?530+random()*699:270+random()*729);
      const duration=.54+height*.00044+random()*.16;
      list.push({chip,x,y,dx:target-x,height,duration,delay:.018+random()*.155,
        scale:chip?.57+random()*.67:.65+random()*.8,angle:random()*PI,spin:(6+random()*14)*(i%2?1:-1),
        bounce:.2+random()*.21,light:i%3!==1,keep:i%4===1});
    }
    return list;
  }

  function volley(c,list,t,a,reduced) {
    const boost=min(1.82,max(1,.185/a));
    for(const p of list) {
      const age=t-p.delay;
      if(age<0)continue;
      const u=clamp(age/p.duration), s=max(0,age-p.duration);
      let x=p.x+p.dx*u, y=p.y+(579-p.y)*u-(reduced?.57:1)*4*p.height*u*(1-u);
      let rotation=p.angle+age*p.spin;
      let opacity=1;
      if(s>0){
        if(x>1185){
          opacity=1-ease(s/.23);
          x+=p.dx*s/p.duration;
          y+=p.height*3.8*s/p.duration+620*s*s;
        }else{
          const f=clamp(s/p.bounce),g=clamp((s-p.bounce)/.14);
          x+=p.dx*.093*(2*f-f*f+.22*(2*g-g*g));
          y-=p.height*.106*(4*f*(1-f)+g*(1-g));
          const end=p.angle+p.spin*(p.duration+.55*p.bounce);
          const rest=Math.round(end/PI)*PI+.23*sin(p.angle*8);
          rotation=p.angle+p.spin*(p.duration+.55*p.bounce*(2*f-f*f))+(rest-end)*ease(g);
          y-=ease(g)*(3+12*abs(cos(p.angle*7)));
          if(!p.keep||x>1178)opacity=1-ease((s-.4)/.4);
        }
      }
      if(opacity<=0)continue;
      const k=p.scale*boost*(1-.31*ease((age-p.duration)/.56));
      c.save();c.globalAlpha*=opacity;c.translate(x,y);c.rotate(rotation);c.scale(k,k);
      if(p.chip)fry(c,p.light,rotation);
      else {
        shape(c,'#453327','M-38 -13L-11 -29L33 -15L17 4L-12 17Z',6);
        shape(c,'#b58249','M-38 -13L-11 -29L26 -15L-8 -19Z');
      }
      c.restore();
    }
  }

  function blast(c,event,t,reduced) {
    if(t>1.47)return;
    const {x,y,power}=event;
    if(t<.6){
      c.save();
      c.globalAlpha*=1-ease((t-.1)/.5);
      const size=(.81+.19*power)*(.75+.25*ease(t/.19));
      halo(c,x,y,413*size,'#ffb119');
      halo(c,491,394,461*size,'#ff6410');
      if(t<.27){
        c.save();c.translate(x,y);
        c.globalAlpha*=1-ease(t/.27);
        const s=.6+1.16*ease(t/.25);c.scale(s,s);
        shape(c,'#ffa11d','M-176 -92L-46 -62L-26 -159L46 -60L148 -125L118 -25L223 -1L91 46L144 127L12 88L-56 152L-54 75L-184 93L-116 9L-205 -14Z',6);
        c.scale(.72,.72);shape(c,'#fff4b3','M-176 -92L-46 -62L-26 -159L46 -60L148 -125L118 -25L223 -1L91 46L144 127L12 88L-56 152L-54 75L-184 93L-116 9L-205 -14Z');
        c.restore();
      }
      c.restore();
    }
    for(let i=0;i<13;i++){
      const f=clamp((t-.026*i)/1.11);
      if(f===0||f===1)continue;
      const u=i*2.37,r=(47+17*(i%5))*(.59+f);
      const px=467+cos(u)*(136+f*296)+f*128,py=399+sin(u)*(115+f*142)-f*512;
      c.save();c.globalAlpha*=sin(PI*f)*.58;
      oval(c,'#322b2d',px,py,r,r*.86);
      oval(c,'#55453b',px-r*.14,py-r*.32,r*.62,r*.6);
      if(f<.38){
        c.globalAlpha*=1-f/.38;
        oval(c,'#ee7026',px-r*.27,py+r*.37,r*.78,r*.54);
      }
      c.restore();
    }
    for(let i=0;i<35;i++){
      const f=clamp((t-.018*(i%6))/(.43+.063*(i%9)));
      if(f===0||f===1)continue;
      const angle=i*2.39,r=(210+(i*61%100)*5.1)*f*(reduced?.72:1);
      const px=x+r*cos(angle),py=y+r*sin(angle)+440*f*f;
      c.save();c.translate(px,py);c.rotate(Math.atan2(r*sin(angle)+880*f*f,r*cos(angle)));
      c.globalAlpha*=(1-f);
      c.scale(1.4-f,1.2);
      shape(c,'#ff8520','M-80 0L-6 -8L7 0L-3 7Z');
      shape(c,'#fff9a4','M-61 0L-4 -4L4 0L-3 4Z');c.restore();
    }
  }

  globalThis.FryShop = class FryShop {
    constructor(){this.reset()}
    reset(){
      this.broken=false;this.age=0;this.kind=null;this.event=null;this.reduced=false;
      this.visitor=null;
    }
    knock(x,y){
      if(this.broken||!Number.isFinite(x)||!Number.isFinite(y))return false;
      // Tapping again accents the knock without snapping his head back inside.
      this.visitor??={age:0,side:x<465?-1:1};
      Object.assign(this.visitor,{x,y,pulse:0});
      return true;
    }
    hit(x,y,power=1,kind='roof'){
      if(this.broken)return false;
      this.visitor=null;
      this.broken=true;this.kind=kind;this.age=0;
      power=clamp(power);
      this.event={x,y,power,kind,pieces:pieces(power,x,y)};
      return true;
    }
    update(dt,reduced){
      this.reduced=!!reduced;
      if(this.broken)this.age+=max(0,dt);
      if(this.visitor){
        this.visitor.age+=max(0,dt);
        this.visitor.pulse+=max(0,dt);
        if(this.visitor.age>=3.07)this.visitor=null;
      }
    }
    draw(c,img,sx,sy,a,t=0,watching=false){
      if(!this.broken){
        c.drawImage(img,0,0,1199,717,sx,sy-590*a,1199*a,717*a);
        // The same apron, hat and spatula are visible before and after the hit.
        c.save();c.translate(sx,sy-590*a);c.scale(a,a);
        c.beginPath();c.rect(297,355,278,140);c.clip();
        c.lineJoin=c.lineCap='round';
        c.save();
        const alert=watching?1:0;
        const age=this.visitor?.age||0;
        const out=ease((age-.09)/.36)-ease((age-2.61)/.46);
        if(this.visitor)c.globalAlpha*=1-ease((out-.17)/.4);
        c.translate(401+8*sin(1.6*t),452+2*sin(5*t));
        c.scale(.91,.91);chef(c,t,0,0,true,alert,!!this.visitor);c.restore();
        patch(c,img,296,431,90,64);
        patch(c,img,409,438,110,57);
        c.restore();
        if(this.visitor){
          c.save();c.translate(sx,sy-590*a);c.scale(a,a);c.lineJoin=c.lineCap='round';
          atWindow(c,this.visitor,t,a,this.reduced,alert,out);
          c.restore();
        }
        return;
      }
      c.save();c.translate(sx,sy-590*a);c.scale(a,a);c.lineJoin=c.lineCap='round';
      wreck(c,img,this.event,this.age,this.reduced);
      c.restore();
    }
    drawFront(c,img,sx,sy,a){
      if(!this.broken)return;
      c.save();c.translate(sx,sy-590*a);c.scale(a,a);c.lineJoin=c.lineCap='round';
      blast(c,this.event,this.age,this.reduced);
      volley(c,this.event.pieces,this.age,a,this.reduced);
      throwChef(c,this.age,a,this.reduced);
      c.restore();
    }
  };
})();
