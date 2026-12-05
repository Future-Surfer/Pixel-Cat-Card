// Shared, view-local props. The generated roaming module includes this source.
const DASHBOARD_PROP_SCENES=new WeakMap();
const propSurfaceSuffix=s=>s.id.slice(s.id.indexOf(':'));
const propSurfaceMaps=new WeakMap();
const propSurfaceFor=(cat,p)=>{const surfaces=cat.surfaces;if(!surfaces)return;let map=propSurfaceMaps.get(surfaces);if(!map){map=new Map();for(const s of surfaces)if(!s.home){let by=map.get(s.el);if(!by)map.set(s.el,by=new Map());by.set(propSurfaceSuffix(s),s);if(s.tree)by.set('tree:'+s.tree,s);}propSurfaceMaps.set(surfaces,map);}const by=map.get(p.surfaceEl);return by?.get(p.surfaceSuffix)??by?.get('tree:'+p.surfaceTree);};
const mouseLikeToy=asset=>asset?.id==='toy_mouse'||asset?.mouseLike===true;
const propBoundsOn=(p,s)=>{const padding=p.asset.id==='ball'?p.asset.width*p.scale/2:Math.max(4*p.scale,p.asset.width*p.scale/2);return {left:s.left+padding,right:s.right-padding};};
const propPosition=(p,s)=>{const b=propBoundsOn(p,s),air=p.held||p.flight;return {x:air?.x??b.left+(b.right-b.left)*p.u,y:air?.y??s.top,span:b.right-b.left};};
const paintDashboardProp=p=>{
 const feather=p.flight&&p.asset.flutter;
 const lift=p.flight&&p.asset.lifted&&(feather?Math.abs(p.flight.vx)>18*p.scale:Math.sin(p.flight.age*12+.6)>0),pixels=lift?p.asset.lifted.pixels:p.asset.pixels;
 const mirror=feather?p.flight.vx<0:(p.asset.id==='toy_mouse'||p.asset.wanders)&&p.direction!==(p.asset.facing??-1),turn=p.asset.id==='ball'?((Math.round((p.spin||0)/(Math.PI/2))%4)+4)%4:0,key=mirror+':'+turn+':'+!!lift;if(p.paintKey===key)return;p.paintKey=key;
 const c=p.node.getContext('2d');c.clearRect(0,0,p.asset.width,p.asset.height);pixels.forEach((r,y)=>r.forEach((v,x)=>{if(!v)return;let px=mirror?p.asset.width-1-x:x,py=y;for(let i=0;i<turn;i++)[px,py]=[p.asset.width-1-py,px];c.fillStyle=v;c.fillRect(px,py,1,1);}));p.node.dataset.facing=String(p.asset.id==='toy_mouse'?p.direction:1);if(mouseLikeToy(p.asset)||p.asset.id==='ball')window.pixelCatToyInvitationV1?.clip(p,mirror,turn,pixels);
};
const ballBatApproach=(surface,toyX,catX,scale,tapX)=>!surface||surface.home||surface.narrow?null:[1,-1].map(direction=>({direction,approach:cellSnap(toyX-((direction>0?tapX:23-tapX)+.5)*scale,scale)})).filter(p=>p.approach>=surface.min&&p.approach<=surface.max).map(p=>({...p,cost:Math.abs(p.approach-catX)})).sort((a,b)=>a.cost-b.cost)[0]||null;
// A private random stream keeps the toy schedule independent of cat decisions.
const mouseRandom=p=>{p.mouseSeed=((p.mouseSeed??123456789)*1664525+1013904223)>>>0;return p.mouseSeed/4294967296;};
const mouseIsPaused=p=>!p.moving||p.mouseMotion?.phase==='pause';
const mouseOpening=(p,catX,toyX,scale)=>mouseIsPaused(p)&&(!p.moving||p.direction===Math.sign(toyX-(catX+12*scale)));
const advanceDashboardProp=(p,dt,span)=>{
 if(!p.moving||span<=0||p.high<=p.low)return;
 const m=p.mouseMotion??={phase:'move',remaining:900+mouseRandom(p)*1800};let left=Math.max(0,Math.min(100,dt));
 while(left>0){const step=Math.min(left,m.remaining);left-=step;m.remaining-=step;
  if(m.phase==='move'){const next=p.u+p.direction*5*p.scale*step/1000/span;p.u=Math.max(p.low,Math.min(p.high,next));if(next<=p.low||next>=p.high){m.remaining=0;m.turn=true;}}
  if(m.remaining<=0){if(m.phase==='move'){m.phase='pause';m.remaining=1800+mouseRandom(p)*4200;}
   else {if(m.turn||mouseRandom(p)<.45)p.direction*=-1;m.turn=false;m.phase='move';m.remaining=900+mouseRandom(p)*2400;}}
 }
};
// Full cat origins remain within the surface. The landing paw meets the toy.
const toyApproach=(surface,toyX,catX,scale,pawFor)=>{
 if(!surface||surface.home||surface.narrow)return null;
 return [1,-1].map(direction=>{const landing=Math.round((toyX-pawFor(direction)*scale)/scale)*scale,room=direction>0?landing-surface.min:surface.max-landing,steps=Math.min(33,Math.floor(room/scale)-1),approach=landing-direction*steps*scale;return {direction,landing,approach,cost:Math.abs(approach-catX)};}).filter(p=>(p.landing-p.approach)*p.direction>=6*scale&&p.approach>=surface.min+scale&&p.approach<=surface.max-scale&&p.landing>=surface.min+scale&&p.landing<=surface.max-scale).sort((a,b)=>a.cost-b.cost)[0]||null;
};
// Only opaque artwork counts as contact; authored marker colours are still body pixels.
const propBrushesCat=(p,from,to,cat)=>{
 const idle=cat.idle;let rows=idle?.rows,place=idle?.placement,facing=cat.facing;if(cat.motion?.kind==='walk'){const snapshot=cat.social?.frame,m=/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(cat.svg?.style?.transform||'');rows=cat.drawnRows||snapshot?.rows;place=m?{x:Number(m[1]),top:Number(m[2])}:snapshot?.placement;facing=cat.drawnFacing??snapshot?.facing??cat.facing;}if(!rows||!place)return false;
 const scale=cat.scale,left=place.x,top=place.top,pw=p.asset.width*p.scale,ph=p.asset.height*p.scale;
 if(Math.max(from.x,to.x)+pw/2<left||Math.min(from.x,to.x)-pw/2>left+24*scale||Math.max(from.y,to.y)<top||Math.min(from.y,to.y)-ph>top+24*scale)return false;
 const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/Math.min(scale,p.scale)));
 for(let i=0;i<=steps;i++){const x=from.x+(to.x-from.x)*i/steps-pw/2,y=from.y+(to.y-from.y)*i/steps-ph;
  for(let py=0;py<p.asset.height;py++)for(let px=0;px<p.asset.width;px++){if(!p.asset.pixels[py][px])continue;const mirror=(p.asset.id==='toy_mouse'||p.asset.wanders)&&p.direction!==(p.asset.facing??-1),lx=x+(mirror?p.asset.width-1-px:px)*p.scale,ty=y+py*p.scale;
   for(let cy=Math.max(0,Math.floor((ty-top)/scale));cy<Math.min(24,Math.ceil((ty+p.scale-top)/scale));cy++)for(let cx=Math.max(0,Math.floor((lx-left)/scale));cx<Math.min(24,Math.ceil((lx+p.scale-left)/scale));cx++)if(rows[cy][facing<0?23-cx:cx]!=='.')return true;
  }
 }return false;
};
class DashboardPropScene{
 constructor(root){this.root=root;this.members=new Set();this.props=[];this.time=0;this.enabled=false;this.seeded=false;this.serial=0;this.movingMice=true;this.layer=document.createElement('div');this.layer.dataset.pixelCatProps='shared';this.layer.setAttribute('role','presentation');this.layer.style.cssText='position:fixed;inset:0;z-index:9;pointer-events:none;overflow:hidden';document.body.append(this.layer);}
 join(cat){this.members.add(cat);if(cat.config.dashboard_props===true&&!this.userOverride)this.enabled=true;}
 leave(cat){window.pixelCatMouthV1?.disconnect?.(cat);this.release(cat.ownerKey);this.members.delete(cat);if(!this.members.size){this.clear();window.pixelCatInteractionsV1?.clearProps(this.root);window.pixelCatScrollOverlayV1?.unmount(this.layer);this.layer.remove();DASHBOARD_PROP_SCENES.delete(this.root);}}
 setEnabled(value){this.controlsAt=0;this.enabled=value;this.userOverride=true;if(!value)this.clear();else {this.seeded=false;for(const a of this.members)a.homeMouseSeeded=false;}}
 release(owner,cooldown=0){for(const p of this.props)if(p.claimedBy===owner&&!p.carrier){p.claimedBy=null;p.cooldownUntil=this.time+cooldown;}}
 clear(){this.controlsAt=0;window.pixelCatInteractionsV1?.clearProps(this.root);for(const p of [...this.props]){p.cancelHold?.();if(p.carrier)window.pixelCatMouthV1?.release([...this.members].find(a=>a.ownerKey===p.carrier),p,this,performance.now(),true);window.pixelCatDepthV1?.removeProp(p);(p.visual??p.node).remove();};this.props=[];this.propSurfaces?.clear();this.seeded=true;for(const m of this.members){for(const s of m.surfaces||[])s.propPoints=[];m.invalidate?.();}}
 contact(p,s,from,to,t,active){
  const geometry=[s.el,s.left,s.top,s.right],stable=p.contactGeometry?.every((v,i)=>v===geometry[i]);p.contactGeometry=geometry;
  const previous=p.bodyContacts||new Set(),next=new Set(),moved=Math.hypot(to.x-from.x,to.y-from.y)>.01;
  for(const cat of active){if(!cat.config.prop_reactions||cat.support?.el!==s.el||Math.abs(cat.support.top-s.top)>2||cat.motion&&cat.motion.kind!=='walk'||!cat.idle&&!cat.motion)continue;
   const overlap=propBrushesCat(p,to,to,cat);if(overlap)next.add(cat.ownerKey);
   if(!stable||!moved||previous.has(cat.ownerKey)||p.claimedBy===cat.ownerKey||p.node.dataset.lastStrike===cat.ownerKey||!propBrushesCat(p,from,to,cat))continue;
   cat.receiveDisturbance({id:p.id+'/brush/'+(++this.serial),kind:'Moving prop brush',source:p.id,x:to.x,y:to.y,intensity:.5},t);
  }p.bodyContacts=next;
 }
 strikeBall(id,owner,contact,direction,strength=1,allowRolling=false){const p=this.props.find(p=>p.id===id&&p.asset.id==='ball'&&!p.held&&!p.flight&&!p.carrier&&p.claimedBy===owner&&(!p.ballMotion||allowRolling)),cat=[...this.members].find(m=>m.ownerKey===owner),s=p&&cat&&propSurfaceFor(cat,p);if(!s)return false;const point=propPosition(p,s),rx=p.asset.width*p.scale/2,ry=p.asset.height*p.scale;
  if(Math.abs(contact.x-point.x)>rx||contact.y<point.y-ry||contact.y>point.y)return false;p.ballMotion={vx:direction*60*p.scale*Math.max(.1,Math.min(1,strength)),vy:0,fall:null};p.node.dataset.lastStrike=owner;p.node.dataset.strength=String(strength);p.node.dataset.contactFrame=String(CAT_ART.interactionContacts.bat.frame);return true;}
 touchMouse(id,owner,contact,pawScale){const p=this.props.find(p=>p.id===id&&mouseLikeToy(p.asset)&&!p.held&&!p.flight&&!p.carrier&&p.claimedBy===owner),cat=[...this.members].find(m=>m.ownerKey===owner),s=p&&cat&&propSurfaceFor(cat,p);if(!s)return false;
  const point=propPosition(p,s),left=Math.round((point.x-p.asset.width*p.scale/2)/p.scale)*p.scale,top=Math.round((point.y-p.asset.height*p.scale)/p.scale)*p.scale,half=pawScale/2,mirror=p.direction!==(p.asset.facing??-1);
  // Touch the actual opaque mouse cells, including edge contact at its ears.
  const hit=p.asset.pixels.some((row,y)=>row.some((colour,x)=>{if(!colour)return false;const px=left+(mirror?p.asset.width-1-x:x)*p.scale,py=top+y*p.scale;return contact.x+half>=px&&contact.x-half<=px+p.scale&&contact.y+half>=py&&contact.y-half<=py+p.scale;}));
  if(hit){if(window.pixelCatPropMotionV1&&(!p.moving||p.householdUntil!==undefined))p.ballMotion={vx:(Math.sign(point.x-contact.x)||cat.facing||1)*16*p.scale,fall:null};p.node.dataset.lastBat=owner;p.node.dataset.contactFrame=String(CAT_ART.interactionContacts.bat.frame);}return hit;
 }
 spawn(cat,assetId='toy_mouse',placement=null,temporary=false,nearby=temporary){
  if(!temporary&&!placement&&this.props.filter(p=>!p.homeOwner&&p.householdUntil===undefined).length>=8)return false;const asset=CAT_ART.dashboardProps?.find(p=>p.id===assetId);if(!asset)return false;
  if(temporary&&!placement){placement=window.pixelCatPropWorldV1?.spawnPlacement(cat,asset,this.props);if(!placement)return false;}
  const candidates=placement?[placement.surface]:(cat.surfaces||[]).filter(s=>!s.home&&!s.toyHomeOwner&&!s.narrow&&s.right-s.left>Math.max(cat.size+16*cat.scale,asset.width*(cat.worldScale||cat.scale)+24)&&s.top>=64&&s.top<(window.innerHeight||2000)-8&&s.el?.isConnected!==false);
  const near=nearby&&!placement?window.pixelCatHouseholdV1?.nearbySurface(cat,candidates):null;
  const surfaces=placement?candidates:nearby?(near?[near]:[]):candidates.filter(s=>cat.pathTo(s)&&cat.pathTo(cat.home,s));if(!surfaces.length)return false;
  const occupied=s=>this.props.filter(p=>p.surfaceEl===s.el&&p.surfaceSuffix===propSurfaceSuffix(s)).length,min=Math.min(...surfaces.map(occupied)),options=surfaces.filter(s=>occupied(s)===min),surface=options[Math.floor(Math.random()*options.length)];
  const node=document.createElement('canvas');node.width=asset.width;node.height=asset.height;node.style.cssText='position:absolute;image-rendering:pixelated;pointer-events:none';node.style.width=asset.width*(cat.worldScale||cat.scale)+'px';node.style.height=asset.height*(cat.worldScale||cat.scale)+'px';const c=node.getContext('2d');asset.pixels.forEach((r,y)=>r.forEach((v,x)=>{if(v){c.fillStyle=v;c.fillRect(x,y,1,1);}}));
  const u=placement?.u??(.12+Math.random()*.76),p={id:'prop-'+(++this.serial),asset,node,surfaceEl:surface.el,surfaceSuffix:propSurfaceSuffix(surface),scale:cat.worldScale||cat.scale,surfaceTree:surface.tree,geometryOwner:cat,homeOwner:placement?cat:null,u,low:Math.max(.04,u-.18),high:Math.min(.96,u+.18),direction:Math.random()<.5?-1:1,moving:(assetId==='toy_mouse'||asset.wanders)&&this.movingMice,mouseSeed:Math.floor(Math.random()*4294967296),cooldownUntil:0,claimedBy:null};if(asset.tailInk)window.pixelCatYarnTailV1?.attach(p);const visual=p.visual??node;visual.style.visibility='hidden';node.dataset.propId=p.id;node.dataset.origin=asset.origin;node.dataset.assetId=asset.id;if(asset.worn)node.dataset.toyCondition='pristine';if(placement?.x!==undefined)window.pixelCatPropMotionV1.place(p,surface,placement.x);this.props.push(p);this.layer.append(visual);const entry=propPosition(p,surface);if(temporary)p.lastPoint=entry;p.spawnAnchor={el:surface.el,level:window.pixelCatPropMotionV1?.key(surface),fraction:(entry.x-surface.left)/(surface.right-surface.left)};if(temporary){
   if(this.entryAt!==this.time){this.entryAt=this.time;this.entryCount=0;}
   p.entryDelay=Math.min(.34,this.entryCount++*.022);
   window.pixelCatPropWorldV1?.entry(cat,p,surface,entry);
  }if(asset.affordance==='scratch')window.pixelCatVerticalScratchV1?.bind(p,()=>this.members,this.root);else if(mouseLikeToy(asset)||assetId==='ball')window.pixelCatToyInvitationV1?.bind(p,this,(a,toy)=>a.observedToyPoint(toy,propSurfaceFor(a,toy)));this.enabled=true;if(!temporary||![...this.members].some(m=>m.config.dashboard_props))this.seeded=true;if(asset.affordance==='scratch')for(const m of this.members)m.invalidate?.();return p;
 }
 remove(prop){const i=this.props.indexOf(prop);if(i<0)return;prop.cancelHold?.();window.pixelCatInteractionsV1?.forgetProp?.(this.root,prop.id);window.pixelCatDepthV1?.removeProp(prop);(prop.visual??prop.node).remove();this.props.splice(i,1);}
 controls(t){
  if(t<(this.controlsAt||0))return;this.controlsAt=t+250;const count=this.props.length,claimed=this.props.filter(p=>p.claimedBy).length;
  for(const m of this.members){m.setAttribute('data-dashboard-props',String(count));const toggle=m.shadowRoot?.querySelector('[data-props-toggle]'),moving=m.shadowRoot?.querySelector('[data-props-moving]'),status=m.shadowRoot?.querySelector('.prop-scene-status');if(toggle)toggle.checked=this.enabled;if(moving)moving.checked=this.movingMice;if(status)status.textContent=count+' shared props; '+claimed+' being investigated';}
 }
 tick(t,cat){
  if(this.lastAt===t)return;
  window.pixelCatScrollOverlayV1?.mount(this.layer,this.root);
  const visible=[...this.members].filter(m=>!document.hidden&&m.active&&!m.suspended&&!m.stranded&&m.isConnected&&m.href===location.pathname),active=visible.filter(m=>!m.paused&&!m.layoutPaused);this.layer.style.visibility=this.enabled&&visible.length?'visible':'hidden';
  this.controls(t);
  const dt=this.lastAt===undefined?0:Math.min(100,Math.max(0,t-this.lastAt));this.lastAt=t;if(!this.enabled||!visible.length){for(const p of this.props){p.cancelHold?.();(p.visual??p.node).style.visibility='hidden';}return;}if(active.length)this.time+=dt;
  if(!this.seeded&&active.length){const c=active.find(a=>a.config.dashboard_props)?.config||{};
   const mice=c.toy_mice??Number(!active.some(a=>a.config.dashboard_props&&a.config.show_home!==false&&a.config.home_mouse!==false));
   for(const [id,count] of [['toy_mouse',mice],['ball',c.toy_balls??1]])for(let i=0;i<Math.min(6,Math.floor(count));i++)this.spawn(cat,id);this.seeded=true;
  }window.pixelCatHomeLifeV1?.seedMice(this,active);
  this.propSurfaces??=new Set();for(const surface of this.propSurfaces)surface.propPoints.length=0;this.propSurfaces.clear();
  for(const p of [...this.props]){
   if(window.pixelCatHouseholdV1?.retire(this,p,t,active)){this.remove(p);continue;}
   if(!this.props.includes(p))continue;
   if(p.householdFadeAt!==undefined)continue;
   if(p.held&&!active.length)p.cancelHold?.();
   if(window.pixelCatMouthV1?.carried?.(this,p,t,visible))continue;
   const usable=cat=>{
    const surface=cat&&propSurfaceFor(cat,p);
    if(!surface||surface.el?.isConnected===false)return null;
    const bounds=propBoundsOn(p,surface);
    return bounds.right>bounds.left?surface:null;
   };
   const visual=p.visual??p.node,previous=visible.includes(p.geometryOwner)?p.geometryOwner:visible[0];
   let source=previous,s=usable(source);
   if(!s){source=visible.find(cat=>(s=usable(cat)))||previous;}
   if(!s){
    if(p.householdUntil!==undefined){
     p.supportMissingAt??=this.time;
     // A Section can temporarily unmount its cards during layout recovery.
     if(this.time-p.supportMissingAt<350){visual.style.visibility='hidden';continue;}
    }
    s=window.pixelCatPropWorldV1?.recover(source,p);if(!s){this.remove(p);continue;}
   }
   p.supportMissingAt=undefined;p.geometryOwner=source;
   const b=propPosition(p,s),step=active.length?dt:0;
   visual.style.visibility='visible';
   const airborne=!!p.flight;
   if(!p.flight&&!p.held&&!p.ballMotion){if(s.tree&&p.moving){p.low=0;p.high=1;}advanceDashboardProp(p,step,b.span);}
   if(!p.held){
    const pile=p.flight?.reason==='spawn'?this.props.filter(q=>q!==p&&q.surfaceEl===s.el&&q.surfaceSuffix===p.surfaceSuffix&&!q.flight&&!q.held&&!q.carrier&&!q.ballMotion&&q.householdFadeAt===undefined).map(q=>({prop:q,x:propPosition(q,s).x,half:q.asset.width*q.scale/2})):[];
    s=window.pixelCatPropWorldV1?.step(source,p,s,step,b,pile,t)||s;
   }if(p.expired){this.remove(p);continue;}window.pixelCatDepthV1?.prop(this,p,s,true,source);window.pixelCatEffectsV1?.paintPost(p);paintDashboardProp(p);const point=propPosition(p,s),px=s.left+Math.round((point.x-s.left-p.asset.width*p.scale/2)/p.scale)*p.scale,py=s.top+Math.round((point.y-s.top-p.asset.height*p.scale)/p.scale)*p.scale;visual.style.transform=`translate(${px}px,${py}px)`;p.node.dataset.claimedBy=p.claimedBy||'';p.node.dataset.motion=p.held?'held':p.flight?'falling':p.ballMotion?'rolling':p.moving?(p.mouseMotion?.phase==='pause'?'paused':'moving'):'resting';p.node.dataset.phaseRemaining=String(Math.round(p.mouseMotion?.remaining||0));
   if(p.householdUntil!==undefined)p.lastPoint=point;
   if(p.visual)window.pixelCatYarnTailV1.paint(p,step,{placement:{surface:s,left:px,top:py}});
   window.pixelCatInteractionsV1?.propTick(this,p,s,b,point,active.length?dt:0,t,active);
   if(!p.flight&&!airborne&&!p.held)this.contact(p,s,b,point,t,active);
   for(const member of this.members){const own=propSurfaceFor(member,p);if(!own||p.ballMotion||p.flight||p.held)continue;this.propSurfaces.add(own);(own.propPoints||=[]).push({id:p.id,x:cellSnap(Math.max(own.min,Math.min(own.max,point.x-12*member.scale)),member.scale),weight:1.3,propId:p.id,label:p.asset.name});}
  }

 }
}
