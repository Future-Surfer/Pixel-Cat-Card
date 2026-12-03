import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const b={window:{},HTMLElement:class{},customElements:{get:()=>true},performance:{now:()=>0}};vm.runInNewContext(['pixel-cat-roaming-art.js','pixel-cat-roaming-extras.js','pixel-cat-affordances.js','pixel-cat-behaviours.js','pixel-cat-roaming.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\nglobalThis.api={Home:PixelCatHome,art:CAT_ART,idleSample,idleContact,frameContact,groundedFront,walkSample,walkAppearance,idleTransitionContact,idlePoseWeight,catBounds};',b);
const {Home,art,idleSample,idleContact,frameContact,walkSample,walkAppearance}=b.api,P=b.window.pixelCatPolishV1,source=JSON.parse(fs.readFileSync('frame-studio/user-sequences/back-roll-2026-10-18/saved-change.json')),clip=art.idleSequences.backRoll;
assert.equal(crypto.createHash('sha256').update(JSON.stringify(source.snapshot)).digest('hex'),clip.versionHash);for(const [key,field]of [['frames','rows'],['durations','durationMs'],['roles','role'],['origins','origin'],['gazes','gaze']])assert.deepEqual(JSON.parse(JSON.stringify(clip[key])),source.snapshot.frames.map(f=>f[field]));assert.deepEqual(JSON.parse(JSON.stringify(clip.anchors)),source.snapshot.frames.map(f=>[f.anchor.x,f.anchor.y]));
let checked=0,maxCentroidStep=0;for(const scale of [.5,1,1.5,2,2.5,3,4,5,6])for(const facing of [-1,1])for(const pose of ['backRoll','alertLying','loaf','sleep','clean','scratch','sit','yawn'])for(const gait of ['walk','trot','gallop','sneak'])for(const turn of [1,-1])for(const walkSteps of [0,3]){
 const c=art.idleSequences[pose],sample=idleSample(art,pose,1800,{track_seed:'handoff',clip_exit_at_ms:20000}),x=400*scale,ground=500*scale,anchor=sample.anchor||idleContact(sample.rows),old={pose,rows:sample.rows,anchor:sample.anchor,facing,placement:{x,top:ground-(anchor[1]+1)*scale},contactX:x+frameContact(sample.rows,facing,anchor)[0]*scale},a=Object.assign(Object.create(Home.prototype),{ownerKey:'handoff',config:{gallop:gait==='gallop',fast_walk:gait==='trot'},urgency:gait==='trot'?'interested':'relaxed',x,y:ground,scale,facing,walkSteps,support:{min:0,max:2000*scale},idle:old,svg:{style:{}},setAttribute(){},status(){},draw(rows){this.rows=rows;}});
 a.moveTo(x+facing*turn*100*scale,ground,0,'walk',a.support,1000,gait==='walk'?null:gait);const m=a.motion;assert.ok(m.departure,pose+' uses an authored exit/bridge');const bearing=m.departure.bearing,expected=x+frameContact(old.rows,facing,P.departureAnchor(old,art)||idleContact(old.rows))[0]*scale;assert.equal(bearing,expected,pose+' '+gait+' retains the original planted bearing');let previous,elapsed=0;
 for(let index=0;index<m.departure.frames.length;index++){const hold=m.departure.frames.holds?.[index]??m.departure.beat,t=1000+elapsed+hold/2;elapsed+=hold;P.departure(a,t,frameContact,idleContact);const [left,top]=a.svg.style.transform.match(/[-\d.]+/g).map(Number),point=frameContact(a.rows,a.facing,m.departure.anchors?.[index]||idleContact(a.rows));assert.equal(left+point[0]*scale,bearing);assert.equal(top+(point[1]+1)*scale,ground);
  const cells=a.rows.flatMap((r,y)=>[...r].flatMap((v,x)=>v==='.'?[]:[a.facing<0?23-x:x])),center=left/scale+cells.reduce((n,x)=>n+x,0)/cells.length;if(previous!==undefined)maxCentroidStep=Math.max(maxCentroidStep,Math.abs(center-previous));previous=center;
 }
 assert.equal(P.departure(a,m.start,frameContact,idleContact),false);const beat=walkSample(m,0,scale,art.walk),rows=walkAppearance(art,m,beat,a.config).rows,point=frameContact(rows,a.facing,idleContact(rows));assert.equal(beat.x+point[0]*scale,bearing,'The first planted walk frame retains the departure bearing');checked++;
}
assert.ok(maxCentroidStep<6,'Reviewed transitions cannot translate the body by a quarter canvas in one beat');console.log({checked,maxCentroidStep});console.log('PASS: exact back-roll pixels/holds/roles/anchors/gaze/provenance; eight rest/groom departures at nine scales/both facings/four gaits, preserving the original planted bearing throughout.');

// An exit already sampled by the idle clock must not run backwards or restart.
const alert=art.idleSequences.alertLying;
for(const frameMs of [80,250,500]){
 const config={idle_frame_ms:frameMs},rate=frameMs/250,until=5000;
 for(const [frame,now,expected,holds]of [[3,1000,[11,12],[150*rate,250*rate]],[11,until-300*rate,[11,12],[50*rate,250*rate]],[12,until-100*rate,[12],[100*rate]],[12,until,[],[]]]){
  const old={pose:'alertLying',rows:idleSample(art,'alertLying',now,{...config,clip_exit_at_ms:until}).rows,poseUntil:until},exit=P.alertExit(art,old,config,now);
  assert.deepEqual(Array.from(exit,r=>alert.frames.indexOf(r)),expected);assert.deepEqual(Array.from(exit.holds),holds);
  const actor={config,scale:1,facing:1},motion={kind:'walk',start:now,fromX:100};P.prelude(actor,motion,old,art,18);assert.deepEqual(Array.from(motion.departure.frames.slice(0,exit.length)),Array.from(exit));assert.equal(motion.start-now,holds.reduce((a,b)=>a+b,0)+3*Math.max(60,Math.min(120,frameMs)));
  const loaf=P.restBridge(art,'alertLying','loaf',old,config,now);assert.deepEqual(Array.from(loaf),Array.from(exit),'Returning to loaf never sits upright');
  for(const target of ['sit','clean','stand','backRoll']){const bridge=P.restBridge(art,'alertLying',target,old,config,now);const added=target==='stand'?3:1;assert.equal(bridge.length,exit.length+added);assert.deepEqual(Array.from(bridge.slice(0,exit.length)),Array.from(exit));assert.equal(P.bridgeDuration(bridge,config),holds.reduce((a,b)=>a+b,0)+added*frameMs);}
  let elapsed=0;for(let i=0;i<exit.length;i++){assert.equal(P.bridgeSample(exit,elapsed+holds[i]/2,frameMs).rows,exit[i]);elapsed+=holds[i];}
 }
}
console.log('PASS: alert exits retain authored timing, resume partial exits and never replay completed exits; low/seated/standing handoffs use existing frames.');

for(const standing of ['walk','stand','sniff','look','perch','lookdown'])for(const seated of ['sit','sithead','glance','clean','scratch','yawn','meow','chatter','bat']){
 const down=P.restBridge(art,standing,seated),up=P.restBridge(art,seated,standing);
 assert.deepEqual(Array.from(down),Array.from(art.bridges.walkToSit));
 assert.deepEqual(Array.from(up),Array.from(art.bridges.walkToSit).reverse());
 assert.equal(P.bridgeDuration(down),100*down.length);
 assert.equal(P.bridgeDuration(up),100*up.length);
}
assert.equal(P.restBridge(art,'sit','glance').length,0);

const {idleTransitionContact,idlePoseWeight,catBounds}=b.api;
assert.equal(idlePoseWeight('backRoll',[],null),4);
assert.equal(idlePoseWeight('backRoll',[{pose:'backRoll'}],null),.2,'Recent rolls retain the existing repeat penalty');
for(const scale of [.5,2,6])for(const facing of [-1,1])for(const pose of ['loaf','alertLying','sit','sithead']){
 const x=60*scale,support={left:0,right:160*scale,home:true,rectNode:{children:[]}};
 const sample=idleSample(art,pose,200),point=frameContact(sample.rows,facing,sample.anchor||idleContact(sample.rows));
 const idle={pose,rows:sample.rows,anchor:sample.anchor,facing,placement:{x},contactX:x+point[0]*scale};
 const a={config:{},x,scale,facing,support,idle};
 const fits=()=>P.backRollFits(a,art,5000,idleTransitionContact,idleContact,catBounds);
 assert.ok(fits(),pose+' can lead to a roll on a clear home floor');
 if(pose.startsWith('sit'))assert.deepEqual(Array.from(P.restBridge(art,pose,'backRoll',idle,{},5000)),Array.from(art.bridges.sitToLoaf));
 support.rectNode.children=[{getBoundingClientRect:()=>({width:20*scale,height:6*scale,left:x,right:x+20*scale})}];
 assert.equal(fits(),false,'Home furniture blocks an overlapping roll');
 support.rectNode.children=[];
 for(const flag of ['bed','internal','narrow','iglooRoof']){
  support[flag]=true;assert.equal(fits(),false,flag+' excludes the roll');delete support[flag];
 }
 a.bedInside={};assert.equal(fits(),false,'Enclosed rest cannot select a roll');delete a.bedInside;
 support.right=x+3*scale;assert.equal(fits(),false,'Clipping the authored span excludes the roll');
}
console.log('PASS: back-roll weight and repeat penalty, authored seated entry, clear home floors, furniture, bed and edge exclusions.');
assert.equal(P.restBridge(art,'look','stand').length,0);

// A walk requested during a sit or rise continues from the frame on screen.
for(const [from,to] of [['stand','sit'],['sit','stand'],['sit','loaf']]){
 const bridge=P.restBridge(art,from,to),old={pose:to,bridge,rows:bridge[0]};
 const m={kind:'walk',start:0,fromX:100};
 P.prelude({scale:1,config:{}},m,old,art,18);
 assert.equal(m.departure.frames[0],bridge[0]);
 assert.equal(m.departure.frames.at(-1),art.bridges.walkToSit[0]);
}
