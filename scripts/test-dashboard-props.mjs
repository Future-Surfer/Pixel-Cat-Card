import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const element=()=>({style:{},dataset:{},children:[],setAttribute(){},append(e){this.children.push(e);},remove(){this.removed=true;},getContext:()=>({clearRect(){},fillRect(){},set fillStyle(v){}})});
const box={window:{innerHeight:1200},location:{pathname:'/play'},document:{hidden:false,body:element(),createElement:element},HTMLElement:class{},customElements:{get:()=>true},performance:{now:()=>0},Math:Object.create(Math)};box.Math.random=()=>.43;
vm.runInNewContext(fs.readFileSync('pixel-cat-roaming-art.js','utf8')+fs.readFileSync('pixel-cat-roaming-extras.js','utf8')+fs.readFileSync('pixel-cat-affordances.js','utf8')+fs.readFileSync('pixel-cat-behaviours.js','utf8')+fs.readFileSync('pixel-cat-roaming.js','utf8')+fs.readFileSync('prototype/cat-toy-invitation.js','utf8')+'\nglobalThis.api={Home:PixelCatHome,Scene:DashboardPropScene,propPosition,propSurfaceFor,advanceDashboardProp,mouseOpening,toyApproach,restingPoints,art:CAT_ART,owners:CAT_OWNERS,scenes:DASHBOARD_PROP_SCENES};',box);
const {Home,Scene,propPosition,propSurfaceFor,advanceDashboardProp,mouseOpening,toyApproach,restingPoints,art,owners,scenes}=box.api;
let propSource;const propDepth=box.window.pixelCatDepthV1.prop;box.window.pixelCatDepthV1.prop=function(...args){propSource=args[4];return propDepth.apply(this,args);};
assert.deepEqual(Array.from(art.dashboardProps,a=>a.id),['toy_mouse','ball','scratching_post']);assert.ok(art.dashboardProps.filter(a=>a.id!=='scratching_post').every(a=>a.origin==='human'&&a.source.file==='pixel-pet-card.js'));assert.equal(art.dashboardProps.find(a=>a.id==='scratching_post').mouthCarryable,false);
for(const scale of [1,2,3,4,5,6]){
 box.window.innerHeight=1200*scale;
 const root={},scene=new Scene(root),el={isConnected:true},surface={id:'card-1:top',el,left:0,right:240*scale,min:0,max:216*scale,top:300*scale},attrs={},h=Object.create(Home.prototype);
 Object.assign(h,{ownerKey:'hunter',config:{dashboard_props:true},active:true,isConnected:true,href:'/play',scale,size:24*scale,root,x:20*scale,y:surface.top,worldRect:{top:64},support:surface,home:{id:'home',home:true},surfaces:[surface],route:[],walkSteps:0,propScene:scene,shadowRoot:{querySelector:()=>null},pathTo:()=>[],setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k],status(){},invalidate(){}});scene.join(h);scene.enabled=true;
 const toy=scene.spawn(h,'toy_mouse');assert.ok(toy);assert.equal(toy.node.style.visibility,'hidden','Fresh props remain hidden until their first surface-relative placement');assert.notEqual(toy.u,.5,'Spawn is not locked to left/middle/right');scene.tick(0,h);assert.equal(propSource,h,'Shared toy rendering supplies the owner of the selected geometry to its scroll anchor');assert.equal(surface.propPoints.length,1);assert.ok(restingPoints(surface).some(p=>p.propId===toy.id));
 const before=toy.u;scene.tick(100,h);assert.notEqual(toy.u,before);scene.tick(100,h);const once=toy.u;scene.tick(100,h);assert.equal(toy.u,once,'A shared scene advances only once per frame');
 assert.equal(h.beginToyHunt(200,true),true);assert.equal(toy.claimedBy,'hunter');const frozen=toy.u;scene.tick(300,h);assert.notEqual(toy.u,frozen,'Reservations never freeze a moving mouse');
 const rival=Object.create(Home.prototype);Object.assign(rival,h,{ownerKey:'rival',route:[],toyHunt:null});assert.equal(rival.beginToyHunt(300,true),false,'Two cats cannot reserve the same toy');scenes.set(root,scene);owners.set(h,{root});owners.set(rival,{root});assert.equal(h.ensurePropScene(),scene);assert.equal(rival.propScene,scene);assert.equal(scene.members.size,2);scene.leave(rival);owners.delete(rival);
 const approach=h.route.at(-1);h.x=approach.x;h.route=[];h.updateToyHunt(400);assert.equal(h.play.toyId,toy.id);h.advancePlay(400);assert.equal(h.play.stage,'watch','A moving mouse is observed, not stalked');toy.mouseMotion={phase:'pause',remaining:6000};toy.direction=-Math.sign(propPosition(toy,surface).x-(h.x+12*scale));h.advancePlay(400);assert.equal(h.play.stage,'watch','A paused mouse facing the cat is not an opening');toy.direction*=-1;h.advancePlay(401);assert.equal(h.play.stage,'notice');let time=h.play.waitUntil;h.advancePlay(time);assert.equal(h.play.stage,'sneak');const originalEnd=h.motion.x;toy.mouseMotion.phase='move';h.advancePlay(time+10);assert.equal(h.play.stage,'watch');assert.ok(h.motion.duration<=h.motion.sneakTimeline[0].until);assert.ok(Math.abs(h.motion.x-h.motion.fromX)<=Math.abs(originalEnd-h.motion.fromX),'Interrupted sneak ends on an authored planted beat');h.x=h.motion.x;h.motion=null;toy.mouseMotion.phase='pause';h.advancePlay(time+500);assert.equal(h.play.stage,'notice');const stages=[];
 for(let i=0;i<12&&h.play;i++){time=Number.isFinite(h.play.waitUntil)?h.play.waitUntil:time+1000;stages.push(h.play.stage);h.advancePlay(time);if(h.motion){assert.ok(h.motion.x>=surface.min&&h.motion.x<=surface.max);if(h.motion.kind==='jump'){const point=propPosition(toy,surface);assert.ok(Math.abs(h.motion.x+h.toyPaw(h.play.direction)*scale-point.x)<=scale,'Landing paw targets the mouse position at launch');const target=h.motion.x;toy.mouseMotion.phase='move';advanceDashboardProp(toy,100,point.span);h.advancePlay(time+20);assert.equal(h.motion.x,target,'A moving mouse never retargets an airborne cat');toy.mouseMotion.phase='pause';}h.x=h.motion.x;h.y=h.motion.y;h.motion=null;h.play.waitUntil=time;}}
 assert.ok(stages.includes('sneak')&&stages.includes('pounce')&&stages.includes('groom'));assert.equal(attrs['data-last-toy-pounce'],toy.id);assert.equal(toy.claimedBy,null);assert.ok(toy.cooldownUntil>scene.time);assert.equal(h.toyHunt,null);
 const resumed=toy.u;scene.tick(400,h);assert.equal(toy.u,resumed,'Releasing a claim does not end the mouse own pause');const point=propPosition(toy,surface);surface.left+=50;surface.right+=50;surface.top+=30;const shifted=propPosition(toy,surface);assert.equal(shifted.x-point.x,50);assert.equal(shifted.y-point.y,30);
 assert.equal(propSurfaceFor({...h,surfaces:[{...surface,id:'card-99:top'}]},toy).el,el,'Shared props survive per-cat numbering differences');
 h.surfaces=[{...surface,right:surface.left+scale}];
 rival.surfaces=[{...surface,id:'card-99:top'}];
 scene.join(rival);
 scene.tick(450,h);
 assert.equal(propSource,rival,'Pick the actor with room to render after the original surface narrows');
 assert.equal(toy.node.style.visibility,'visible');
 scene.leave(rival);
 h.surfaces=[surface];

 const u=toy.u;h.paused=true;scene.tick(500,h);assert.equal(toy.u,u);assert.equal(scene.layer.style.visibility,'visible','Pausing cats does not remove their props');h.paused=false;box.document.hidden=true;scene.tick(600,h);assert.equal(scene.layer.style.visibility,'hidden');assert.equal(toy.u,u);box.document.hidden=false;
 el.isConnected=false;scene.tick(700,h);assert.equal(scene.props.length,0);assert.ok(toy.node.removed);scene.leave(h);assert.ok(scene.layer.removed);
 for(const direction of [-1,1]){const p={moving:true,claimedBy:null,u:.5,low:.3,high:.7,direction,scale};for(let i=0;i<1000;i++)advanceDashboardProp(p,100,30*scale);assert.ok(p.u>=p.low&&p.u<=p.high);}
 assert.equal(toyApproach({...surface,narrow:true},100,0,scale,()=>16),null);
}
console.log('PASS: exact human props, continuous placement, once-per-frame shared motion, exclusive claims, independent mouse schedule, actual sneak/pounce/groom and landing contact at scales 1–6, cooldown/resume, reflow, numbering, hidden/pause and removal cleanup.');

