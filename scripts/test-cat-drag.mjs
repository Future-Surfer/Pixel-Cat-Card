import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const listeners=new Map();
class Node {
 constructor(){this.style={};this.dataset={};this.handlers={};}
 addEventListener(k,fn){this.handlers[k]=fn;}
 removeEventListener(k){delete this.handlers[k];}
 append(){} setAttribute(){} removeAttribute(){} remove(){this.removed=true;}
 setPointerCapture(id){this.capture=id;}hasPointerCapture(id){return this.capture===id;}
 releasePointerCapture(id){this.capture=null;this.handlers.lostpointercapture?.({type:'lostpointercapture',pointerId:id});}
}
const box={window:{addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)},document:{createElement:()=>new Node(),createElementNS:()=>new Node()},performance:{now:()=>1000}};
for(const f of ['pixel-cat-roaming-art.js','pixel-cat-roaming-extras.js','prototype/cat-drag.js','pixel-cat-box.js'])vm.runInNewContext(fs.readFileSync(f,'utf8'),box);
const drag=box.window.pixelCatDragV1,art={...box.window.pixelCatRoamingArtV2,...box.window.pixelCatRoamingExtrasV1};
assert.equal(art.lifted.origin,'mixed');assert.equal(art.lifted.review,'accepted');assert.equal(art.lifted.rows.length,24);assert.ok(art.lifted.rows.every(r=>r.length===24));
let dropped=0;box.window.pixelCatMouthV1={startled:a=>{dropped++;a.carriedToy=null;}};
const event=(type,x,y,id=1)=>({type,clientX:x,clientY:y,pointerId:id,button:0,isPrimary:true,preventDefault(){this.prevented=true;},stopPropagation(){}});
function actor(scale=2,facing=1){
 const s={id:'floor',el:{isConnected:true},left:0,right:1000,min:0,max:1000-24*scale,top:400},a={active:true,config:{},scale,facing,svg:new Node(),layer:new Node(),support:s,surfaces:[s],x:100,y:400,paused:false,carriedToy:'toy',motion:{kind:'walk'},route:[s],attrs:{},social:{finish(){},clear:()=>true},blocked:()=>false,cancelPlay(){this.cancelled=true;},setAttribute(k,v){this.attrs[k]=v;},renderMoodDebug(){},draw(rows){this.rows=rows;this.svg.style.transform=`translate(${this.x}px,${this.y-drag.bottom(rows)*scale}px)`;},status(){}};
 drag.install(a,art);return a;
}
for(const scale of [1,2,3,4,5,6])for(const facing of [-1,1]){
 const a=actor(scale,facing);a.svg.handlers.pointerdown(event('pointerdown',200,100));
 assert.equal(a.userHeld,true);assert.equal(a.motion,null);assert.equal(a.route.length,0);assert.equal(a.carriedToy,null);assert.equal(a.cancelled,true);assert.equal(a.svg.capture,1);
 assert.equal(a.x+drag.grip(art.lifted,facing)[0]*scale,200,'Scruff stays beneath pointer in either facing');
 assert.match(a.svg.style.filter,/drop-shadow/);assert.equal(a.attrs['data-frame-origin'],art.lifted.origin);
 a.svg.handlers.pointerup(event('pointerup',220,110));assert.equal(a.dragState.phase,'fall');assert.equal(a.svg.capture,null);assert.equal(a.userHeld,true,'Capture release must not cancel the release flight');
 for(let t=1016;t<4000&&a.userHeld;t+=16)drag.tick(a,t,art);
 assert.equal(a.userHeld,false);assert.equal(a.support.id,'floor');assert.equal(a.y,400);assert.equal(a.svg.style.filter,'');assert.equal(a.paused,false);drag.uninstall(a);assert.equal(a.svg.handlers.pointerdown,undefined);
}
assert.equal(dropped,12);
{
 const placement=box.window.pixelCatPlacementV1;
 const a=actor();
 const floor=a.support;
 const closeDrop={top:floor.top-24*a.scale};
 const t=1200;
 placement.land(a,floor,a.x,closeDrop,t);
 assert.equal(a.placementInterest,null,'A plain drop leaves ordinary choices alone');
 for(const [surface,pose,kind] of [[{...floor,bed:true},'loaf','bed'],[{...floor,tree:2},'lookdown','tree']]){
  placement.land(a,surface,a.x,closeDrop,t);
  assert.equal(a.placementInterest.kind,kind);
  assert.equal(placement.weight(a,pose,t+100),4);
  assert.equal(placement.weight(a,'stand',t+100),1);
  assert.equal(placement.weight(a,pose,t+5000),1);
 }
 const peer={ownerKey:'peer',x:a.x+12,scale:a.scale,support:floor};
 a.social.peers=()=>[peer];
 placement.land(a,floor,a.x,closeDrop,t);
 assert.equal(a.placementInterest.kind,'peer');
 assert.equal(placement.peerWeight(a,peer,t),3);
 assert.equal(placement.peerWeight(a,{ownerKey:'other'},t),1);
 const toy={id:'toy',asset:{affordance:'carry'}};
 a.propScene={props:[toy]};
 Object.assign(box.window.pixelCatMouthV1,{surface:()=>floor,point:()=>({x:a.x+26,y:floor.top})});
 placement.land(a,floor,a.x,closeDrop,t);
 assert.equal(a.placementInterest.kind,'toy');
 a.observedToyPoint=()=>null;
 assert.equal(placement.hunt(a,t+500,()=>floor),false,'Contact does not fake visual awareness');
 a.observedToyPoint=()=>({x:a.x+26});
 a.ensureMood=()=>({values:{playfulness:.5,sleepiness:.2},random:()=>0});
 a.beginToyHunt=(_time,forced,subject)=>{assert.equal(forced,false);return subject===toy;};
 assert.equal(placement.hunt(a,t+600,()=>floor),true);
 assert.equal(placement.hunt(a,t+700,()=>floor),false,'The cue offers at most one extra hunt');
 placement.land(a,floor,a.x,{top:floor.top-80*a.scale},t);
 assert.equal(a.placementInterest,null,'A high release does not assume the player targeted the cat or toy');
 drag.uninstall(a);
}
{
 const a=actor();a.config.draggable=false;const e=event('pointerdown',150,120);a.svg.handlers.pointerdown(e);assert.equal(a.userHeld,undefined);assert.equal(e.prevented,undefined,'Disabled dragging leaves normal input alone');drag.uninstall(a);
}
{
 const a=actor();a.paused=true;a.svg.handlers.pointerdown(event('pointerdown',150,120));listeners.get('keydown')({type:'keydown',key:'Escape',preventDefault(){}});assert.equal(a.userHeld,false);assert.equal(a.paused,true);assert.equal(a.x,100);assert.equal(a.svg.capture,null);assert.equal(a.rows,art.stand,'Cancellation redraws a paused cat instead of leaving it hanging');drag.uninstall(a);
}
for(const type of ['pointercancel','lostpointercapture']){
 const a=actor();a.svg.handlers.pointerdown(event('pointerdown',150,120));a.svg.handlers[type](event(type,150,120));assert.equal(a.userHeld,false);assert.equal(a.x,100);drag.uninstall(a);
}
{
 const a=actor();a.svg.handlers.pointerdown(event('pointerdown',150,120));
 a.support.top-=40;drag.tick(a,1008,art);assert.equal(a.y,120-drag.grip(art.lifted,a.facing)[1]*a.scale+23*a.scale,'Held cat remains beneath the pointer during scrolling');
 a.svg.handlers.pointerup(event('pointerup',150,120));const start=a.dragState.fromTop;
 a.support.top-=50;a.support.left+=20;a.support.min+=20;a.support.max+=20;drag.tick(a,1016,art);
 assert.equal(a.dragState.fromTop,start-50,'Release trajectory rebases with the scrolling support');
 for(let t=1032;t<4000&&a.userHeld;t+=16)drag.tick(a,t,art);
 assert.equal(a.y,310);assert.equal(a.userHeld,false);drag.uninstall(a);
}
{
 const a=actor();a.svg.handlers.pointerdown(event('pointerdown',150,500));a.svg.handlers.pointerup(event('pointerup',150,500));assert.equal(a.userHeld,false,'No upward teleport when released below every known support');assert.equal(a.x,100);drag.uninstall(a);
}
{
 const a=actor();a.social.clear=()=>false;assert.equal(drag.target(a,100,100),null,'Occupied landings are excluded');a.social.clear=()=>true;a.svg.handlers.pointerdown(event('pointerdown',150,120));a.svg.handlers.pointerup(event('pointerup',150,120));a.surfaces=[];drag.tick(a,1016,art);assert.equal(a.userHeld,false);assert.equal(a.waitingForSurface,true,'Removed supports release the hold and request fresh geometry');assert.equal(a.svg.style.filter,'');drag.uninstall(a);assert.equal(listeners.size,0);
}
console.log('PASS: scruff pointer anchors at six scales/both facings, shadow, exclusive hold, released claims, gravity landing, preserved pause, Escape/capture cancellation, disabled input, invalid/occupied/removed supports and listener cleanup.');

