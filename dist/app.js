(function(){
  'use strict';
  const {Hour,HOUR,down,relative,clamp,RAD}=SandPhysics;
  const $=id=>document.getElementById(id);
  const world=$('world'),button=$('sensor'),stage=$('stage'),glass=$('glass');
  const panel=$('clock'),pause=$('pause'),note=$('notice');
  const pi=Math.PI,tau=2*pi;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const key='starlit-hour-v1';
  let saved;
  try{saved=JSON.parse(sessionStorage.getItem(key))}catch(_){}
  const clock=new Hour(Date.now(),saved);
  let manual=clock.dir===1?0:pi,tilt=manual,goal=tilt,view=0,inverted=false;
  let raw={x:0,y:1},active=false,pending=false,timeout=0,hasOrientation=false;
  let grab=null,turn=null,animTime=0,lastFrame=0,lastDraw=-200,changed=true;
  let w=0,h=0,lw=0,lh=0,shown=-1,lastMode='',lastValue=-1,lastState='',notificationTimer;
  clock.orient(0,clock.dir);
  function message(text,duration=3300){
    clearTimeout(notificationTimer);note.textContent=text;note.hidden=!text;
    if(text)notificationTimer=setTimeout(()=>{note.hidden=true},duration);
  }
  function resize(){
    const width=stage.clientWidth,height=stage.clientHeight;
    if(!width||!height)return;
    w=Math.min(width,Math.max(height*1.2,720));h=height;
    if(lw!==w||lh!==h){
      Instrument.resize(w,h);lw=w;lh=h;changed=true;
    }
    Desert.resize();
  }
  function screenAngle(){
    if(!active)return 0;
    const deg=window.screen.orientation?.angle??window.orientation??0;
    return Number(deg)*RAD;
  }
  function measure(){
    const g=relative(raw.x,raw.y,manual);
    clock.orient(g.x,g.y);
    if(Math.hypot(g.x,g.y)>.13)goal=Math.atan2(g.x,g.y);
    const orientation=screenAngle();
    const gravY=relative(raw.x,raw.y,orientation).y;
    if(!active||gravY>.1)inverted=false;
    else if(gravY<-.55)inverted=true;
    world.classList.toggle('inverted',inverted);
    view=manual-orientation-(inverted?pi:0);
  }
  function refresh(){
    const secs=Math.ceil(clock.remaining/1000);
    if(secs!==shown){
      const a=[Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(x=>String(x).padStart(2,'0'));
      ['hh','mm','ss'].forEach((id,i)=>{
        const el=$(id);
        if(el.dataset.value!==a[i]){
          el.dataset.value=a[i];
          el.replaceChildren(...Array.from(a[i],s=>{const b=document.createElement('b');b.textContent=s;return b}));
        }
      });
      panel.dateTime='PT'+secs+'S';panel.setAttribute('aria-label','ကျန်ချိန် '+a.join(':'));shown=secs;
    }
    const mode=clock.remaining===0?'empty':clock.paused?'paused':clock.hold?'held':'run';
    if(mode!==lastMode){
      const label=mode==='empty'?'စတင်':mode==='paused'?'ဆက်သွား':'ခဏရပ်';
      pause.classList.toggle('ready',mode==='empty'||mode==='paused');
      pause.querySelector('.label').textContent=label;
      pause.title=label+'ရန် (Space)';pause.setAttribute('aria-label',label+'ရန်');
      if(mode==='empty')message('အချိန်ပြည့်ပါပြီ။ သဲနာရီကို ပြန်လှန်နိုင်ပါပြီ။',4600);
      else if(mode==='held'&&active&&!grab&&!turn)message('သဲပြန်ကျဖို့ ဖုန်းကို မတ်မတ်ထားပါ။',2500);
      else if(lastMode==='empty'||lastMode==='held')message('');
      lastMode=mode;changed=true;
    }
    let value=Math.round((manual/RAD%360+360)%360);
    if(value!==lastValue){
      glass.setAttribute('aria-valuenow',value);glass.setAttribute('aria-valuetext',value+'°');lastValue=value;
    }
  }
  function render(t){
    const ca=Math.abs(Math.cos(view)),sa=Math.abs(Math.sin(view));
    const zoom=Math.min(w/(302*ca+510*sa),h/(510*ca+302*sa),1.56);
    Instrument.draw({a:clock.a/HOUR,angle:view,gravity:tilt,running:clock.running&&!turn&&!grab,time:animTime,zoom});
    lastDraw=t;changed=false;
  }
  function tick(t){
    const dt=Math.max(0,t-lastFrame);lastFrame=t;
    if(turn){
      const q=clamp((t-turn.start)/turn.duration,0,1);
      manual=turn.from+(turn.to-turn.from)*q*q*(3-2*q);
      changed=true;
      if(q>=1){manual=wrap(turn.to);turn=null;clock.last=Date.now()}
    }
    if(!grab&&!turn)clock.advance(Date.now());
    else clock.last=Date.now();
    measure();
    const delta=wrap(goal-tilt);
    if(Math.abs(delta)>.00005){
      tilt+=delta*(1-Math.exp(-Math.min(dt,90)/(turn?41:75)));changed=true;
    }else if(tilt!==goal){tilt=goal;changed=true}
    if(clock.running)animTime+=Math.min(70,dt);
    refresh();
    if(changed||clock.running&&t-lastDraw>=1000/36)render(t);
    Desert.animate(t,reduce.matches||clock.paused);
    requestAnimationFrame(tick);
  }
  function spin(amount){
    if(grab||turn)return;
    clock.advance(Date.now());
    turn={from:manual,to:manual+amount,start:performance.now(),duration:reduce.matches?1:740};
    message('');changed=true;
  }
  function flip(){
    if(grab||turn)return;
    const nearest=Math.round(manual/pi)*pi;
    spin(Math.abs(Math.cos(manual))<.15 ? pi/2 : nearest-manual+pi);
  }
  function restart(){
    turn=null;grab=null;manual=0;measure();
    if(clock.hold)clock.dir=raw.y<-.01?-1:1;
    clock.reset(Date.now());tilt=goal;changed=true;message('');
    if(clock.hold)message('သဲစီးဖို့ ဖုန်းကို မတ်မတ်ထားပါ။');
    else message('တစ်နာရီ ပြန်စပါပြီ။',1400);
    refresh();
  }
  function toggle(){
    if(grab||turn)return;
    clock.advance(Date.now());
    if(!clock.remaining){clock.paused=false;flip();return}
    clock.paused=!clock.paused;changed=true;
    if(!clock.paused&&clock.hold){
      if(active) message('သဲပြန်ကျဖို့ ဖုန်းကို မတ်မတ်ထားပါ။');
      else spin(pi/2);
    }
    refresh();
  }
  $('flip').addEventListener('click',flip);
  $('reset').addEventListener('click',restart);
  pause.addEventListener('click',toggle);
  function manualPoint(e){
    const rect=glass.getBoundingClientRect(),f=inverted?-1:1;
    return {x:(e.clientX-rect.left-rect.width/2)*f,y:(e.clientY-rect.top-rect.height/2)*f};
  }
  glass.addEventListener('pointerdown',e=>{
    if(turn||grab||e.button!==0)return;
    const p=manualPoint(e);
    clock.advance(Date.now());grab={id:e.pointerId,p,theta:manual,moved:false};
    glass.setPointerCapture(e.pointerId);changed=true;
  });
  glass.addEventListener('pointermove',e=>{
    if(grab?.id!==e.pointerId)return;
    const p=manualPoint(e),old=grab.p;
    if(!grab.moved&&Math.hypot(p.x-old.x,p.y-old.y)<4)return;
    grab.moved=true;
    if(Math.hypot(old.x,old.y)<22||Math.hypot(p.x,p.y)<20)manual+=pi*(p.x-old.x)/w;
    else manual+=wrap(Math.atan2(p.y,p.x)-Math.atan2(old.y,old.x));
    grab.p=p;changed=true;
  });
  function release(e){
    if(!grab||grab.id!==e.pointerId)return;
    const moved=grab.moved;grab=null;clock.last=Date.now();
    if(!moved&&e.type==='pointerup')flip();
    else{
      const snap=Math.round(manual/(pi*.5))*(pi*.5);
      if(Math.abs(manual-snap)>.01){
        turn={from:manual,to:snap,start:performance.now(),duration:reduce.matches?1:260};
      }else manual=wrap(snap);
    }
    changed=true;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])glass.addEventListener(event,release);
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
    if(e.code==='KeyF')flip();
    if(e.code==='KeyR')restart();
    if(e.target===glass){
      if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();spin(pi/2)}
      if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();spin(-pi/2)}
      if(e.key==='Enter')flip();
    }
  });
  // Use the natural device axes, even when the operating system rotates
  // the viewport. No network requests or sensor data storage are needed.
  function syncSwitch(){
    button.setAttribute('aria-checked',String(active));
    button.setAttribute('aria-busy',String(pending));
    button.title=active?'ဖုန်းလှည့်စနစ် ပိတ်ရန်':'ဖုန်းလှည့်စနစ် ဖွင့်ရန်';
  }
  function updateGravity(x,y){
    if(!Number.isFinite(x)||!Number.isFinite(y)||!active&&!pending)return;
    if(pending){
      clearTimeout(timeout);pending=false;active=true;manual=0;turn=null;grab=null;syncSwitch();
      message('ဖုန်းကိုလှည့်ပြီး သဲစီးတဲ့ဘက် ပြောင်းနိုင်ပါပြီ။',2450);
    }
    raw={x,y};
  }
  function oriented(e){
    if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
    hasOrientation=true;
    const g=down(e.beta,e.gamma);updateGravity(g.x,g.y);
  }
  function moved(e){
    if(hasOrientation)return;
    const a=e.accelerationIncludingGravity;
    if(!a||!Number.isFinite(a.x)||!Number.isFinite(a.y))return;
    const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
    const scale=(ios?1:-1)/9.81;
    updateGravity(a.x*scale,-a.y*scale);
  }
  function disable(hint){
    clearTimeout(timeout);window.removeEventListener('deviceorientation',oriented);
    window.removeEventListener('devicemotion',moved);
    if(active)manual=clock.dir===1?0:pi;
    raw={x:0,y:1};hasOrientation=pending=active=false;
    syncSwitch();measure();changed=true;
    if(hint)message(hint,5400);
  }
  async function enable(){
    if(active||pending){disable('ဖုန်းလှည့်စနစ် ပိတ်လိုက်ပါပြီ။');return}
    const O=window.DeviceOrientationEvent,M=window.DeviceMotionEvent;
    const notHere='ဖုန်းအာရုံခံစနစ် မရပါ။ သဲနာရီကို လက်နဲ့ ဖိဆွဲပြီး လှည့်နိုင်ပါတယ်။';
    if(!window.isSecureContext||(!O&&!M)){message(notHere,5400);return}
    pending=true;syncSwitch();
    try{
      const ask=O?.requestPermission?O:M?.requestPermission?M:null;
      if(ask&&await ask.requestPermission()!=='granted')throw new Error('denied');
      if(!pending)return;
      window.addEventListener('deviceorientation',oriented);
      window.addEventListener('devicemotion',moved);
      timeout=setTimeout(()=>{if(pending)disable(notHere)},3200);
    }catch(_){
      disable('လှုပ်ရှားမှုကို ဖတ်ခွင့်မရပါ။ သဲနာရီကို လက်နဲ့ ဖိဆွဲလှည့်နိုင်ပါတယ်။');
    }
  }
  button.addEventListener('click',enable);
  function remember(){
    if(!turn&&!grab)clock.advance(Date.now());
    try{sessionStorage.setItem(key,JSON.stringify(clock))}catch(_){}
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)remember();else {changed=true;resize()}
  });
  window.addEventListener('pagehide',remember);
  window.addEventListener('resize',resize);
  window.addEventListener('orientationchange',()=>{changed=true;resize()});
  if('ResizeObserver'in window)new ResizeObserver(resize).observe(stage);
  resize();measure();refresh();requestAnimationFrame(tick);
})();