vm.runInNewContext(fs.readFileSync('prototype/cat-placement.js','utf8'),box);
for(const kind of ['toy_fish','toy_yarn','toy_feather']){
 const root={},scene=new Scene(root),attrs={},h=Object.create(Home.prototype),scale=2;
 const home={id:'home',home:true,left:0,right:380,min:0,max:332,top:300,el:{}};
 const surface={...home,id:'home-toys:resident',home:false,toyHomeOwner:h};
 Object.assign(h,{ownerKey:'resident',config:{},active:true,isConnected:true,href:'/play',scale,size:48,root,x:30,y:home.top,
  worldRect:{top:64},support:home,home,surfaces:[home,surface],route:[],walkSteps:0,propScene:scene,shadowRoot:{querySelector:()=>null},
  pathTo:target=>target===home?[]:null,setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k],status(){}});
 scene.join(h);
 const toy=scene.spawn(h,'toy_mouse',{surface,u:.25});
 toy.asset={...toy.asset,id:kind,mouseLike:true};
 toy.direction=-1;
 toy.moving=false;
 let seen=false;
 h.social={toyPoint(_toy,_surface,point){return seen?point:null;},finish(){}};
 assert.equal(h.beginToyHunt(100),false,'An unseen toy cannot start an autonomous hunt');
 seen=true;
 h.nextToyAt=100;
 h.updateToyHunt(100);
 assert.equal(h.toyHunt?.forced,false,kind);
 const approach=h.route.at(-1);
 assert.equal(approach.surface,home,'Hunt from the cat floor, not the toy alias');
 h.route=[];h.x=approach.x;h.facing=-1;seen=false;
 h.updateToyHunt(200);h.advancePlay(200);
 assert.equal(h.play?.stage,'watch','Wait to reacquire sight after the approach');
 assert.equal(h.facing,1,'The cat faces the toy while watching');
 seen=true;h.idle={pose:'sit',poseUntil:5000,contactX:h.x+24};
 h.advancePlay(300);
 assert.equal(h.play.pose,'sit','Inspection keeps the watching posture');
 seen=false;h.advancePlay(380);
 assert.equal(h.play.stage,'notice','A blind frame does not reset the inspection');
 h.advancePlay(500);
 assert.equal(h.play.stage,'watch','Sustained loss returns to watching');
 assert.equal(h.idle.poseUntil,5000,'Returning to watch does not restart the seated animation');
 h.idle=null;seen=true;
 for(let t=600,i=0;i<10&&h.play&&!attrs['data-last-toy-pounce'];i++){
  h.advancePlay(t);
  if(h.motion){h.x=h.motion.x;h.y=h.motion.y;h.motion=null;h.play.waitUntil=t;}
  t=Number.isFinite(h.play?.waitUntil)?h.play.waitUntil+1:t+1000;
 }
 assert.equal(attrs['data-last-toy-pounce'],toy.id,kind+' stages: '+attrs['data-last-play-stages']);
 assert.equal(attrs['data-last-toy-pounce-result'],'contact',kind);

 h.cancelPlay(3000);
 delete attrs['data-last-toy-pounce'];
 scene.time=3000;scene.toyReflexUntil=toy.reflexUntil=7200;
 toy.claimedBy=null;toy.cooldownUntil=0;
 h.nextToyAt=30000;h.x=h.toyLanding(toy.id,1)-16*scale;
 h.ensureMood=()=>({values:{playfulness:.6,sleepiness:.2},random:()=>.15});
 h.idle={pose:'sleep'};
 h.updateToyHunt(3100);
 assert.equal(h.play,null,'A sleeping cat stays asleep');
 h.idle={pose:'sit'};
 seen=false;
 box.window.pixelCatMouthV1 ??= {};
 box.window.pixelCatMouthV1.point=propPosition;
 h.updateToyHunt(3120);
 assert.equal(h.play,null,'The pop offers no short pounce until the cat sees the toy');
 assert.equal(h.previewPose,'look','A nearby pop can get a look before the cat sees the toy');
 h.previewPose=null;
 seen=true;
 h.updateToyHunt(3140);
 assert.equal(attrs['data-toy-reflex'],'pounce',kind);
 assert.equal(h.play.stage,'reflex');
 assert.ok(h.play.waitUntil<3500,'The cat skips the normal stalk after a short watch');
 h.idle=null;
 let t=h.play.waitUntil;
 h.advancePlay(t);
 assert.equal(h.motion?.kind,'jump');
 h.x=h.motion.x;h.y=h.motion.y;h.motion=null;h.play.waitUntil=t+300;
 h.advancePlay(t+300);
 assert.equal(attrs['data-last-toy-pounce-result'],'contact',kind+' reflex');
 h.cancelPlay(t+500);
 h.idle={pose:'sit'};toy.claimedBy=null;toy.cooldownUntil=0;
 h.updateToyHunt(t+520);
 assert.equal(h.play,null,'A burst cannot reroll the same cat’s reflex cooldown');
 scene.time=12000;scene.toyReflexUntil=toy.reflexUntil=16000;
 h.ensureMood=()=>({values:{playfulness:.6,sleepiness:.2},random:()=>.99});
 h.updateToyHunt(t+10000);
 assert.equal(h.play,null,'The cat can decline a visible, reachable toy');
 assert.equal(h.previewPose,null);

}