const direction=actor();direction.svg.handlers.pointerdown(event('pointerdown',200,100));direction.svg.handlers.pointermove(event('pointermove',180,100));assert.equal(direction.facing,-1);direction.svg.handlers.pointermove(event('pointermove',220,100));assert.equal(direction.facing,1);direction.svg.handlers.pointerup(event('pointerup',220,100));for(let t=1016;t<4000&&direction.userHeld;t+=16)drag.tick(direction,t,art);assert.equal(direction.facing,1,'Last horizontal drag direction survives landing');drag.uninstall(direction);

for(const scale of [1,2,4])for(const height of [20,200,2000]){
 const a=actor(scale),floor=a.support,bed=new Node();
 a.config.bed_style='box';a.home=floor;a.ownerKey='drop-box';a.worldScale=2;a.lifeStage=scale===1?'kitten':'adult';
 a.ensureMood=()=>({random:()=>0});
 a.shadowRoot={querySelector:()=>bed};a.svg.firstElementChild=new Node();
 const boxBed=box.window.pixelCatBoxV1;
 a.publishLanding=m=>boxBed.land(a,m);
 const centre=22*a.worldScale+12*a.worldScale;
 const pointerX=centre-12*scale+drag.grip(art.lifted,1)[0]*scale;
 a.svg.handlers.pointerdown(event('pointerdown',150,120));
 a.svg.handlers.pointerup(event('pointerup',pointerX,floor.top-height));
 assert.equal(a.dragState.targetId,floor.id,'The same floor receives drops from every height');
 assert.equal(a.dragState.target.owner,a);
 for(let t=1016;t<5000&&a.userHeld;t+=16)drag.tick(a,t,art);
 assert.equal(a.userHeld,false);
 boxBed.tick(a,5000,0);
 assert.equal(a.bedInside,a,'Landing resolves into the box independent of release height and cat size');
 assert.equal(a.attrs['data-pose'],scale===1?'box-rest':'box-peek');
 a.svg.handlers.pointerdown(event('pointerdown',centre,350));
 assert.equal(a.boxBed,null);
 assert.equal(a.boxClaim,null);
 drag.restore(a);drag.uninstall(a);
}
{
 const a=actor(),floor=a.support,bed=new Node(),boxBed=box.window.pixelCatBoxV1;
 a.config.bed_style='box';a.home=floor;a.ownerKey='intervening';
 a.ensureMood=()=>({random:()=>0});a.shadowRoot={querySelector:()=>bed};
 const shelf={id:'shelf',el:{isConnected:true},left:0,right:1000,min:0,max:950,top:200};
 a.surfaces.push(shelf);
 const target=drag.target(a,44,20);
 assert.equal(target.surface,shelf,'A higher shelf catches the fall before the box floor');
}
console.log('PASS: shared box landing for drops at multiple heights/scales and intervening support priority.');
{
 const a=actor(),floor=a.support,bed=new Node(),boxBed=box.window.pixelCatBoxV1;
 a.config.bed_style='box';a.home=floor;a.ownerKey='box-card-roof';
 a.ensureMood=()=>({random:()=>0});a.shadowRoot={querySelector:()=>bed};
 const roof={id:'box-card:top',el:{isConnected:true,contains:n=>n===bed},left:0,right:1000,min:0,max:950,top:200};
 a.surfaces.push(roof);
 assert.equal(drag.target(a,44,-2000).surface,floor,'The box card shell does not catch a fall aimed into its own box');
 const other={...roof,id:'unrelated:top',el:{isConnected:true,contains:()=>false},top:100};
 a.surfaces.push(other);
 assert.equal(drag.target(a,44,-2000).surface,other,'An unrelated higher card still intercepts');
}

