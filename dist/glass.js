/* Starlit hourglass. All distances are in instrument coordinates, relative
   to the neck. The metal, glass optics and granular materials are cached
   separately so a change of gravity need only move the actual sand. */
(function() {
  'use strict';
  const {clamp}=SandPhysics;
  const PI=Math.PI,TAU=2*PI, D=206, R=99;
  const S=2.5, WIDTH=304, HEIGHT=500;
  let seed=712;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const cnv=document.getElementById('glass'),out=cnv.getContext('2d');
  function layer(w=WIDTH,h=HEIGHT,s=S){
    const el=document.createElement('canvas');el.width=w*s;el.height=h*s;
    const c=el.getContext('2d');c.setTransform(s,0,0,s,w*s/2,h*s/2);return c;
  }
  function paint(c,item){c.drawImage(item.canvas,-WIDTH/2,-HEIGHT/2,WIDTH,HEIGHT)}
  function grad(c,x,y,x2,y2,stops){
    const g=c.createLinearGradient(x,y,x2,y2);
    for(const [z,k] of stops)g.addColorStop(z,k);
    return g;
  }
  function oval(c,x,y,rx,ry,color) {
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();
  }
  function radiance(c,x,y,r,col,m=1){
    c.save();c.translate(x,y);c.scale(1,m);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,col);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
  }
  function gleam(c,x,y,r,opacity,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=opacity;
    c.globalCompositeOperation='lighter';
    radiance(c,0,0,2.2*r,'#ffa44177');
    c.fillStyle='#ffefd4';c.beginPath();c.moveTo(0,-1.15*r);
    for(let j=0;j<4;j++){c.rotate(PI/2);c.quadraticCurveTo(-r*.046,-r*.046,0,-r*1.15)}
    c.fill();oval(c,0,0,r*.13,r*.13,'white');c.restore();
  }
  const edge=new Float32Array(D*8+1);
  // Cubic lathe profile. Retain both the polygon for clipping and the
  // radius as a function of height for volume integration and reflections.
  function segment(p0,p1,p2,p3) {
    const cubic=(t,a,b,c,d)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t*t*t;
    for(let i=0;i<=4000;i++){
      const t=i/4000;
      const z=cubic(t,p0[1],p1[1],p2[1],p3[1]);
      edge[Math.round(z*8)]=cubic(t,p0[0],p1[0],p2[0],p3[0]);
    }
  }
  segment([3.8,0],[3.8,25],[95,61],[98,129]);
  segment([98,129],[100,168],[84,198],[57,203]);
  segment([57,203],[39,206],[12,206],[0,206]);
  function radius(y){return edge[Math.min(D*8,Math.round(8*Math.abs(y)))]}
  function bulb(sign,shrink=0){
    const path=new Path2D();
    for(let k=0;k<=D*2;k++){
      let y=k/2;path.lineTo(Math.max(0,radius(y)-shrink),sign*y);
    }
    for(let k=D*2;k>=0;k--){
      let y=k/2;path.lineTo(-Math.max(0,radius(y)-shrink),sign*y);
    }
    path.closePath();return path;
  }
  const chambers=[bulb(-1,1.1),bulb(1,1.1)];
  const brass=[
    [0,'#6e3e21'],[.02,'#d2954e'],[.042,'#ffdea0'],[.07,'#af6726'],[.10,'#74421d'],
    [.145,'#ca8c45'],[.203,'#fff4bf'],[.244,'#ffe8a1'],[.281,'#cf8b3f'],[.39,'#9a5725'],
    [.47,'#c68a43'],[.56,'#fed987'],[.6,'#efb55e'],[.7,'#834317'],[.765,'#5f3216'],
    [.837,'#b2773f'],[.901,'#f9cd7b'],[.93,'#ffe294'],[.96,'#a76b32'],[.99,'#532b15'],[1,'#e5ad68']
  ];
  const bronze=[
    [0,'#492819'],[.05,'#ac6938'],[.12,'#362014'],[.23,'#c78a47'],[.34,'#41261c'],[.53,'#8a5829'],
    [.7,'#382116'],[.85,'#754427'],[.92,'#b3763b'],[1,'#402312']
  ];
  const enamel=[[0,'#17181a'],[.07,'#4f4840'],[.11,'#111525'],[.22,'#604d37'],[.31,'#28252b'],
    [.58,'#37312d'],[.74,'#141321'],[.86,'#252329'],[.94,'#564336'],[1,'#111923']];
  const pin=[
    [0,'#5d331b'],[.085,'#e8a555'],[.155,'#ffe2a0'],[.27,'#a45a2a'],[.34,'#d07b33'],
    [.43,'#ffe391'],[.53,'#fff5c2'],[.64,'#dea04b'],[.76,'#8f4822'],[.89,'#532e1b'],[.97,'#cd8939'],[1,'#ffd17b']
  ];
  // A curved frontal surface of a turned metal ring.
  function band(c,x,y,r,h,d,colors=brass,bevel=.7){
    c.save();c.translate(x,y);
    const p=new Path2D();
    p.moveTo(-r,0);p.bezierCurveTo(-r,d*1.34,r,d*1.34,r,0);
    p.quadraticCurveTo(r+bevel,h*.5,r,h);
    p.bezierCurveTo(r,h+d*1.34,-r,h+d*1.34,-r,h);
    p.quadraticCurveTo(-r-bevel,h*.5,-r,0);
    c.fillStyle=grad(c,-r,0,r,0,colors);c.fill(p);
    c.save();c.clip(p);c.lineWidth=Math.max(.7,h*.32);
    for(const [pos,col] of [[h*.14,'#ffecae5f'],[h*.87,'#2b0d0775']]){
      c.strokeStyle=col;c.beginPath();c.moveTo(-r,pos);c.bezierCurveTo(-r,pos+1.34*d,r,pos+1.34*d,r,pos);c.stroke()
    }
    c.restore();c.restore();
  }
  function column(c,x){
    c.fillStyle=grad(c,x-5,0,x+5,0,pin);
    c.beginPath();c.moveTo(x-6,-174);c.quadraticCurveTo(x-3.1,0,x-6,174);
    c.lineTo(x+6,174);c.quadraticCurveTo(x+3.1,0,x+6,-174);c.closePath();c.fill();
    for(const side of [-1,1]){
      c.save();c.translate(x,0);c.scale(1,side);
      const turned=(y,r,h,tones=pin)=>band(c,0,y,r,h,r*.15,tones);
      turned(116,5.3,2);turned(120,5.6,1.6);turned(123,5.2,2,bronze);
      turned(144,6,3);turned(147,7,3,bronze);turned(150,7,3);
      turned(153,6,7,bronze);turned(159,7.5,2.7);
      oval(c,0,170,7.5,11,grad(c,-7.5,0,7.5,0,pin));
      turned(178,8,3.7);turned(182,6.7,2,bronze);
      turned(184,7.5,12);turned(196,9.3,2.6,bronze);
      turned(198,10.8,5);turned(202,13,6);
      c.restore()
    }
  }
  function cap(c,sign) {
    c.save();c.scale(1,sign);
    // Rolled edges, stepped plinth and dark inlay.
    band(c,0,198,82,5.5,9,bronze);
    band(c,0,200.6,87,5.1,8.9);
    band(c,0,204.6,134,3.1,8.8,bronze);
    band(c,0,206,138,4,9.6);
    band(c,0,209.7,137,2.7,9.4,bronze);
    band(c,0,212,134,11,9.35,enamel);
    band(c,0,211.7,135,1.4,9.35);
    // Small engraved diamonds follow the elliptical rim.
    for(let j=-17;j<=17;j++){
      const t=j*.083,x=133*Math.sin(t),y=217.8+9.15*Math.cos(t);
      c.save();c.translate(x,y);c.scale(Math.cos(t),1);c.rotate(-.075*Math.sin(t));
      c.fillStyle=j%4===0?'#ffe29d':'#dfae68';
      if(Math.abs(j)<2||j%4===0){
        c.rotate(PI/4);const d=j===0?3.6:1.8;
        c.fillRect(-d,-d,d*2,d*2);
        if(j===0){c.fillStyle='#81532b';c.fillRect(-1.8,-1.8,3.6,3.6)}
      } else {c.globalAlpha=.82;c.fillRect(-3,-.45,6,.9)}
      c.restore();
    }
    band(c,0,222.1,135,1.9,9.45);
    band(c,0,223.5,137,3.4,9.5,bronze);
    band(c,0,226.3,140,5,9.65);
    band(c,0,231,137.5,2.6,9.5,bronze);
    band(c,0,233.2,130,2.7,9);
    radiance(c,-79,232,20,'#fff0a439',.37);
    radiance(c,111,214,10,'#ffe7a456',.6);
    c.restore();
  }
  function base(c){
    for(const k of [-1,1]){
      c.save();c.scale(1,k);
      oval(c,0,208.5,137,9.4,grad(c,-137,0,137,0,brass));
      oval(c,0,208.8,134,8.85,grad(c,-137,0,137,0,enamel));
      oval(c,0,203.4,87,9.3,grad(c,-80,0,80,0,bronze));
      c.restore();
    }
    column(c,-117);column(c,117);
    for(const k of [-1,1]){
      const shape=bulb(k);
      c.save();c.clip(shape);
      c.fillStyle=grad(c,0,0,0,206*k,[[0,'#b9c8d044'],[.1,'#87d4eb32'],[.28,'#4a94c52f'],[.63,'#13477578'],[.9,'#06214590'],[1,'#eead5654']]);
      c.fillRect(-101,-210,202,420);
      radiance(c,5,119*k,102,'#8ca4cd2a',.9);
      radiance(c,0,201*k,88,'#fabe664f',.21);
      c.restore();
    }
  }
  // Hot and cold studio reflections follow the changing radius of the glass.
  function optics(c){
    for(const k of [-1,1]){
      c.save();c.scale(1,k);
      function strip(side,y0,y1,p,q,color,curve=0) {
        const path=new Path2D();
        for(let j=0;j<=120;j++){
          const u=j/120,y=y0+(y1-y0)*u;
          path.lineTo(side*radius(y)*(p+curve*Math.sin(u*PI)),y);
        }
        for(let j=120;j>=0;j--){
          const u=j/120,y=y0+(y1-y0)*u;
          path.lineTo(side*radius(y)*(p+curve*Math.sin(u*PI)+(q-p)*Math.sin(u*PI)**.57),y);
        }
        path.closePath();c.fillStyle=typeof color==='string'?color:grad(c,0,y0,0,y1,color);c.fill(path);
      }
      const outer=bulb(1);
      c.save();c.clip(outer);
      // A refractive dark fringe under a double, high-Fresnel rim.
      const ix=grad(c,-99,0,99,0,[[0,'#d3fcff43'],[.1,'#f4faff13'],[.32,'#d9f9ff0b'],[.48,'#fff4c000'],[.75,'#c9c9fb05'],[.92,'#ffdda01f'],[1,'#ffc88444']]);
      c.fillStyle=ix;c.fillRect(-100,0,200,208);
      c.lineJoin='round';
      for(const [w,tone] of [[12,'#11193664'],[7,'#f0fbff5a'],[4.5,'#12244895'],[2.2,'#e4f8ffc5']]){
        c.strokeStyle=tone;c.lineWidth=w;c.stroke(outer);
      }
      c.restore();
      for(const i of [-1,1]){
        strip(i,1,199,.955,.916,[[0,'#e6fcff70'],[.22,'#fffdf09c'],[.51,'#63bde126'],[.81,'#afdeff5a'],[1,'#ffc368b0']]);
        strip(i,8,201,.986,.977,[[0,'#ffdda355'],[.41,'#fff2bbbb'],[.67,'#ffc24d88'],[1,'#ffc38662']]);
        strip(i,57,200,.877,.834,[[0,'#dafeff00'],[.48,'#b7ebfa25'],[.8,'#b7ebfa22'],[1,'#b7ebfa00']],.016);
        strip(i,143,204,.938,.876,[[0,'#ffe3c000'],[1,'#ffc56f9a']],.023);
      }
      strip(-1,15,185,.843,.672,[[0,'#def2ff00'],[.28,'#f7fcff30'],[.61,'#ffffef3a'],[1,'#dcf1ff00']],-.038);
      strip(-1,39,174,.863,.803,[[0,'#def2ff00'],[.4,'#f0ffffba'],[.66,'#fffde6c6'],[1,'#dcf1ff00']],-.031);
      strip(-1,82,158,.723,.702,[[0,'#def2ff00'],[.56,'#fffefc79'],[1,'#fff9dc00']],-.008);
      strip(-1,139,184,.811,.753,[[0,'#def2ff00'],[.63,'#fffadb9a'],[1,'#ffe6ae00']],-.027);
      strip(-1,26,132,.929,.903,[[0,'#ecf8ff00'],[.29,'#f2fcffca'],[1,'#fff8dd00']]);
      strip(1,44,160,.786,.743,[[0,'#ebf8ff00'],[.40,'#fffefe52'],[1,'#e9f9ff00']],-.026);
      strip(1,70,189,.891,.852,[[0,'#ffe8c100'],[.37,'#ffe8d670'],[.65,'#fff3cfa8'],[1,'#e9f9ff00']],.005);
      strip(1,143,191,.793,.746,[[0,'#e8f7ff00'],[.58,'#fff6cb70'],[1,'#fffac600']]);
      c.restore();
    }
  }
  const rear=layer(),front=layer();
  base(rear);optics(front);cap(front,1);cap(front,-1);

  // Project weighted samples of the two solids onto the gravity axis. A
  // cumulative histogram makes fill volume independent of angle and shape.
  const cells=[];
  for(let y=.25;y<D;y+=.5){
    const r=radius(y)-1.05;
    for(let x=.5;x<r;x++){
      const chord=2*Math.sqrt(r*r-x*x),ring=PI*x;
      cells.push(x,y,chord,ring,-x,y,chord,ring);
    }
  }
  const xyz=new Float32Array(cells);cells.length=0;
  const bins=[new Float64Array(1600),new Float64Array(1600)];
  const slopes=[0,0], levels=[0,0], last={angle:NaN,a:-2};
  let gx=0,gy=1;
  function makeBins(xDown,yDown){
    gx=xDown;gy=yDown;
    const fall=clamp((Math.abs(gy)-.68)/.31,0,1);
    const vertical=fall**2;
    for(let j=0;j<2;j++){
      const s=j?1:-1,receiving=gy*s>0;
      const m=slopes[j]=(receiving?.46:-.128)*vertical;
      const bin=bins[j];bin.fill(0);
      for(let i=0;i<xyz.length;i+=4){
        const x=xyz[i],y=s*xyz[i+1],w=xyz[i+2]*(1-vertical)+xyz[i+3]*vertical;
        const u=x*gy-y*gx,v=x*gx+y*gy;
        const a=(v-m*Math.abs(u))*2.5+800,n=Math.floor(a),e=a-n;
        bin[n]+=w*(1-e);bin[n+1]+=w*e;
      }
      for(let n=1598;n>=0;n--)bin[n]+=bin[n+1];
    }
  }
  function surface(j,volume){
    const bin=bins[j],target=bin[0]*volume*.715;
    let lo=0,hi=1599;
    while(hi-lo>1){
      const m=(hi+lo)>>1;
      if(bin[m]>target)lo=m;else hi=m;
    }
    return (lo-800+(bin[lo]-target)/(bin[lo]-bin[hi]||1)-.5)/2.5;
  }
  const mat=layer(204,416,2);
  function grains(){
    const c=mat;
    c.fillStyle=grad(c,-99,0,99,0,[
      [0,'#86360b'],[.07,'#eb8f27'],[.17,'#ffbc44'],[.285,'#ffcf60'],
      [.41,'#fab03a'],[.54,'#ec9225'],[.69,'#f4a52a'],[.805,'#d17418'],[.91,'#ab4608'],[1,'#ffb53c']]);
    c.fillRect(-102,-208,204,416);
    // Stochastic grains, including occasional bright quartz facets.
    const pixels=c.getImageData(0,0,c.canvas.width,c.canvas.height),buf=pixels.data;
    for(let i=0;i<buf.length;i+=4){
      let z=random(),d=(random()+random()-1)*56+(z>.91?48:z<.13?-45:0);
      buf[i]+=d*.56;buf[i+1]+=d;buf[i+2]+=d*.96;
    }
    c.putImageData(pixels,0,0);
    const colors=['#73340777','#af510575','#fff9b3b5','#fff9c599','#ffca53af','#ffdc66a5'];
    for(let i=0;i<14500;i++){
      const x=random()*202-101,y=random()*416-208;
      const r=.25+.68*random()**2;
      oval(c,x,y,r,r*.83,colors[Math.floor(random()*colors.length)]);
    }
  }
  grains();
  const body=layer();
  function sandShape(c,j,amt) {
    if(amt<=0){levels[j]=300;return}
    const h=levels[j]=surface(j,amt),s=slopes[j];
    c.save();c.clip(chambers[j]);
    // u = transverse to gravity, v = down. The receiving pile has an
    // angle of repose, while the draining pile has a shallow crater.
    c.transform(gy,-gx,gx,gy,0,0);
    const line=u=>h+s*Math.abs(u)+.24*Math.sin(.65*u)+.145*Math.sin(u*2.64);
    const mound=new Path2D();mound.moveTo(-251,260);
    for(let i=-250;i<=250;i+=1)mound.lineTo(i,line(i));
    mound.lineTo(251,260);mound.closePath();
    c.save();c.clip(mound);
    c.save();c.transform(gy,gx,-gx,gy,0,0);
    c.drawImage(mat.canvas,-102,-208,204,416);
    c.restore();
    c.fillStyle=grad(c,0,h-18,0,h+124,[[0,'#fff588b0'],[.19,'#ffdf652e'],[.55,'#f9a0120b'],[.93,'#a6370063'],[1,'#88320842']]);
    c.fillRect(-250,-252,500,512);
    if(s>0){
      c.fillStyle=grad(c,-95,h,85,h+21,[[0,'#ffbe342c'],[.5,'#fffcb328'],[.58,'#cb600563'],[1,'#a8411242']]);
      c.fillRect(-251,-251,502,502);
    }
    // Fine reflected light travels along the free surface.
    for(const [size,col] of [[22,'#ffdf663d'],[9,'#ffe67968'],[4,'#ffeb8aaf'],[1.7,'#fff4b8']]){
      c.strokeStyle=col;c.lineWidth=size;c.lineJoin='round';c.stroke(mound);
    }
    c.restore();
    // Specular flecks on individual grains gather at the lip.
    for(let i=-118;i<119;i+=.8){
      const wave=Math.sin(i*426.2)*Math.sin(i*20.24);
      const y=line(i)+wave*1.7+1;
      oval(c,i,y,.48+wave*.36,.54,wave>0?'#fffac6':'#f8bd42');
    }
    c.restore();
  }
  function updateBody(a,angle){
    const delta=Math.abs(angle-last.angle);
    if(!Number.isFinite(delta)||delta>.0035||angle!==last.angle&&Math.abs(Math.sin(angle))<.0001){
      last.angle=angle;makeBins(Math.sin(angle),Math.cos(angle));
    } else if(Math.abs(last.a-a)<(a<.005||a>.995?.000022:.00009) && (a===last.a || a>0&&a<1))return;
    last.a=a;
    body.clearRect(-152,-250,304,500);
    sandShape(body,0,a);sandShape(body,1,1-a);
  }
  const drops=[],quartz=[];
  for(let i=0;i<112;i++) drops.push([random(),(random()+random()-1),random(),random()]);
  for(let i=0;i<130;i++)quartz.push([random()*184-92,random()*402-201,random()*TAU,random()]);
  function sparkles(c,t,a){
    c.save();c.globalCompositeOperation='lighter';
    for(const [x,y,phase,p] of quartz){
      if(Math.abs(x)>radius(y)-5)continue;
      const j=y>0?1:0;
      if((j?a===1:a===0)||gx*x+gy*y<levels[j]+slopes[j]*Math.abs(gy*x-gx*y))continue;
      const z=Math.sin(phase+t*(1.1+p*1.5));
      if(z>.63) {
        c.globalAlpha=clamp((z-.63)*2.7,0,1);
        oval(c,x,y,.6+p*.72,.56+p*.72,'#fffcda');
        if(p>.7)radiance(c,x,y,4.3,'#ffe380b8');
      }
    }
    c.restore();
  }
  function stream(c,t){
    const destination=gy>0?1:0;
    let l=Math.min(206,levels[destination]);
    if(l<0)return;
    for(let d=1;d<l;d+=1.15){
      if(Math.abs(gx*d)>radius(gy*d)-1.2){l=d;break}
    }
    c.save();c.clip(chambers[destination]);c.transform(gy,-gx,gx,gy,0,0);
    const w=1+.08*Math.sin(t*15);
    c.fillStyle=grad(c,0,0,0,Math.max(l,1),[[0,'#fff8a9'],[.38,'#ffcd65cc'],[1,'#f8b84436']]);
    c.beginPath();c.moveTo(-w*1.6,-1);c.lineTo(1.6*w,-1);c.lineTo(.56*w,l);c.lineTo(-w*.54,l);c.fill();
    c.globalCompositeOperation='lighter';
    radiance(c,0,0,6,'#ff950d6b',6);
    for(let i=0;i<drops.length;i++){
      const [p,v,r,k]=drops[i];
      // A narrow uniform inlet, then free fall and ballistic rebound.
      if(i<88){
        const a=(t*1.55+p)%1.0,y=14*a+196*a*a;
        if(y>l)continue;
        const x=v*(1.6+2.8*a)+Math.sin(t*11+p)*.29;
        c.globalAlpha=.55+k*.45;
        oval(c,x,y,.28+r*.64,.42+r*.58+a*.74,k>.38?'#ffcb50':'#fffbc9');
      }else{
        const u=(t*2.15+p)%1;
        const x=v*(3+u*19),y=l-u*(1-u)*(9+29*k)+Math.abs(x)*slopes[destination];
        c.globalAlpha=(1-u)*.89;oval(c,x,y,r*.51+.27,r*.51+.27,'#ffdd6b');
      }
    }
    c.globalAlpha=.78;radiance(c,0,l,14,'#ffb13fca',.65);
    c.restore();
    radiance(c,0,0,17,'#ffbe4d71');
    oval(c,0,0,1.66,3.7,'#fff8ce');
  }
  let cw=0,ch=0,scale=1;
  function resize(w,h){
    const dp=Math.min(devicePixelRatio||1,2.5,1200/Math.max(w,h));
    cnv.style.width=w+'px';cnv.style.height=h+'px';
    cw=cnv.width=Math.floor(w*dp);ch=cnv.height=Math.floor(h*dp);scale=dp;
  }
  function draw({a,angle,gravity,running,time,zoom}){
    updateBody(a,gravity);
    const c=out,t=time*.001;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);
    c.translate(cw/2,ch/2);c.scale(zoom*scale,zoom*scale);c.rotate(angle);
    radiance(c,0,0,176,'#fab75414',1.36);
    paint(c,rear);paint(c,body);sparkles(c,t,a);
    if(running)stream(c,t);
    paint(c,front);
    gleam(c,-85,-235,6+2*Math.sin(t*1.3),.81+.15*Math.sin(t*1.3),.05);
    gleam(c,117,-177,3.7,.55+.32*Math.sin(t*2.6),.05);
    gleam(c,110,214,5.2,.74+.24*Math.sin(1.2+t*1.2),-.1);
    gleam(c,-83,108,3.2,.47+.27*Math.sin(.8+t*.95),-.15);
    if(running)gleam(c,0,0,3.5+.5*Math.sin(t*3.2),.77,.25);
  }
  window.Instrument={resize,draw};
})();
