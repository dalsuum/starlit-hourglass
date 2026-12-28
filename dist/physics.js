// x runs right, y down. Chamber A is the negative-y end of the instrument.
// Time is measured in milliseconds of sand, independent of rendering frequency.
(function(scope) {
  "use strict";
  const HOUR=3600000, RAD=Math.PI/180;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  function down(beta,gamma) {
    const b=beta*RAD;
    return {x:Math.sin(gamma*RAD)*Math.cos(b),y:Math.sin(b)};
  }
  function relative(x,y,angle) {
    const c=Math.cos(angle),s=Math.sin(angle);
    return {x:x*c+y*s,y:y*c-x*s};
  }
  class Hour {
    constructor(now,saved){
      this.a=HOUR; this.last=now; this.dir=1; this.hold=false; this.paused=false;
      if(saved && Number.isFinite(saved.a) && saved.a>=0 && saved.a<=HOUR &&
          saved.last<=now && now-saved.last<8*HOUR && Math.abs(saved.dir)===1) {
        this.a=saved.a; this.dir=saved.dir; this.paused=!!saved.paused;
        this.hold=!!saved.hold; this.last=saved.last;
        this.advance(now);
      }
    }
    get remaining(){return this.dir===1?this.a:HOUR-this.a}
    get running(){return !this.hold&&!this.paused&&this.remaining>0}
    advance(now){
      const dt=Math.max(0,now-this.last);
      if(this.running) this.a=clamp(this.a-this.dir*dt,0,HOUR);
      this.last=now;
    }
    orient(x,y){
      const mag=Math.hypot(x,y), axis=mag ? y/mag : 0;
      // Hysteresis prevents chatter near a tabletop or the angle of repose.
      this.hold=mag<(this.hold ? .20 : .14)||Math.abs(axis)<(this.hold ? .68 : .61);
      if(!this.hold) this.dir=axis>0 ? 1 : -1;
    }
    reset(now){
      this.last=now;
      this.a=this.dir===1 ? HOUR : 0;
      this.paused=false;
    }
  }
  scope.SandPhysics={HOUR,RAD,clamp,down,relative,Hour};
})(typeof window!=='undefined'?window:module.exports);
