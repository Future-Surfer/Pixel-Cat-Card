import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
import {testSeed,seededMath} from './testing/random.mjs';
const rootSeed=testSeed();console.log('Interaction replay seed: '+rootSeed);
const box={Math:seededMath(rootSeed),window:{},HTMLElement:class{},customElements:{get:()=>true},performance:{now:()=>time},requestAnimationFrame(){}};
vm.runInNewContext(['pixel-cat-roaming-art.js','pixel-cat-roaming-extras.js','pixel-cat-affordances.js','pixel-cat-behaviours.js','pixel-cat-roaming.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+'\nglobalThis.api={Home:PixelCatHome,Scene:DashboardPropScene,CatMood,owners:CAT_OWNERS,propPosition,art:CAT_ART};',box);
const {Home,CatMood,owners,art}=box.api,Layer=box.window.pixelCatDecisionsV1,hook=box.window.pixelCatInteractionsV1;
let root,surface,time;
function reset(){owners.clear();root={};surface={id:'floor:top',el:{isConnected:true},left:0,right:1200,top:400,min:0,max:1152};time=1000;}
function cat(id,x,pose='sit',scale=2){const rows=art.idleSequences[pose]?.frames[0]||art.sit,attrs={};const a=Object.assign(Object.create(Home.prototype),{ownerKey:id,root,config:{interaction_behaviour:true,social_behaviour:true,mood_behaviour:true,prop_reactions:true,playful_pounces:false,toy_hunting:false,social_sight_cells:240},active:true,scale,size:24*scale,facing:1,x,y:surface.top,support:surface,surfaces:[surface],home:{...surface,el:{},home:true,id:'home'},route:[],deadline:Infinity,walkSteps:0,lastTick:1000,checkAt:Infinity,debugAt:Infinity,debugOrganized:true,needsMeasure:false,layer:{style:{}},svg:{style:{}},shadowRoot:{querySelector:()=>null},worldRect:{top:0},idle:{pose,rows,placement:{x,top:surface.top-24*scale},start:1000,poseUntil:Infinity,support:surface.id,contactX:x+10*scale},setAttribute(k,v){attrs[k]=v;},getAttribute(k){return attrs[k];},removeAttribute(k){delete attrs[k];},status(){},pathTo:()=>[],invalidate(){},draw(rows){let bottom=24;while(bottom>0&&[...rows[bottom-1]].every(v=>v==='.'))bottom--;this.svg.style.transform=`translate(${this.x}px,${this.y-bottom*this.scale}px)`;}});a.mood=new CatMood(id);a.mood.held=true;a.social=new Layer(a,()=>owners,()=>art);a.social.frame={rows,placement:{...a.idle.placement},facing:1,gaze:{x:15,y:9,angle:0,fov:360,canSee:pose!=='sleep'}};owners.set(a,{root});return a;}
function see(a,b){a.social.clock=0;a.social.sense();a.social.clock=300;a.social.sense();assert.ok(a.social.memory.has(b.ownerKey));}
function run(actors,ms){for(let n=0;n<ms;n+=16){time+=16;for(const a of actors)a.tick(time);}}
// Real event onset is independent of claims; spawn, reflow, jitter and short pauses are silent.
reset();let a=cat('watcher',100),b=cat('source',600);const p={id:'ball',asset:{id:'ball',width:4,height:4},scale:2,node:{dataset:{}},ballMotion:null},scene={root,members:new Set([a,b]),time:0};
function prop(x,t){hook.propTick(scene,p,surface,{x:x-1,y:400},{x,y:400},0,t,[a,b]);}
prop(180,1000);prop(180,1250);prop(180,1500);prop(180,1750);prop(180,2000);p.ballMotion={vx:50};hook.propTick(scene,p,surface,{x:180,y:400},{x:185,y:400},100,2100,[a,b]);assert.equal(a.social.world.events.length,1);const event=a.social.world.events[0];
a.social.now=2100;a.social.clock=400;a.social.sense();a.social.clock=600;a.social.sense();assert.ok(a.social.propMemory.has('ball'));assert.ok(a.social.trace.some(e=>e.kind==='noticed prop motion'));const count=a.social.trace.filter(e=>e.kind==='noticed prop motion').length;a.social.sense();assert.equal(a.social.trace.filter(e=>e.kind==='noticed prop motion').length,count);
a.social.frame.gaze.canSee=false;a.social.propMemory.clear();a.social.propAwareness.reset();a.social.clock=800;a.social.sense();a.social.clock=1100;a.social.sense();assert.equal(a.social.propMemory.size,0,'Blindness cannot see motion');assert.equal(b.social.world,a.social.world);assert.notEqual(hook.world({}),a.social.world,'View isolation');
const before=a.social.world.clock;a.social.world.tick(9000);assert.equal(a.social.world.clock,before,'Hidden interval does not age shared events');assert.equal(a.social.world.events[0],event);
// HA custom elements contain circular renderOptions.host references: evidence logs must not serialize them.
reset();a=cat('circular-HA-card',100);const circular={};circular.renderOptions={host:circular};a.mood.random=()=>0;assert.equal(a.receiveDisturbance({id:'ha-circular-cue',kind:'Sudden prop motion',source:'other-cat',x:200,y:400,surface:circular,privateCardState:circular},time,false,'social'),true);const envelope=a.social.world.emit('Circular adapter test',{source:'other',x:200,surface:circular});assert.ok(!('surface' in envelope));const logged=JSON.parse(a.getAttribute('data-last-social-cue'));assert.equal(logged.source,'other-cat');assert.ok(!('surface' in logged));assert.ok(!('privateCardState' in logged));assert.ok(!('surface' in event),'Published motion envelopes carry a scalar surfaceId');
// Stable personality is separate from mood and can be configured without consuming mood RNG.
const traits={...a.social.traits},random=a.mood.randomState;a.mood.values.sleepiness=1;assert.deepEqual({...a.social.traits},traits);assert.equal(a.mood.randomState,random);a.social.dispose();a.social=new Layer(a,()=>owners,()=>art);assert.deepEqual({...a.social.traits},traits);
// Pat proposals use real authored paw contact; physical delivery allows a blind resting recipient.
for(const scale of [1,2,3])for(const side of [-1,1]){
 reset();a=cat('pat-source',side>0?100:100+65*scale,'sit',scale);b=cat('pat-target',side>0?100+65*scale:100,'sit',scale);a.facing=b.facing=side;a.social.frame.facing=b.social.frame.facing=side;see(a,b);const options=a.social.socialOptions('pat');assert.ok(options.length,'An authored pat has a reachable flank at both scales/facings');const o=options[0];assert.ok(a.social.startSocial(o,time));const third=cat('third',1000,'sit',scale);assert.equal(third.social.clear(surface,o.x),false,'Reserved landing is not free for a third cat');owners.delete(third);
 const cues=[];b.receiveDisturbance=(e,t,debug,type)=>{cues.push({e,type});return true;};run([a,b],9500);assert.ok(a.social.trace.some(e=>e.kind==='social pat contact'),'Actual tick reaches authored contact');assert.equal(cues.length,1);assert.equal(cues[0].type,'social');assert.equal(a.social.scene.size,0);assert.equal(a.social.episode,null);assert.ok(!a.social.world.ready(a,b),'Pair cooldown survives completion');
}
// An ambush can fade or launch, and emits only after the committed landing.
for(const random of [0,.99]){reset();a=cat('stalker',100);b=cat('sleeper',340,'sleep');a.mood.random=()=>random;see(a,b);const option=a.social.socialOptions('ambush')[0];assert.ok(option);const cues=[];b.receiveDisturbance=e=>{cues.push(e);return true;};assert.ok(a.social.startSocial(option,time));run([a,b],10000);assert.equal(a.social.episode,null);if(random===0){assert.equal(cues.length,0);assert.ok(a.social.trace.some(e=>e.reason==='interest faded'));}else{assert.ok(a.social.trace.some(e=>e.kind==='ambush pounce'));assert.equal(cues.length,1);assert.equal(cues[0].kind,'Nearby play landing');}}
// Removing a partner / Home interrupts ownership; no unseen partner tracking.
reset();a=cat('interrupt',100);b=cat('partner',340,'sleep');see(a,b);a.social.startSocial(a.social.socialOptions('ambush')[0],time);a.shadowRoot={querySelector:()=>({})};a.requestVisit('home');assert.equal(a.social.scene.size,0);assert.ok(!b.social.episode);
// A kitten uses the normal walk and sleep clips, with independent wake clocks.
for(const [wakes,roll] of [['adult',0],['kitten',0],['kitten',.99]]){
 reset();a=cat('cuddle-kitten',100,'sit',1);b=cat('cuddle-adult',190,'sleep',2);
 a.config.life_stage='kitten';a.mood.random=()=>.99;a.layer.style.zIndex='10';b.layer.style.zIndex='10';see(a,b);
 const options=[];a.social.offerCuddle(options,{sleepiness:.9},()=>0,time);assert.equal(options.length,1);
 assert.ok(a.social.startSocial(options[0],time));assert.ok(!b.social.episode);
 while(a.social.episode?.stage!=='cuddled'&&time<12500)run([a,b],16);
 assert.equal(a.social.episode?.stage,'cuddled',JSON.stringify(a.social.trace.slice(0,4)));assert.equal(a.idle.pose,'sleep');assert.equal(b.idle.pose,'sleep');box.window.pixelCatDepthV1.cat(a,time);assert.ok(Number(a.layer.style.zIndex)>Number(b.layer.style.zIndex));
 const sleeper=wakes==='adult'?a:b,waker=wakes==='adult'?b:a,cues=[];
 sleeper.mood.random=()=>roll;sleeper.receiveDisturbance=e=>cues.push(e);
 waker.idle.poseUntil=time;a.social.advance(time);
 assert.equal(cues.length,roll===0?1:0);box.window.pixelCatDepthV1.cat(a,time);assert.equal(a.layer.style.zIndex,b.layer.style.zIndex);assert.equal(a.social.scene.size,0);
}
reset();a=cat('brave-kitten',100,'sit',1);a.config.life_stage='kitten';b=cat('pounce-sleeper',220,'sleep',2);see(a,b);
a.social.traits.boldness=.3;assert.equal(a.social.socialOptions('ambush').length,0);
a.social.traits.boldness=.8;assert.ok(a.social.socialOptions('ambush').length);
for(const [roll,expected] of [[.79,'hop'],[.8,'ignore']]){
 b.mood.random=()=>roll;assert.equal(b.social.disturbanceChoice({kind:'Pounce beside sleeper'}),expected);
}
// Two watchers compete for one observed prop. Flight destination is fixed, not homing.
reset();a=cat('gaze-gated-hunter',100);const mouse={id:'observed-mouse',asset:{id:'toy_mouse',width:8,height:3},scale:2,u:.9,surfaceEl:surface.el,surfaceSuffix:':top',cooldownUntil:0,claimedBy:null,direction:1,moving:true,mouseMotion:{phase:'pause'}},mouseScene={enabled:true,time:0,props:[mouse],release(owner){if(mouse.claimedBy===owner)mouse.claimedBy=null;}};a.propScene=mouseScene;a.social.clock=300;assert.equal(a.beginToyHunt(time),false,'A legacy hunt cannot start from hidden registry geometry in the new mode');a.social.propMemory.set(mouse.id,{id:mouse.id,x:200,y:400,width:16,height:6,surface:surface.el,observedAt:300,moving:false,direction:-1});assert.ok(a.beginToyHunt(time));assert.ok(a.route.at(-1).x<400,'Approach uses the observation rather than the unseen current position');assert.equal(a.social.toyOpening(mouse,100,200,2,true),false,'Opening direction uses observed facing');assert.equal(a.social.toyOpening({...mouse,moving:false},100,200,2,true),true,'A stationary toy has no facing requirement');a.social.frame.gaze.canSee=false;assert.ok(Number.isNaN(a.toyLanding(mouse.id,1)),'A blind frame cannot refresh the target');a.toyHunt.forced=true;assert.ok(Number.isFinite(a.toyLanding(mouse.id,1)),'Explicit forced debug hunt remains available');a.cancelPlay(time);
reset();a=cat('interceptor',100);b=cat('other-watcher',400);const toy={id:'moving-ball',asset:{id:'ball'},scale:2,claimedBy:null,cooldownUntil:0},impulses=[],props={enabled:true,time:2000,props:[toy],strikeBall(...args){impulses.push(args);return false;},release(){}};a.propScene=b.propScene=props;const observed={id:toy.id,kind:'ball',x:175,y:400,top:400,surface:surface.el,observedAt:300,moving:true,vx:20};a.social.propMemory.set(toy.id,observed);a.social.clock=300;let options=a.social.propOptions();assert.ok(options.length);assert.ok(a.social.startProp(options[0],time));assert.equal(toy.claimedBy,a.ownerKey);b.social.clock=300;b.social.propMemory.set(toy.id,observed);assert.equal(b.social.propOptions().length,0);a.social.clock=500;a.social.advance(time);assert.equal(a.motion.kind,'jump');const committed=a.motion.x;a.social.propMemory.get(toy.id).x=900;a.social.advance(time+20);assert.equal(a.motion.x,committed,'No airborne retarget');a.x=a.motion.x;a.motion=null;a.social.advance(time+1000);assert.equal(impulses.length,1);assert.equal(toy.claimedBy,null);assert.ok(a.social.trace.some(e=>e.kind==='prop intercept miss'));
// Chase ending choice is independent and bounded: disengage, catch, one reversal.
// An approached recipient keeps its own activity clock and can leave before contact.
reset();a=cat('polite',100);b=cat('independent',300,'sleep');see(a,b);const deadline=b.deadline;assert.ok(a.social.startSocial(a.social.socialOptions('ambush')[0],time));assert.ok(!b.social.episode);assert.equal(b.deadline,deadline);b.command='home';a.social.advance(time+16);assert.equal(a.social.scene.size,0);assert.ok(!a.social.episode);
// Removal and view changes release the original reservation registry, not a new view's map.
reset();a=cat('old-view',100);b=cat('departing',300,'sleep');see(a,b);a.social.startSocial(a.social.socialOptions('ambush')[0],time);const registry=a.social.scene;owners.set(b,{root:{}});b.root={};a.social.advance(time+16);assert.equal(registry.size,0);
// Handoff cannot occur during an authored stroke; after settle it preserves grooming.
reset();a=cat('batter',100);b=cat('watcher',400);const hand={id:'handoff',surfaceEl:surface.el,surfaceSuffix:':top',asset:{id:'ball',width:4,height:4},scale:2,claimedBy:a.ownerKey,node:{dataset:{}},ballMotion:{vx:50}},handScene={root,members:new Set([a,b]),time:1000,enabled:true,props:[hand],release(){}};a.propScene=handScene;a.play={toyId:hand.id,stage:'bat'};a.toyHunt={id:hand.id,started:time,stage:'play',completed:true};const point={x:200,y:400};hook.propTick(handScene,hand,surface,point,point,0,1000,[a,b]);assert.equal(hand.claimedBy,a.ownerKey);a.play.stage='groom';hook.propTick(handScene,hand,surface,point,point,0,1016,[a,b]);assert.equal(hand.claimedBy,null);assert.equal(a.play.released,true);hand.claimedBy=b.ownerKey;a.updateToyHunt(1050);assert.equal(a.play.stage,'groom','The first cat is not interrupted by a lawful handoff');assert.equal(hand.claimedBy,b.ownerKey);
// Actual existing ball contact check decides hit/miss at landing, never the plan alone.
for(const scale of [1,2,3])for(const direction of [-1,1]){reset();a=cat('landing',100,'sit',scale);a.facing=direction;const paw=a.x+(a.toyPaw(direction)+.5)*scale,toy={id:'actual-ball',asset:{id:'ball',width:4,height:4},scale,u:(paw-2*scale)/(surface.right-surface.left-4*scale),surfaceEl:surface.el,surfaceSuffix:':top',claimedBy:a.ownerKey,ballMotion:{vx:5},node:{dataset:{}}},scene={props:[toy],members:new Set([a])};const contact={x:paw,y:surface.top-.5*scale};assert.equal(box.api.Scene.prototype.strikeBall.call(scene,toy.id,a.ownerKey,{...contact,x:paw+10*scale},direction,.5),false);assert.equal(box.api.Scene.prototype.strikeBall.call(scene,toy.id,a.ownerKey,contact,direction,.5),false,'Ordinary bats retain their rolling guard');assert.equal(box.api.Scene.prototype.strikeBall.call(scene,toy.id,a.ownerKey,contact,direction,.5,true),true);assert.equal(Math.sign(toy.ballMotion.vx),direction);}
// Traits change probabilities without eliminating calm responses or modifying artwork.
function hops(boldness){let n=0;reset();for(let i=0;i<1000;i++){owners.clear();const actor=cat('temperament-'+i,100);actor.social.traits.boldness=boldness;if(actor.social.disturbanceChoice({kind:'Nearby play landing',intensity:.8})==='hop')n++;}return n;}assert.ok(hops(0)>hops(1)+40);
hook.clearProps(root);assert.equal(hook.world(root).props.size,0);
// Ordinary exploration boundaries get probabilistic rear-ambush opportunities, without forcing outcomes.
let naturalStarts=0,naturalContinues=0,naturalPounces=0,naturalPats=0;for(let seed=0;seed<80;seed++){
 reset();a=cat('natural-'+seed,100);b=cat('resting-'+seed,340,'sleep');a.mood.held=true;a.mood.values={playfulness:.8,sleepiness:.1,alertness:.3};see(a,b);a.route=[{surface,x:900}];const route=a.route;a.social.encounter(time);
 if(a.social.episode){naturalStarts++;assert.equal(a.route.length,0);const original=a.social.episode;run([a,b],20000);assert.ok(a.social.episode!==original,'Autonomous encounter must end within its bound');naturalPounces+=a.social.trace.some(e=>e.kind==='ambush pounce');naturalPats+=a.social.trace.some(e=>e.kind==='social pat contact');}else{naturalContinues++;assert.equal(a.route,route);}
}
assert.ok(naturalStarts>10&&naturalContinues>10,'Natural encounter sampling must retain both stalking and ordinary exploration');assert.ok(naturalPounces>0&&naturalPats>0,'Ordinary sampling must reach actual pounces and physical pats');console.log(JSON.stringify({naturalStarts,naturalContinues,naturalPounces,naturalPats,trials:80}));
for(const patch of [{command:'home'},{goal:'home'},{paused:true},{motion:{kind:'walk'}},{previewPose:'sit'}]){reset();a=cat('guarded',100);b=cat('sleeping',340,'sleep');see(a,b);Object.assign(a,patch);const route=a.route=[{surface,x:900}];a.social.encounter(time);assert.equal(a.route,route);assert.ok(a.social.episode==null);}
reset();a=cat('blind',100);b=cat('unseen',340,'sleep');a.social.frame.gaze.canSee=false;a.social.clock=300;a.social.sense();a.social.encounter(time);assert.equal(a.social.encounterStats.opportunities,0,'No registry-only ambush through blindness');
// Passing acknowledgement is a separate light response; it cannot stop the other cat.
reset();a=cat('passing-observer',100);b=cat('passing-walker',160);see(a,b);a.mood.random=()=>.99;b.motion={kind:'walk'};a.social.encounter(time);assert.ok(a.social.trace.some(e=>e.kind==='passing acknowledgement'));assert.equal(b.motion.kind,'walk');assert.ok(b.social.episode==null);
// A walking cat can pause at the next planted cell without a position snap or changing a command.
reset();a=cat('walking-observer',100);b=cat('resting-ahead',240,'sleep');see(a,b);a.mood.random=()=>0;a.moveTo(400,400,0,'walk',surface,time);const motion=a.motion,first=motion.cumulativeMs[0];a.social.encounter(time);assert.equal(a.motion,motion);assert.equal(motion.cells,1);assert.equal(motion.x,motion.fromX+motion.direction*a.scale);assert.equal(motion.duration,first);assert.equal(motion.cumulativeMs.length,1);assert.ok(a.social.trace.some(e=>e.kind==='noticed companion during walk'));
// A greeting cooldown cannot eliminate an otherwise eligible playful invitation.
reset();a=cat('greeting',100);b=cat('companion',340,'sleep');see(a,b);a.social.lastAcknowledgement=new Map([[b.ownerKey,90000]]);assert.ok(a.social.socialOptions('ambush').length);assert.ok(a.social.world.ready(a,b));assert.ok(a.social.surfaceWeight(surface)>1);a.social.clock+=2600;assert.equal(a.social.surfaceWeight(surface),1,'Companion surface attraction needs a recent observation');
// A chosen nearby landing startle interrupts a walk immediately.
for(const scale of [1,2,3])for(const facing of [-1,1]){reset();a=cat('impact-walker',200*scale,'sit',scale);a.config.landing_reactions=true;a.urgency='relaxed';a.facing=facing;a.social.frame.facing=facing;a.moveTo(a.x+facing*30*scale,surface.top,0,'walk',surface,time);const originalX=a.x,motion=a.motion;a.social.disturbanceChoice=()=> 'hop';const cue={id:'impact-'+scale+'-'+facing,kind:'Nearby high landing',source:'landing-neighbour',x:a.x+(12-facing*18)*scale,y:surface.top,intensity:.8};assert.ok(a.receiveLanding(cue,time));assert.equal(a.x,originalX,'Hearing cannot teleport a moving cat');assert.equal(a.motion.kind,'startle');assert.equal(a.motion.start,time);assert.notEqual(a.motion,motion);assert.equal(a.social.pendingImpact,null);run([a],240);assert.equal(a.getAttribute('data-landing-response'),'hop');assert.equal(a.motion.kind,'startle');assert.equal(a.motion.direction,facing);assert.equal(Math.sign(a.motion.x-a.motion.fromX),facing,'Rear impact sends the escape forward');}
reset();a=cat('command-impact',100);a.config.landing_reactions=true;a.urgency='prompted';a.command='home';a.moveTo(300,400,0,'walk',surface,time);a.social.disturbanceChoice=()=> 'hop';assert.equal(a.receiveLanding({id:'interrupt-home',kind:'Nearby high landing',x:80,y:400,intensity:1},time),true);assert.equal(a.motion.kind,'startle');assert.equal(a.command,null);
// Rear landing surprise is physical, so blindness does not eliminate the response.
reset();a=cat('blind-surprise',200,'sleep');let rearHops=0;for(let i=0;i<1000;i++)if(a.social.disturbanceChoice({kind:'Nearby high landing',x:180,intensity:.7})==='hop')rearHops++;assert.ok(rearHops>500&&rearHops<900,'Rear impacts usually hop, retaining watch/ignore outcomes');
// Equal geometry/mood/seeds isolate the age-category policy from physical size.
const ageResults={};
for(const stage of ['adult','senior','kitten']){reset();const actor=cat('age-policy-fixed-seed',100);actor.lifeStage=stage;actor.mood.values={playfulness:.65,sleepiness:.2,alertness:.4};let hops=0,ambushes=0;
 for(let i=0;i<2000;i++)hops+=actor.social.disturbanceChoice({kind:'Nearby play landing',intensity:.7,x:90})==='hop';
 actor.config.interaction_behaviour=true;actor.social.socialOptions=kind=>kind==='ambush'?[{kind,target:{ownerKey:'recipient'}}]:[];actor.social.propOptions=()=>[];actor.social.startSocial=()=>{ambushes++;return true;};for(let i=0;i<2000;i++)actor.social.decide(time);
 ageResults[stage]={hops,ambushes};assert.ok(hops>0&&hops<1900&&ambushes<1900,'Quiet alternatives remain');
}
assert.deepEqual(ageResults.adult,ageResults.senior,'Neutral profiles retain identical seeded decisions');for(const key of ['hops','ambushes'])assert.ok(ageResults.kitten[key]>ageResults.adult[key]*1.2,`${key}: kitten category bias is observable through the real decision layer`);
console.log(JSON.stringify({ageResults,trialsPerChoice:2000}));
// Mixed encounters under several deterministic ten-actor schedules stay bounded and clean up.
for(let seed=0;seed<6;seed++){reset();box.Math=seededMath((rootSeed+seed)>>>0);const actors=Array.from({length:10},(_,i)=>cat('crowd-'+seed+'-'+i,30+110*i,i%4===0?'sleep':'sit'));for(const actor of actors){actor.lifeStage=['kitten','adult','senior'][actors.indexOf(actor)%3];actor.deadline=1001;actor.mood.values={playfulness:.3+(seed%3)*.3,sleepiness:.1+(seed%2)*.5,alertness:.4};}
 for(let frame=0;frame<750;frame++){time+=16;for(const actor of actors){actor.tick(time);if(actor.motion){const evidence=JSON.stringify({rootSeed,seed,frame,time,actor:actor.ownerKey,age:actor.lifeStage,kind:actor.motion.kind,duration:actor.motion.duration,cells:actor.motion.cells,from:actor.motion.fromX,to:actor.motion.x,bounds:{min:surface.min,max:surface.max},gait:actor.getAttribute('data-gait'),idle:actor.idle?.pose,trace:actor.social.trace.slice(0,6)});assert.ok(Number.isFinite(actor.motion.duration)&&actor.motion.duration>0,evidence);assert.ok(actor.motion.x>=surface.min&&actor.motion.x<=surface.max,evidence);}assert.ok(actor.social.trace.length<=30);assert.ok(Number.isFinite(actor.x)&&Number.isFinite(actor.y));}assert.ok(actors[0].social.scene.size<=10);assert.ok(hook.world(root).events.length<=64);}
 for(const actor of actors)actor.social.finish('crowd trial ended');assert.equal(actors[0].social.scene.size,0);assert.ok(actors.every(actor=>!actor.social.episode));assert.ok(hook.world(root).pairs.size<=128);
}
console.log('PASS: real motion onset/gaze/dwell/blindness/dedup, view isolation and frozen world time, stable traits, authored pat contact in actual ticks at 3 scales/both sides, independent ambush fade/landing, Home cleanup, exclusive observed interception with misses/no homing, and bounded encounters.');

// Real ordinary tick schedules: same world/mood/seeds, varying only the age policy.
const activitySeeds=[7,19,43,61,103,199,503,991,1009,1103,2081,3001];
const secondsPerSeed=120,activity={};
for(const stage of ['adult','senior','kitten']){
 let idle=0,moving=0;
 for(const seed of activitySeeds){
  reset();
  const actor=cat('activity-'+seed,100);
  actor.lifeStage=stage;
  actor.config.interaction_behaviour=false;
  actor.config.social_behaviour=false;
  actor.deadline=time+10000;
  actor.mood=new CatMood('activity-'+seed,{seed});
  box.Math=seededMath(seed);
  for(let frame=0;frame<secondsPerSeed*60;frame++){
   time+=1000/60;
   actor.tick(time);
   if(actor.motion)moving++;
   else idle++;
  }
 }
 activity[stage]={idle,moving,idleFraction:Number((idle/(idle+moving)).toFixed(3))};
}
assert.deepEqual(activity.adult,activity.senior);
assert.ok(activity.kitten.idleFraction<activity.adult.idleFraction-.08,JSON.stringify(activity));
assert.ok(activity.kitten.idleFraction>.1,'Activity preference retains meaningful quiet time');
console.log(JSON.stringify({ordinaryActivity:activity,seeds:activitySeeds,secondsPerSeed,equalGeometry:true}));