console.log('PASS: autonomous fish, yarn and feather pounces on the real home floor, with sight reacquisition and actual landing contact.');

const invitation=box.window.pixelCatToyInvitationV1,invitationRoot={},calls=[];
const toy={asset:art.dashboardProps[0],node:element(),scale:2,cooldownUntil:0};
const inviteCat=(name,x,pose='sit',random=0)=>({
 root:invitationRoot,isConnected:true,config:{},scale:2,x,y:0,idle:{pose},
 decisionLayer:()=>({available:()=>true,scene:new Map()}),
 ensureMood:()=>({random:()=>random}),
 beginToyHunt(t,forced,selected){calls.push(name);assert.equal(forced,false);assert.equal(selected,toy);return true;}
});
const invitationScene={root:invitationRoot,enabled:true,time:0,props:[toy],members:new Set([
 inviteCat('far',-300),inviteCat('sleeper',0,'sleep'),inviteCat('declines',0,'sit',.99),
 inviteCat('second',-60),inviteCat('nearest',-20)
])};
const pointFor=()=>({x:24,y:0});
assert.equal(invitation.invite(toy,invitationScene,pointFor,100),true);
assert.deepEqual(calls,['nearest']);
assert.equal(invitation.invite(toy,invitationScene,pointFor,101),false,'Repeated taps respect the scene clock');
invitation.clip(toy,false,0);const normalClip=toy.node.style.clipPath;
invitation.clip(toy,true,0);assert.notEqual(toy.node.style.clipPath,normalClip,'Hit area follows the visible facing');

