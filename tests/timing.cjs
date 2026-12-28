'use strict';
const assert=require('node:assert/strict');
const {Hour,HOUR,down,relative}=require('../dist/physics.js').SandPhysics;
const min=60000;
assert.equal(HOUR,60*min);
let t=new Hour(0);
assert.equal(t.remaining,HOUR);
for(let now=0;now<HOUR;now+=137) {
  t.advance(now);assert.equal(t.remaining,HOUR-now);
}
t.advance(HOUR);
assert.equal(t.remaining,0);assert(!t.running);
t.advance(2*HOUR);assert.equal(t.remaining,0);
t.orient(0,-1);assert.equal(t.remaining,HOUR);assert(t.running);
t.advance(3*HOUR);assert.equal(t.a,HOUR);assert.equal(t.remaining,0);
t.orient(0,1);t.reset(0);
t.advance(15*min);assert.equal(t.remaining,45*min);
t.orient(1,0);assert(t.hold);
t.advance(20*min);assert.equal(t.remaining,45*min);
t.orient(0,-1);assert.equal(t.remaining,15*min);
t.advance(25*min);assert.equal(t.remaining,10*min);
t.paused=true;t.advance(30*min);assert.equal(t.remaining,10*min);
t.paused=false;t.advance(40*min);assert.equal(t.remaining,0);
t.orient(0,0);assert(t.hold);
t.orient(0,1);t.reset(0);
assert.equal(new Hour(HOUR/2,t).a,HOUR/2);
t.advance(30*min);t.orient(0,-1);assert.equal(t.remaining,HOUR/2);
t.reset(50*min);assert.equal(t.remaining,HOUR);
const check=(b,g,held,dir)=>{
  let {x,y}=down(b,g);
  t.orient(x,y);assert.equal(t.hold,held);
  if(!held)assert.equal(t.dir,dir);
};
check(90,0,false,1);check(50,-90,false,1);check(0,90,true);check(0,-90,true);
check(-90,0,false,-1);check(0,0,true);check(180,0,true);check(40,0,false,1);
for(const [b,g,angle] of [[90,0,0],[-90,0,180],[0,-90,90],[0,90,270]]) {
  const {x,y}=down(b,g),screen=relative(x,y,angle*Math.PI/180);
  assert(Math.abs(screen.y-1)<1e-6&&Math.abs(screen.x)<1e-6);
}
console.log('Passed two full 3600-second transfers, irregular frames, 15- and 30-minute flips, reset, pause, suspension, flat, portrait, inverted and landscape gravity.');
