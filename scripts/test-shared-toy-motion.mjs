import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const box = {window: {}, performance: {now: () => 1000}};
for (const file of ['cat-prop-motion', 'cat-prop-world', 'cat-household', 'cat-pop', 'cat-yarn-tail', 'cat-toy-wear']) {
  vm.runInNewContext(fs.readFileSync('prototype/' + file + '.js', 'utf8'), box);
}
const {pixelCatPropMotionV1: motion, pixelCatPropWorldV1: world} = box.window;
const scale = 2;
const toy = id => ({id, scale, asset: {width: 8, height: 4, id: 'toy_mouse'}, node: {dataset: {}}, u: .5});
const owner = {scale, config: {}, worldScale: scale};
const floor = {id: 'home-toys:one', left: 0, right: 250, top: 250, el: {}, toyHomeOwner: owner};
const middle = {id: 'home:test-tree:lower', left: 70, right: 210, top: 175, tree: 1, treeOwner: owner, el: {}};
const top = {id: 'home:test-tree:upper', left: 40, right: 150, top: 110, tree: 2, treeOwner: owner, el: middle.el};
owner.home = {left: 0, top: floor.top};
owner.surfaces = [floor, middle, top];

const drops = [];
box.window.pixelCatEffectsV1 = {recipes: {}, reduced: () => false, emit: (...args) => drops.push(args)};
const ball = toy('new'), resting = toy('old');
world.entry(owner, ball, floor, {x: 125, y: floor.top});
assert.equal(ball.flight.y, floor.top - 8 * scale);
assert.equal(drops[0][1], 'pop');
assert.ok(drops[0][6].colours.length > 1);
for (let t = 0; t < 50 && ball.flight; t++) {
  motion.step(ball, floor, 16, [floor], [{prop: resting, x: 125, half: 8}]);
}
assert.equal(ball.node.dataset.pileContact, resting.id);
assert.equal(ball.flight, null);
assert.ok(Math.abs(ball.u - .5) > .05, 'A pile contact slides away from its centre');
assert.equal(resting.u, .5, 'One temporary contact leaves the supporting toy in place');

const mouse = toy('mouse');
Object.assign(mouse, {moving: true, direction: 1, u: 1, mouseSeed: 0, mouseMotion: {phase: 'pause', turn: true}});
let surface = world.step(owner, mouse, top, 16, {x: 142, y: top.top}, []);
assert.equal(mouse.node.dataset.launch, 'walk-off');
for (let t = 0; t < 100 && mouse.flight; t++) surface = world.step(owner, mouse, surface, 16, {}, []);
assert.equal(surface, middle, 'Use the first physical lower support, including another level of the same tree');
assert.equal(mouse.mouseMotion.phase, 'pause');

const thrown = toy('throw');
thrown.spawnAnchor = {el: floor.el, level: motion.key(floor), fraction: .45};
thrown.householdUntil = 124000;
motion.launch(thrown, floor, {x: 170, y: floor.top - 35}, 380, -90, 'throw');
let anchor = floor;
for (let t = 0; t < 200 && thrown.node.dataset.launch !== 'return'; t++) {
  anchor = world.step(owner, thrown, anchor, 16, {}, []);
}
assert.equal(thrown.node.dataset.launch, 'return');
assert.equal(thrown.id, 'throw');
assert.equal(thrown.householdUntil, 124000);
assert.equal(anchor, floor);

const alternate = {id:'landing:nearby',left:275,right:480,top:floor.top,el:{}};
const homeOnly = {...owner,x:110,home:{...owner.home,left:0,right:250},support:floor,reachable:()=>true};
homeOnly.surfaces = [{...floor,toyHomeOwner:homeOnly}, alternate];
const ownFloor = homeOnly.surfaces[0];
assert.equal(world.spawnPlacement(homeOnly, ball.asset, []).surface, ownFloor);
const busy = Array.from({length:2},()=>({householdUntil:1000,surfaceEl:ownFloor.el,surfaceSuffix:':one'}));
assert.equal(world.spawnPlacement(homeOnly, ball.asset, busy).surface, alternate);
homeOnly.surfaces = [ownFloor];
assert.equal(world.spawnPlacement(homeOnly, ball.asset, busy).surface, ownFloor,'Single-home bursts can still share one floor');
const interrupted = toy('interrupted');
interrupted.spawnAnchor = {el:floor.el,level:motion.key(floor),fraction:.5};
world.entry(owner,interrupted,floor,{x:130,y:floor.top});
const recordedPops=drops.length;
assert.equal(world.recover(homeOnly,interrupted),ownFloor);
assert.equal(interrupted.flight,null,'A broken spawn lands without another drop');
assert.equal(world.recover(homeOnly,interrupted),undefined);
assert.equal(drops.length,recordedPops);
assert.equal(world.recover(owner,thrown),floor,'A broken return also lands directly');
assert.equal(thrown.flight,null);
assert.equal(drops.length,recordedPops);
motion.launch(thrown, floor, {x:110,y:195}, 0, 0, 'return');

