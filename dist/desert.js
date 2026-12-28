/* A night sky and wind-cut dunes drawn for the current aspect ratio.
   Only the small twinkling stars and dust motes change between frames. */
(function(){
  'use strict';
  const back=document.querySelector('#desert'), lights=document.querySelector('#sky');
  const b=back.getContext('2d',{alpha:false}), c=lights.getContext('2d');
  const PI=Math.PI,TAU=Math.PI*2;
  let W=0,H=0,particles=[],sparkles=[],seed=17,tick=-1000;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const cloud=new Float32Array(65536);
  for(let i=0;i<65536;i++) cloud[i]=rand();
  const fade=t=>t*t*(3-2*t), lerp=(a,b,p)=>a+(b-a)*p;
  function noise(x,y){
    const ax=Math.floor(x),ay=Math.floor(y),t=fade(x-ax),f=fade(y-ay);
    const i=(ax&255)+((ay&255)<<8),j=((ax+1)&255)+((ay&255)<<8);
    return lerp(lerp(cloud[i],cloud[j],t),lerp(cloud[(i+256)&65535],cloud[(j+256)&65535],t),f);
  }
  function haze(x,y) {
    let p=0,amp=.59;
    for(let j=0;j<6;j++){
      p+=amp*noise(x,y);amp*=.537;
      let nx=x*1.95-y*.81+16;y=x*.81+y*1.95+8;x=nx;
    }
    return p-.595;
  }
  function gradient(g,stops){stops.forEach(([a,k])=>g.addColorStop(a,k));return g}
  function glow(ctx,x,y,r,k,aspect=1){
    ctx.save();ctx.translate(x,y);ctx.scale(1,aspect);
    ctx.fillStyle=gradient(ctx.createRadialGradient(0,0,0,0,0,r),[[0,k],[1,'rgba(0,0,0,0)']]);
    ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
  }
  function twinkle(ctx,x,y,r,warm,alpha){
    ctx.save();ctx.globalAlpha=alpha;
    glow(ctx,x,y,r*2.3,warm?'#ffc5658c':'#9ddaff85');
    ctx.fillStyle=warm?'#ffe1a7':'#e1f5ff';
    ctx.translate(x,y);ctx.beginPath();
    ctx.moveTo(0,-r);ctx.quadraticCurveTo(.08*r,-.05*r,.76*r,0);
    ctx.quadraticCurveTo(.08*r,.05*r,0,r);ctx.quadraticCurveTo(-.08*r,.05*r,-.76*r,0);
    ctx.quadraticCurveTo(-.08*r,-.05*r,0,-r);
    ctx.fill();ctx.restore();
  }
  // Cubic Hermite interpolation, preserving long, asymmetric lee slopes.
  function heightAt(points,x) {
    let j=1;
    while(j<points.length-1&&x>points[j][0])j++;
    const [x0,y0,m0]=points[j-1],[x1,y1,m1]=points[j],dx=x1-x0,t=(x-x0)/dx;
    return lerp(y0,y1,fade(t)) + dx*t*(1-t)*((1-t)*m0-t*m1);
  }
  const contours=[
    [[0,.57,.03],[.14,.613,.22],[.245,.59,.03],[.4,.639,.1],[.58,.642,-.076],[.76,.596,0],[.89,.618,-.24],[1,.558,-.45]],
    [[0,.594,.17],[.115,.605,-.04],[.27,.646,.08],[.47,.66,.06],[.65,.64,-.32],[.83,.617,.15],[1,.581,-.37]],
    [[0,.6,.36],[.18,.65,.11],[.41,.698,.15],[.63,.657,-.24],[.81,.606,-.36],[.93,.553,0],[1,.574,.43]],
    [[0,.561,.055],[.092,.58,.34],[.23,.672,.62],[.41,.719,.075],[.59,.753,.14],[.84,.74,-.2],[1,.69,-.34]],
    [[0,.705,-.325],[.115,.658,0],[.315,.713,.29],[.57,.775,.08],[.76,.728,-.51],[.895,.664,-.29],[1,.649,.03]],
    [[0,.711,.55],[.17,.785,.34],[.365,.83,.11],[.56,.807,-.3],[.68,.767,-.24],[.88,.715,-.5],[1,.637,-.49]],
    [[0,.736,-.08],[.055,.738,.14],[.225,.843,.55],[.445,.92,.18],[.72,.93,-.2],[.896,.87,-.44],[1,.784,-.88]],
    [[0,.889,-.64],[.11,.84,-.13],[.22,.85,.28],[.4,.961,.61],[.634,1.016,-.13],[.845,.93,-.4],[1,.806,-.79]]
  ];
  const shades=[[38,64,89],[26,51,79],[15,39,68],[10,30,57],[7,25,50],[6,21,43],[5,17,36],[3,12,27]];
  function landscape(w,h){
    const buf=b.createImageData(w,h),bytes=buf.data;
    const ratio=w/h,portrait=ratio<.88,s=portrait?.72:1,lower=portrait?.03:0;
    const e=new Float32Array(contours.length);
    const rays=new Float32Array(e.length);
    const dim=new Float32Array(e.length);
    for(let ix=0;ix<w;ix++){
      const u=ix/w,o=u-.5,d=Math.abs(o)*2,center=Math.exp(-o*o*13);
      const k=1-d**2*.24;
      for(let j=0;j<e.length;j++){
        const edge=heightAt(contours[j],u);
        e[j]=.68+(edge-.68)*s+lower+.00044*Math.sin(ix*.044+j)*Math.cos(ix*.011)+.00035*(rand()-.5);
        const slope=(heightAt(contours[j],u+.0001)-edge)*10000;
        rays[j]=Math.min(1,Math.max(.04,.33-slope*o*4));
        dim[j]=.34+.66*Math.max(0,Math.sin((u*.79+j*.247)*Math.PI*4));
      }
      let j=-1;
      for(let iy=0;iy<h;iy++){
        const v=iy/h,index=(iy*w+ix)*4;
        const grain=(rand()-.5)+(rand()-.5)*.5;
        for(let f=e.length-1;f>j;f--)if(v>=e[f]){j=f;break}
        let R,G,B;
        if(j<0){
          const y=v-lower, a=y*1.45,t=a*a;
          const mist=haze(o*ratio*3.1+59,y*3.9+12);
          const nebula=Math.pow(Math.max(0,.9-2.65*Math.abs(y-.26+o*.72)+mist*.8),2.2)*Math.max(0,mist+.09);
          const neb=nebula*34;
          const aura=Math.exp(-Math.pow((y-.416)*3,2))*center;
          const low=Math.exp(-Math.pow((y-.653+mist*.017)*11,2));
          const horizon=Math.pow(low,.41)*(.52+.48*center);
          const texture=(mist+noise(u*24,v*45)*.07)*8+grain*3.5;
          R=4+13*t+12*aura+80*low+17*horizon+texture+neb;
          G=11+44*t+23*aura+47*low+15*horizon+texture+neb*1.42;
          B=26+66*a+31*aura+16*low-horizon*2+texture*1.4+neb*1.65;
        } else {
          const [r,g,bl]=shades[j];
          const depth=(v-e[j])/s;
          const light=rays[j], stretch=dim[j];
          const width=(.016+.009*j)*(.7+.55*stretch);
          const fall=Math.exp(-depth/width);
          const hot=Math.exp(-depth/.0037);
          const lip=Math.exp(-depth*H*.94);
          const foam=(light*.76+.24)*stretch*(j<2?.17:j<4?.85:.6)*(j>3?.06+.94*d:1);
          const gold=foam*(24*fall+53*hot+124*lip);
          const facing=fall*light*(.19+.81*stretch);
          const ripples=Math.sin(145*Math.sqrt(depth+.0007)+38*u*ratio+2.2*noise(u*43,v*37));
          const tone=(grain*(5+foam*28+24*lip)+ripples*2.5)*fall*stretch;
          const vein=4*facing*noise(u*15,v*20);
          const dust=gold+vein+tone;
          R=r+dust+facing*10;G=g+dust*.67+facing*17;B=bl+dust*.37+facing*30;
          const ink=1-.4*center*Math.min(1,(v-.61)*7);
          R*=ink;G*=ink;B*=ink;
        }
        bytes[index]=R*k;bytes[index+1]=G*k;bytes[index+2]=B*k;bytes[index+3]=255;
      }
    }
    b.putImageData(buf,0,0);
  }
  function resize(){
    const w=back.clientWidth,h=back.clientHeight;
    if(!w||!h||w===W&&h===H)return;
    W=w;H=h;seed=3917;
    const dpi=Math.min(2,devicePixelRatio||1,Math.sqrt(1800000/(w*h)));
    back.width=Math.round(W*dpi);back.height=Math.round(H*dpi);
    lights.width=back.width;lights.height=back.height;
    landscape(back.width,back.height);
    b.setTransform(dpi,0,0,dpi,0,0);c.setTransform(dpi,0,0,dpi,0,0);
    sparkles=[];particles=[];
    const count=Math.round(W*H/730);
    for(let i=0;i<count;i++){
      const x=rand()*W,y=rand()*.62*H, r=.2+rand()**4*1;
      const bright=(.34+.6*rand())*Math.min(1,(.61-y/H)*5);
      if(i%37===0&&y>.09*H&&y<H*.55){
        sparkles.push([x,y,2+rand()*3.6,rand()>.4,rand()*5,1+rand()*1.5]);continue;
      }
      b.fillStyle=i%4?'#d5e9ff':'#ffe9bd';b.globalAlpha=Math.max(0,bright);
      b.beginPath();b.arc(x,y,r,0,TAU);b.fill();
      if(r>.9)glow(b,x,y,r*4,'#d3dfff50');
    }
    b.globalAlpha=1;
    for(let j=2;j<7;j++){
      for(let n=0;n<W*.57;n++){
        let x=rand(),p=heightAt(contours[j],x),y=.68+(p-.68)*(W/H<.88?.72:1)+(W/H<.88?.03:0);
        let r=rand()**4*1.15+.14;
        b.globalAlpha=(.22+.63*rand())*(Math.abs(x-.5)*1.85)**2;
        b.fillStyle='#ffd580';b.beginPath();b.arc(x*W,y*H+(rand()-.36)*H*.12*rand()**2,r,0,TAU);b.fill();
      }
    }
    b.globalAlpha=1;
    for(let i=0;i<Math.min(100,16+W*.08);i++){
      particles.push([rand()*W,H*(.51+.37*rand()),.4+rand()**3*1.45,rand()*TAU,.1+rand()*.26]);
    }
    tick=-1000;
  }
  function animate(ms,still){
    if(ms-tick<100 || (still&&tick>=0))return;
    tick=ms;
    const t=ms/1000;
    c.clearRect(0,0,W,H);
    for(const [x,y,r,k,a,s] of sparkles) twinkle(c,x,y,r,k,.57+.39*Math.sin(a+s*t));
    for(const [x,y,r,a,s] of particles){
      const phase=a+t*s;
      const dx=x+Math.cos(phase)*12,dy=y+Math.sin(phase)*18;
      c.globalAlpha=(.49+.43*Math.sin(phase*3))*Math.min(1,Math.abs(x/W-.5)*4);
      c.fillStyle='#ffc267';c.beginPath();c.arc(dx,dy,r,0,TAU);c.fill();
      if(r>1)glow(c,dx,dy,r*5,'#ffa72f90');
    }
    c.globalAlpha=1;
  }
  window.Desert={resize,animate};
})();