{
 const a=actor(),treeNode=new Node();
 const tree={id:'guest-tree',el:treeNode,left:30,right:170,min:30,max:122,top:250,tree:1};
 const roof={id:'home-shell',el:{isConnected:true,contains:node=>node===treeNode},left:0,right:200,min:0,max:152,top:150};
 a.surfaces.push(roof,tree);
 assert.equal(drag.target(a,50,20).surface,tree,'A drop aligned to a shared tree reaches its platform through the card shell');
 assert.equal(drag.target(a,0,20).surface,roof,'A drop beside the tree still uses the normal support order');
 const shelf={...roof,id:'different-card',el:{isConnected:true},top:100};
 a.surfaces.push(shelf);
 assert.equal(drag.target(a,50,20).surface,shelf,'A different card still catches the fall first');
 a.surfaces.pop();
 a.social.clear=surface=>surface!==tree;
 assert.equal(drag.target(a,50,20).surface,tree,'An occupied tree still takes priority over its card shell');
}
const tree=box.window.pixelCatTreeV1;
{
 const a=actor(),node=new Node(),root={},platform={id:'upper',el:node,left:100,right:186,top:250,min:100,max:138,tree:2};
 const first={active:true,root,scale:2,x:100,facing:1,drawnRows:art.sit,support:platform};
 const second={active:true,root,scale:2,x:138,facing:1,drawnRows:art.sit,support:platform};
 a.root=root;
 a.social.owners=()=>new Map([[first,{root}]]);
 const spot=tree.dropSpot(a,platform,112,art);
 assert(spot>=124&&spot<=138,'A drop can choose a nearby clear seat next to a stationary adult');
 a.social.owners=()=>new Map([[first,{root}],[second,{root}]]);
 assert.equal(tree.dropSpot(a,platform,125,art),125,'A full platform uses the requested seat when overlap is unavoidable');
 const lower={...platform,id:'lower',top:330};
 assert.equal(tree.dropSpot(a,lower,125,art),125,'Occupancy on the upper level leaves the lower level available');
 a.social.owners=()=>new Map([[first,{root}],[{...second,userHeld:true,dragState:{phase:'fall',targetId:platform.id,offset:38},surfaces:[platform]},{root}]]);
 assert.equal(tree.dropSpot(a,platform,125,art),125,'A simultaneous fall cannot veto another drop');
 const crowd=Array.from({length:20},(_,index)=>[{...(index%2?first:second)},{root}]);
 a.social.owners=()=>new Map(crowd);
 assert.equal(tree.dropSpot(a,platform,125,art),125,'An already crowded level still accepts more cats');
}