const overlapping = {...floor,id:'card:overlap',el:{},top:floor.top-4*scale};
const aimed = toy('aimed');
world.entry(owner,aimed,floor,{x:130,y:floor.top});
let landed = floor;
for (let i=0;i<100&&aimed.flight;i++) landed=motion.step(aimed,landed,16,[overlapping,floor]);
assert.equal(landed,floor,'A checked placement stays on its intended floor when another card intersects the drop');

const cues=[];
const root={};
const receiver={
  active:true,root,support:floor,scale,x:90-12*scale,config:{prop_reactions:true},
  ensureMood:()=>({random:()=>0}),receiveDisturbance(cue){cues.push(cue);},
};
const rejected=()=>assert.fail('Ineligible or distant cats cannot receive a toy cue');
const bystander={...receiver,x:800,receiveDisturbance:rejected};
const distantLevel={...receiver,support:top,receiveDisturbance:rejected};
const optedOut={...receiver,config:{prop_reactions:false},receiveDisturbance:rejected};
const coolingDown={...receiver,nextLandingReactionAt:3000,receiveDisturbance:rejected};
const otherView={...receiver,root:{},receiveDisturbance:rejected};
const catWorld={...owner,root,propScene:{members:new Set([receiver,bystander,distantLevel,optedOut,coolingDown,otherView])}};
const cueBall=toy('nearby-ball');
cueBall.asset.id='ball';
world.entry(catWorld,cueBall,floor,{x:90,y:floor.top});
for(let frame=0;cueBall.flight&&frame<100;frame++)world.step(catWorld,cueBall,floor,16,{},[],1000+16*frame);
assert.deepEqual(cues.map(c=>c.kind),['Nearby toy pop','Nearby toy landing']);
assert.notEqual(cues[0].id,cues[1].id);
assert.equal(cueBall.node.dataset.bounces,'1','Bouncing does not emit an extra landing cue');
const softly=toy('soft');
softly.asset.flutter=true;
motion.launch(softly,floor,{x:90,y:floor.top-12},0,0,'drop');
for(let frame=0;softly.flight&&frame<120;frame++)world.step(catWorld,softly,floor,16,{},[],1000+16*frame);
assert.equal(cues.at(-1).kind,'Nearby toy landing');
assert.ok(cues.at(-1).intensity<cues[1].intensity,'The feather’s contact is milder than a ball’s');

const exposure = {...floor, left: 23, right: 273, top: floor.top - 90};
const before = {...thrown.flight};
world.step(owner, thrown, exposure, 0, {}, []);
assert.equal(thrown.flight.age, before.age);
assert.equal(thrown.flight.x, before.x + 23);
assert.equal(thrown.flight.y, before.y - 90);

const seen = {id: thrown.id, throwId: thrown.throwId, x: 161, y: 200, vx: 120, vy: -28, throwing: true, observedAt: 100};
owner.propScene = {props: [thrown]};
motion.launch(thrown, floor, seen, seen.vx, seen.vy, 'throw');
const observer = {
  ...owner, x: 90, y: 250, idle: {pose: 'sit'}, social: {clock: 150, propMemory: new Map([[seen.id, {...seen, throwId: thrown.throwId}]])},
  ensureMood: () => ({random: () => .6}), setAttribute(key, value) {this[key] = value;},
};
world.notice(observer, 1000);
assert.equal(observer['data-air-toy'], 'watch');
assert.equal(observer.previewPose, 'look');
assert.equal(observer.facing, 1);
const clearTop = {...floor, id:'open:top', toyHomeOwner:undefined, min:0, max:202};
const pursuer = {
  ...observer, surfaces:[clearTop], support:clearTop, idle: {pose: 'sit'}, previewPose: null, lastAirToy: null, airToyCheckAt: 0,
  ensureMood: () => ({random: () => .1}), pathTo: () => [],
};
world.notice(pursuer, 1200);
assert.equal(pursuer['data-air-toy'], 'follow');
assert.equal(pursuer.route.at(-1).surface, clearTop, 'A cat can start a checked pursuit while the toy is still airborne');
const homeSupport = {...clearTop,id:'home',home:true};
Object.assign(pursuer, {home:homeSupport, support:homeSupport, route:[], lastAirToy:null, airToyCheckAt:0});
pursuer.surfaces = [{...floor,toyHomeOwner:pursuer}];
world.notice(pursuer, 1400);
assert.equal(pursuer.route.at(-1).surface, homeSupport, 'A home-floor prop landing maps back to the cat’s real support');

