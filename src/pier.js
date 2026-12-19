(() => {
  'use strict';
  const { sin, cos, min, max, exp, PI } = Math;
  const ink = '#201c17', cut = '#bf8249', light = '#f3bd72';
  // Sheet coordinates relative to the upper-left of each pier.
  const lamp = [1049,5,1194,5,1194,185,1169,185,1161,169,1147,187,1138,162,1049,162];
  const posts = [
    {x:619, y:224, w:85, path:[560,158,686,158,686,226,652,234,636,222,616,239,590,222,560,232]},
    {x:756, y:253, w:73, iron:true, path:[699,160,810,160,810,250,773,250,754,263,726,249,699,250]},
    {x:869, y:189, w:109, path:[805,53,939,53,939,188,927,205,904,184,896,209,875,188,850,211,839,190,805,208]},
    {x:1038, y:224, w:82, path:[987,165,1091,165,1091,224,1065,237,1050,221,1034,238,1015,224,987,235]}
  ];

  function path(c, pts) {
    c.moveTo(pts[0], pts[1]);
    for (let i=2; i<pts.length; i+=2) c.lineTo(pts[i], pts[i+1]);
    c.closePath();
  }
  function poly(c, pts, fill, border=ink, width=4) {
    c.beginPath(); path(c,pts);
    if (border) { c.strokeStyle=border; c.lineWidth=width; c.stroke(); }
    c.fillStyle=fill; c.fill();
  }
  function notch(c, pts) {
    c.beginPath(); c.rect(0,0,1199,510); path(c,pts); c.clip('evenodd');
  }
  function line(c,x,y,dx,dy,color,width) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(dx,dy); c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  function timber(c,img,pts,x,y,w,h,vertical=false) {
    c.save(); c.beginPath(); path(c,pts);
    c.strokeStyle=ink; c.lineWidth=4; c.stroke(); c.clip();
    if(vertical) c.drawImage(img,830,1025,86,51,x,y,w,h);
    else c.drawImage(img,307,1081,98,34,x,y,w,h);
    c.restore();
  }
  function cord(c,x,y,sign,t,length) {
    const swing=sign*length*(0.43+1.33*cos(t*12)*exp(-3*t));
    const drop=length*(1-exp(-6*t));
    c.save(); c.translate(x,y); c.lineCap='round';
    c.beginPath(); c.moveTo(0,0);
    c.bezierCurveTo(sign*28,7,swing-sign*18,drop*.58,swing,drop);
    for (const [shade,w] of [[ink,13],['#875a33',10],['#eabe7e',5]]) {
      if (w===5) c.setLineDash([4,5]);
      c.strokeStyle=shade; c.lineWidth=w; c.stroke();
    }
    c.setLineDash([]);
    for (const d of [-1,0,1]) line(c,swing,drop,swing+sign*6+d*10,drop+14-4*d,light,2);
    c.restore();
  }
  // Jagged board ends and exposed fibres remain after the plume disperses.
  function deck(c, img, damage, left, reduced) {
    const t=reduced?2:damage.age;
    c.save();
    c.translate(damage.deckX,(left?590:284)+sin(36*t)*exp(-7*t)*16);
    c.scale(left?.86:1, left?.82:1);
    poly(c,[-153,4,-97,-7,-51,-4,-31,-10,59,-9,80,-4,142,0,113,27,72,39,32,47,-17,39,-114,42], '#101e1d');
    timber(c,img,[-146,5,-114,-7,-47,-12,-72,-3,-24,3,-73,8,-39,12,-112,22,-143,19],-146,-12,122,36);
    poly(c,[-110,4,-72,-4,-24,3,-85,0,-58,6], '#e3ac6c',null);
    timber(c,img,[144,-1,76,-8,34,-1,83,3,20,15,59,16,54,29,126,21],20,-8,124,38);
    poly(c,[82,4,38,-1,91,4,31,13],light,null);
    timber(c,img,[-100,28,-31,23,-45,30,8,32,-48,38,-12,64,-74,44,-96,48],-100,23,109,42,true);
    line(c,-42,35,-16,60,cut,3);
    for(let i=0;i<6;i++){
      const sign=i%2?1:-1, y=3+i*5;
      line(c,sign*105,y,sign*(40+i*5),y+sin(i*3)*6,i%3?'#452619':light,3);
    }
    cord(c,78,29,1,t,85);
    c.restore();
  }
  function stump(c, img, d, reduced) {
    const {x,y,w,iron}=d.post;
    c.save(); c.translate(x,y+8);
    c.scale(w/100,1);
    timber(c,img,[-52,12,-50,-10,-43,1,-31,-6,-22,8,-19,-19,-11,2,18,-9,28,6,41,-4,47,-13,53,9,29,16,-26,18],-52,-19,106,38,true);
    poly(c,[-45,5,-26,6,-10,2,2,5,22,1,47,6,29,11,-28,12],iron?ink:'#955a31',null);
    for(let i=-2;i<=2;i++) line(c,i*16,5,i*17-1,i%2?-8:12,iron?'#d77b31':light,2);
    if (!iron) cord(c,42,14,1,reduced?2:d.age,89);
    c.restore();
  }
  function debris(c,d,img,reduced) {
    const t=d.age;
    if (t>1.4 || reduced) return;
    const isLamp=d.kind==='lamp';
    c.save(); c.lineJoin='round';
    if (d.post || isLamp) {
      const x=isLamp?1127:d.post.x, y=isLamp?109:d.post.y-34;
      const dir=x>760?-1:1;
      c.save();
      c.translate(x+dir*t*540,y-655*t+1090*t*t);
      c.rotate(dir*t*(isLamp?8:5.4));
      c.translate(-x,-y);
      c.beginPath(); path(c,isLamp?lamp:d.post.path); c.clip();
      c.drawImage(img,0,802,1199,510,0,0,1199,510);
      if (isLamp) {
        poly(c,[1077,87,1129,85,1126,128,1118,136,1087,135,1078,118],'#272723');
        line(c,1101,86,1107,116,'#83603a',4);
        line(c,1077,105,1127,102,'#865531',5);
      }
      c.restore();
    }
    c.translate(d.x,d.y);
    if(t<.23) {
      const k=t/.23;
      c.save(); c.globalAlpha=1-k;
      c.globalCompositeOperation='lighter';
      const radius=isLamp?245:165;
      const glow=c.createRadialGradient(0,0,0,0,0,radius);
      glow.addColorStop(0,'#fffab8');glow.addColorStop(.36,'#ec671990');glow.addColorStop(1,'#ff740000');
      c.fillStyle=glow;c.fillRect(-radius,-radius,radius*2,radius*2);
      for(let i=0;i<10;i++){
        const a=i*PI/5, r=38+98*k;
        line(c,cos(a)*r*.52,sin(a)*r*.52,cos(a)*r,sin(a)*r,'#ffe095',10*(1-k));
      }
      c.restore();
    }
    for (const p of d.chips) {
      const f=t/p.life;
      if (f>=1) continue;
      const x=p.x+p.vx*t,y=p.vy*t+1080*t*t;
      c.save(); c.globalAlpha*=min(1,4*(1-f)); c.translate(x,y);
      if (p.spark) {
        c.rotate(Math.atan2(p.vy+2160*t,p.vx));
        c.globalCompositeOperation='lighter';
        poly(c,[0,-4,6,0,0,4,-p.len,0],'#ff8c1a',null);
        line(c,0,0,-p.len*.56,0,'#ffe279',3);
      } else {
        c.rotate(p.spin*t+p.angle);
        const l=p.len,h=p.len*.24;
        const pts=[-l*.5,-h*.43,l*.48,-h*.5,l*.27,0,l*.54,h*.42,-l*.3,h*.55];
        if (isLamp) poly(c,[-l*.44,-h,l*.46,-h*.5,-l*.15,h*.6],'#bff9edb8','#456762',2);
        else if(l>44) timber(c,img,pts,-l*.5,-h*.51,l*1.05,h*1.08);
        else poly(c,pts,p.shade,ink,3);
        line(c,-l*.4,-h*.36,l*.35,-h*.42,isLamp?'#fffcd6':light,2.2);
      }
      c.restore();
    }
    c.restore();
  }

  globalThis.Breakwater=class Breakwater {
    constructor(){ this.reset(); }
    reset(){ this.damage=Object.create(null); this.reduced=false; }
    hit(kind,x,y,power=1) {
      if(kind!=='post'&&this.damage[kind]) return false;
      const isLamp=kind==='lamp';
      const post=kind==='post'?posts.reduce((p,q)=>Math.abs(x-p.x)<Math.abs(x-q.x)?p:q):null;
      const key=post?'post'+post.x:kind;
      if(this.damage[key])return false;
      const deckX=max(111,min(1088,x));
      const chips=[], strength=.68+.32*min(1,max(0,power));
      for(let i=0;i<(isLamp?32:19);i++){
        const j=i+Math.round(x)%27;
        const spark=isLamp?i%4!==0:i%6===1;
        const dir=j%2?1:-1;
        chips.push({x:42*sin(j*7),vx:dir*(95+(j*227)%539)*strength,
          vy:-(240+(j*149)%640)*strength,life:.56+(j*17%63)*.01,
          spin:dir*(4+j*7%12),angle:cos(j*4),spark,
          len:spark?24+j*9%62:isLamp?17+i%22:i===0?121:16+j*29%58,
          shade:isLamp?'#84c4bb':['#774527','#c58447','#b37746','#5a3924'][i%4]});
      }
      this.damage[key]={kind,x,y,post,chips,age:0,deckX};
      return true;
    }
    update(dt,reduced) {
      this.reduced=!!reduced;
      for(const key in this.damage) {
        const d=this.damage[key];
        d.age=min(3,d.age+dt);
      }
    }
    drawRight(c,img,dx,dy,b) {
      const {rightPier,lamp:broken}=this.damage;
      const snapped=posts.map(post=>this.damage['post'+post.x]).filter(Boolean);
      if(!rightPier&&!snapped.length&&!broken) {
        c.drawImage(img,0,802,1199,510,dx,dy-284*b,1199*b,510*b);
        return;
      }
      c.save(); c.translate(dx,dy-284*b); c.scale(b,b);
      const age=min(rightPier?.age??3,...snapped.map(p=>p.age),broken?.age??3);
      if(!this.reduced&&age<1) {
        const shake=sin(36*age)*exp(-7*age);
        c.translate(4*shake,13*shake); c.rotate(-.008*shake);
      }
      c.save();
      if(broken) notch(c,lamp);
      for(const p of snapped)notch(c,p.post.path);
      c.drawImage(img,0,802,1199,510,0,0,1199,510);
      c.restore();
      c.lineJoin='round';
      for(const p of snapped)stump(c,img,p,this.reduced);
      if(broken) {
        poly(c,[1136,189,1142,169,1156,178,1167,163,1173,186,1159,193],'#80512a');
        line(c,1152,180,1145,151,'#372a20',6);
        line(c,1145,151,1130,147,'#df8b41',4);
      }
      if(rightPier) deck(c,img,rightPier,false,this.reduced);
      c.restore();
    }
    drawFront(c,img,{sx,sy,a,dx,dy,b}) {
      for (const key in this.damage) {
        const d=this.damage[key], left=key==='leftPier';
        if(!left&&(this.reduced||d.age>1.4)) continue;
        c.save();
        c.translate(left?sx:dx,left?sy-590*a:dy-284*b);
        c.scale(left?a:b,left?a:b); c.lineJoin='round';
        if(left) deck(c,img,d,true,this.reduced);
        debris(c,d,img,this.reduced);
        c.restore();
      }
    }
  };
})();