// Identical private seeds produce identical schedules despite reservations and
// unrelated random choices. Both moving and paused intervals and turns occur.
const free={moving:true,u:.5,low:.3,high:.7,direction:1,scale:2,mouseSeed:42},claimed={...free,claimedBy:'cat'};
const phases=new Set(),directions=new Set();
for(let i=0;i<2400;i++){advanceDashboardProp(free,100,100);box.Math.random();advanceDashboardProp(claimed,100,100);assert.deepEqual(claimed.mouseMotion,free.mouseMotion);assert.equal(claimed.u,free.u);assert.equal(claimed.direction,free.direction);phases.add(free.mouseMotion.phase);directions.add(free.direction);assert.ok(free.u>=free.low&&free.u<=free.high);}
assert.equal(phases.size,2);assert.equal(directions.size,2);
for(const direction of [-1,1]){const mouse={moving:true,direction,mouseMotion:{phase:'pause'}};assert.equal(mouseOpening(mouse,100-direction*60-12,100,1),true);assert.equal(mouseOpening(mouse,100+direction*60-12,100,1),false);mouse.mouseMotion.phase='move';assert.equal(mouseOpening(mouse,100-direction*60-12,100,1),false);}
console.log('PASS: independent seeded move/pause/turn schedule, claims cannot change it, and paused-away openings in both directions.');