const rubber = toy('rubber'), feather = toy('feather');
rubber.asset.id = 'ball';
feather.asset.flutter = true;
world.entry(owner,rubber,floor,{x:90,y:floor.top});
world.entry(owner,feather,floor,{x:90,y:floor.top});
let sway = 0;
const sweep = [];
for(let frame=0;frame<28;frame++){
  if(rubber.flight)motion.step(rubber,floor,16,[floor]);
  if(feather.flight)motion.step(feather,floor,16,[floor]);
  if(feather.flight)sweep.push({...feather.flight});
  sway=Math.max(sway,Math.abs((feather.flight?.x??90)-90));
}
assert.equal(rubber.node.dataset.bounces,'1','An ordinary spawn drop gets one physical rebound');
assert.equal(rubber.flight,null);
assert.ok(feather.flight && sway>2,'A feather is still airborne after the ball settles and has visible side-to-side travel');
for(let frame=0;frame<130&&feather.flight;frame++){
  motion.step(feather,floor,16,[floor]);
  if(feather.flight)sweep.push({...feather.flight});
}
assert.equal(feather.flight,null);
assert.ok(sweep.filter(({vx},i)=>i&&Math.sign(vx)!==Math.sign(sweep[i-1].vx)).length>=3,
  'The feather changes lateral direction repeatedly before landing');
const xs=sweep.map(({x})=>x);
assert.ok(Math.max(...xs)-Math.min(...xs)>=5*scale,'The sweep spans at least five native pixels');
motion.launch(rubber,floor,{x:90,y:floor.top-26*scale},0,-24*scale,'throw');
for(let frame=0;frame<100&&rubber.flight;frame++)motion.step(rubber,floor,16,[floor]);
assert.ok(Number(rubber.node.dataset.bounces)>=1 && Number(rubber.node.dataset.bounces)<=2);
assert.equal(rubber.flight,null);

// Use the world tick so this catches both the integrator and recovery limits.
const tallLedge = {...floor,id:'tall:ledge',el:{},left:160,top:120};
const deepLanding = {...floor,id:'deep:landing',el:{},top:tallLedge.top + 205 * scale};
const tallWorld = {...owner,surfaces:[tallLedge,deepLanding]};
feather.spawnAnchor = {el:tallLedge.el,level:motion.key(tallLedge),fraction:.5};
motion.launch(feather,tallLedge,{x:125,y:tallLedge.top-16*scale},15*scale,-60*scale,'throw');
let featherSupport=tallLedge, pastOldLimit=false;
for(let frame=0;frame<1800&&feather.flight;frame++){
  featherSupport=world.step(tallWorld,feather,featherSupport,16);
  pastOldLimit ||= feather.flight?.y>tallLedge.top+160*scale;
}
assert.ok(pastOldLimit,'The feather can descend below the old height cutoff');
assert.equal(featherSupport,deepLanding,'A slow throw reaches a lower support');
assert.equal(feather.node.dataset.launch,'throw','The same throw reaches the floor without popping back');
assert.equal(feather.flight,null);
// Exercise both the former distance cutoff and the former short timeout.
const longLanding = {...deepLanding, top:tallLedge.top + 1450 * scale};
const longWorld = {...owner, surfaces:[tallLedge,longLanding]};
const longDrop = toy('long-drop');
longDrop.spawnAnchor = {el:tallLedge.el,level:motion.key(tallLedge),fraction:.5};
motion.launch(longDrop,tallLedge,{x:125,y:tallLedge.top-16*scale},0,0,'throw');
let longSupport=tallLedge, pastShortTimeout=false;
for(let frame=0;frame<300&&longDrop.flight;frame++){
  longSupport=world.step(longWorld,longDrop,longSupport,16);
  pastShortTimeout ||= longDrop.flight?.age > 2.4;
}
assert.ok(pastShortTimeout,'A regular toy can stay airborne past the old timeout');
assert.equal(longSupport,longLanding);
assert.equal(longDrop.node.dataset.launch,'throw','A long fall lands without a return pop');
assert.equal(longDrop.flight,null);
assert.equal(motion.flightLimit,60);

const tail={x:0,y:1}, yarn=box.window.pixelCatYarnTailV1;
assert.ok(Math.cos(yarn.direction(tail,40,0,80,scale))<-.7,'String trails behind rightward travel');
assert.ok(Math.cos(yarn.direction(tail,-40,0,80,scale))>.7,'String responds immediately to reversing direction');
assert.ok(Math.sin(yarn.direction(tail,0,50,80,scale))<-.7,'String trails upward in a downward fall');
assert.ok(Math.sin(yarn.direction(tail,0,0,300,scale))>.9,'String relaxes after the toy settles');

const strandPixels = [];
const strandNode = {style:{},dataset:{}};
const strandContext = {
  clearRect(){strandPixels.length=0;},
  fillRect(x,y){
    assert.ok(x>=0&&y>=0&&x<40&&y<40,'The long strand stays inside its canvas');
    strandPixels.push([x-20,y-20]);
  },
};
const yarnBall = {...toy('yarn'),asset:{width:11,height:6,tailInk:'#e4b65d',stateKey:'unwound'},
  visual:{},yarnTail:{node:strandNode,context:strandContext,x:0,y:1}};
const yarnPlacement = {surface:{left:0,right:100,top:50},left:0,top:38};
yarn.paint(yarnBall,16,{velocity:{vx:60},placement:yarnPlacement});
assert.equal(yarnBall.node.dataset.tailSupport,'surface');
assert.ok(strandPixels.every(([x,y])=>x>=0&&y<=2),'The strand turns inward and stays above the upper face at an edge');
assert.equal(Math.max(...strandPixels.map(([x])=>x)),18,'The full unraveled strand fits inward from the edge');
assert.ok(strandPixels.filter(([,y])=>y===2).length>=16,'The longer strand lies along the surface');
yarnBall.asset.stateKey='wound';
yarn.paint(yarnBall,16,{placement:yarnPlacement});
assert.equal(Math.max(...strandPixels.map(([x])=>x)),13,'The wound strand is longer too');
assert.deepEqual(strandPixels[0],[0,0],'The long strand stays connected at its root');
yarnBall.asset.stateKey='unwound';
yarnPlacement.left=30;
yarnBall.ballMotion={vx:-60};
yarn.paint(yarnBall,16,{placement:yarnPlacement});
assert.ok(strandPixels.every(([x,y])=>x>=0&&y<=2),'The strand trails a rolling yarn ball along the surface');
yarnBall.ballMotion=null;
yarnBall.flight={vx:0,vy:-45};
yarn.paint(yarnBall,300,{placement:yarnPlacement});
assert.equal(yarnBall.node.dataset.tailSupport,'free');
assert.ok(strandPixels.some(([,y])=>y>2),'A prop travelling up can trail down freely despite retaining a surface ID');


const wear=box.window.pixelCatToyWearV1, fish=toy('fish');
const pristine = {id:'toy_fish',biteColour:'#778855',worn:{stateKey:'torn',origin:'ai',galleryId:'fish-torn'}};
fish.asset = pristine;
fish.claimedBy = 'tester';
const biter={...owner,ownerKey:'tester',mouthPoint:{x:20,y:floor.top},idle:{pose:'eat'},propScene:{time:100}};
box.window.pixelCatMouthV1={toyContact:()=>false};
assert.equal(wear.bite(biter,fish,floor,100),false);
assert.equal(fish.asset,pristine,'A missed contact preserves the pristine toy');
box.window.pixelCatMouthV1.toyContact=()=>true;
assert.equal(wear.bite(biter,fish,floor,100),true);
assert.equal(fish.asset.id,'toy_fish');
assert.equal(fish.asset.galleryId,'fish-torn');
assert.equal(fish.node.dataset.toyCondition,'damaged');
assert.equal(drops.at(-1)[1],'toyFibres');
assert.equal(wear.bite(biter,fish,floor,200),false,'A single condition transition emits at most one burst');
console.log('PASS: spawn pop, a one-level pile contact, tree walk-off, shared throw return, scroll alignment, and observed airborne attention.');
