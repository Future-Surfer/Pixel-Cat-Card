/* Fixed test furniture. Geometry is in native furniture cells; the pose planner
   still checks each landing and grip in the individual actor's scale. */
const testTree={
 width:62,height:70,
 platforms:[
  {id:'home:test-tree',label:'Cat tree · lower platform',left:20,right:61,top:39},
  {id:'home:test-tree:upper',label:'Cat tree · upper perch',left:1,right:44,top:5}
 ],
 ropes:[
  {left:30,right:36,top:43,bottom:67},
  {left:30,right:36,top:9,bottom:39}
 ],
 pivot:{x:52,y:43},length:11
};
// Prefer room between seated cats. Crowding never vetoes a drop.
const treeSeatBounds=new WeakMap();
function seatBounds(rows,scale,facing,x){
 let bounds=treeSeatBounds.get(rows);
 if(!bounds){
  let left=24,right=0;
  for(const row of rows)for(let i=0;i<row.length;i++)if(row[i]!=='.'){left=Math.min(left,i);right=Math.max(right,i+1);}
  bounds=[left,right];treeSeatBounds.set(rows,bounds);
 }
 const [left,right]=facing<0?[24-bounds[1],24-bounds[0]]:bounds;
 return [x+left*scale,x+right*scale];
}
window.pixelCatTreeV1={
 dropSpot(a,surface,wanted,art){
  const same=s=>s?.el===surface.el&&Math.abs(s.top-surface.top)<2;
  const seated=[],reserved=[];
  for(const [peer,entry] of a.social?.owners?.()||[]){
   if(peer===a||entry.root!==a.root||!peer.active||peer.stranded)continue;
   if(peer.userHeld){
    const drop=peer.dragState;
    if(drop?.phase==='fall'){
     const target=peer.surfaces?.find(s=>s.id===drop.targetId);
     if(same(target))reserved.push(seatBounds(art.sit,peer.scale,peer.facing,target.left+drop.offset));
    }
    continue;
   }
   if(!same(peer.support)||peer.motion||peer.climb||peer.social?.episode||!peer.drawnRows)continue;
   seated.push(peer);
   reserved.push(seatBounds(peer.drawnRows,peer.scale,peer.drawnFacing??peer.facing,peer.idle?.placement?.x??peer.x));
  }
  const clear=x=>{
   const [left,right]=seatBounds(art.sit,a.scale,a.facing,x);
   return left>=surface.left&&right<=surface.right&&
    reserved.every(([l,r])=>right<=l||left>=r)&&a.social?.clear?.(surface,x,seated)!==false;
  };
  const origin=Math.max(surface.min,Math.min(surface.max,wanted));
  if(clear(origin))return origin;
  for(let offset=a.scale;offset<=surface.max-surface.min+a.scale;offset+=a.scale){
   const left=Math.max(surface.min,origin-offset),right=Math.min(surface.max,origin+offset);
   if(clear(left))return left;
   if(clear(right))return right;
  }
  return origin;
 },
 mount(a){
  const dock=a.shadowRoot?.querySelector('.dock');
  if(!dock)return;
  const useTree=(a.config.post_type??(a.config.test_cat_tree===true?'tree':'post'))==='tree';
  const available=dock.clientWidth/(52+testTree.width),scale=a.worldScale||a.scale;
  const s=Math.min(scale,available);
  const fits=useTree&&window.pixelCatHomePostsV1.visible(a)&&s>=1;
  if(!fits){if(a.catTree){a.catTree.node.remove();delete a.catTree;}if(dock.style?.getPropertyValue('--test-tree-height')){dock.style.removeProperty('--test-tree-height');dock.style.removeProperty('--test-tree-width');}return;}
  if(a.catTree?.node.parentNode===dock&&a.catTree.scale===s)return;
  a.catTree?.node.remove();
  const model=String(a.config.tree_levels)==='1'?{...testTree,height:36,platforms:testTree.platforms.slice(0,1).map(p=>({...p,top:p.top-34})),ropes:testTree.ropes.slice(0,1).map(r=>({...r,top:r.top-34,bottom:r.bottom-34})),pivot:{...testTree.pivot,y:testTree.pivot.y-34}}:testTree;
  const node=document.createElement('div'),canvas=document.createElement('canvas'),toy=document.createElement('canvas');
  node.setAttribute('role','group');node.setAttribute('aria-label','Cat tree with hanging ball');
  node.style.cssText='position:absolute;bottom:0;right:0;pointer-events:none;width:'+model.width*s+'px;height:'+model.height*s+'px';
  canvas.width=model.width;canvas.height=model.height;
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';
  const c=canvas.getContext('2d');
  const paint=(x,y,w,h,colour)=>{c.fillStyle=colour;c.fillRect(x,y,w,h);};
  paint(9,model.height-3,52,2,'#ab7135');paint(11,model.height-1,48,1,'#754726');
  for(const r of model.ropes){
   paint(r.left,r.top,r.right-r.left,r.bottom-r.top,'#ad9969');
   paint(r.left+1,r.top,r.right-r.left-2,r.bottom-r.top,'#d7c490');
   for(let y=r.top+1;y<r.bottom;y+=3)paint(r.left+1,y,r.right-r.left-2,1,'#e5d6ab');
  }
  for(const p of model.platforms){
   paint(p.left,p.top,p.right-p.left,1,'#c58d4b');
   paint(p.left-1,p.top+1,p.right-p.left+2,3,'#ab7135');
   paint(p.left,p.top+4,p.right-p.left,1,'#754726');
  }
  toy.width=7;toy.height=15;toy.style.cssText='position:absolute;image-rendering:pixelated;transform-origin:50% 0;left:'+(model.pivot.x-3.5)*s+'px;top:'+model.pivot.y*s+'px;width:'+7*s+'px;height:'+15*s+'px';
  const b=toy.getContext('2d');b.fillStyle='#754726';b.fillRect(3,0,1,10);b.fillStyle='#ab7135';b.fillRect(1,10,5,4);b.fillStyle='#c58d4b';b.fillRect(2,9,3,4);
  const ropeHosts=model.ropes.map(r=>{
   const host=document.createElement('div');
   host.style.cssText='position:absolute;pointer-events:none;left:'+r.left*s+'px;top:'+r.top*s+'px;width:'+(r.right-r.left)*s+'px;height:'+(r.bottom-r.top)*s+'px';
   return host;
  });
  const ball=document.createElement('button');ball.type='button';ball.dataset.catTreeBall='';ball.setAttribute('aria-label','Sway the hanging ball');
  ball.style.cssText='position:absolute;pointer-events:auto;touch-action:manipulation;margin:0;padding:0;border:0;background:transparent;left:'+(model.pivot.x-12)*s+'px;top:'+(model.pivot.y+model.length-8)*s+'px;width:'+24*s+'px;height:'+24*s+'px';
  ball.onclick=event=>{event.stopPropagation();this.tap(a);};
  node.append(canvas,...ropeHosts,toy,ball);dock.append(node);dock.style.setProperty('--test-tree-height',(model.height+24)*s+'px');dock.style.setProperty('--test-tree-width',model.width*s+'px');
  a.catTree={node,canvas,toy,ropeHosts,scale:s,model,pass:new WeakMap(),clock:0,impulses:[]};
 },
 geometry(a,h=a.home){
  const tree=a.catTree;if(!tree||!h||tree.node.isConnected===false)return null;
  const model=tree.model||testTree;return {tree,model,s:tree.scale,x:h.right+4-model.width*tree.scale,y:h.top-model.height*tree.scale};
 },
 surfaces(a,owner=a){
  if(!owner.catTree)return;
  const own=owner===a,dock=own?a.home?.rectNode:owner.catTree.node.parentElement;
  if(!own&&!dock)return;
  const rect=own?a.home?.rectSnapshot:window.pixelCatSurfaceWorldV1.rect(a.root,dock);
  const g=own?this.geometry(a):this.geometry(owner,{right:rect.right-4,top:rect.bottom});
  if(!g)return;
  const {tree,s,x,y,model}=g,rectSnapshot=own?rect:{left:rect.left,top:rect.top,width:rect.width,height:rect.height};
  for(const [level,p] of model.platforms.entries()){
   const id=own?p.id:'guest-tree:'+owner.ownerKey+':'+(level+1);
   const label=own?p.label:(owner.config.name||'Cat')+' · '+p.label;
   a.surfaces.push({id,el:tree.node,rectNode:dock,rectSnapshot,left:x+p.left*s,right:x+p.right*s,top:y+p.top*s,label,source:'authored tree',tree:level+1,treeOwner:owner});
  }
 },
 face(a,level=1){
  const g=this.geometry(a),r=g?.model.ropes[level-1];if(!g||!r)return null;
  const {s,x,y}=g,centre=x+(r.left+r.right)*s/2;
  const rect={left:x+r.left*s,right:x+r.right*s,top:y+r.top*s,bottom:y+r.bottom*s};
  return {id:'home:test-tree:rope:'+level,rect,grips:{left:centre,right:centre,top:rect.top+2*s,bottom:rect.bottom-2*s},generation:0};
 },
 preferred(a,target,origin){
  if(!target?.tree||!a.catTree||(!origin?.home&&!origin?.tree)||Math.abs(target.tree-(origin.tree||0))!==1||a.ensureMood().random()>=.7)return null;
  return window.pixelCatCardClimbV1?.treeRoute(a,target,origin);
 },
 tap(a,t=performance.now()){
  const tree=a.catTree;if(!tree)return;
  this.impact(tree,.85);
  const g=this.geometry(a),ballX=g&&g.x+g.model.pivot.x*g.s,ballY=g&&g.y+(g.model.pivot.y+g.model.length)*g.s;
  for(const [cat,entry] of a.decisionLayer()?.owners?.()||[[a,{root:a.root}]]){
   if(entry.root!==a.root||!cat.active||cat.paused||cat.suspended||cat.layoutPaused||cat.stranded||cat.userHeld||cat.motion||cat.climb||cat.previewPose)continue;
   const idle=cat.idle;if(!idle)continue;
   const sleeping=idle.pose==='sleep'||cat.settling?.idle===idle;
   if(sleeping){
    if(cat.support?.el!==tree.node||!cat.support.tree)continue;
    window.pixelCatSettlingV1?.wake(cat,t);
    idle.poseUntil=t;cat.deadline=t+1500;
    continue;
   }
   if(!g||cat.command||cat.goal||cat.play||cat.social?.episode||cat.route?.length||t<(cat.nextTreeAttentionAt||0))continue;
   const x=cat.x+12*cat.scale,y=cat.y-12*cat.scale;
   if(Math.hypot(ballX-x,ballY-y)>45*g.s)continue;
   cat.nextTreeAttentionAt=t+2500;
   if(cat.ensureMood().random()>=.45)continue;
   cat.facing=ballX<x?-1:1;cat.previewPose='glance';cat.forcedIdleUntil=t+1100;cat.deadline=t+1400;idle.poseUntil=t;
  }
 },
 impact(tree,strength=1,direction=1,shake=true){
  if(!tree)return;
  tree.impulses.push({at:tree.clock,strength,direction,shake});
  if(tree.impulses.length>8)tree.impulses.shift();
 },
 land(a){if(a.support?.tree)this.impact((a.support.treeOwner||a).catTree,1,a.facing);},
 tick(a,t){
  const g=this.geometry(a);if(!g)return;
  const {tree,s,x,y}=g,raw=t-(tree.last??t);tree.last=t;
  if(a.paused||a.layoutPaused||a.suspended||a.stranded||raw>1000)return;
  tree.clock+=Math.max(0,Math.min(50,raw));
  const bx=x+g.model.pivot.x*s,by=y+(g.model.pivot.y+g.model.length)*s;
  for(const [cat,entry] of a.decisionLayer()?.owners?.()||[[a,{root:a.root}]]){
   if(entry.root!==a.root||!cat.active||cat.paused||cat.suspended||cat.userHeld||cat.layoutPaused)continue;
   const placement=cat.social?.frame?.placement,cx=(placement?.x??cat.x)+12*cat.scale,cy=(placement?.top??cat.y-24*cat.scale)+14*cat.scale;
   const old=tree.pass.get(cat),near=Math.abs(cx-bx)<9*s&&Math.abs(cy-by)<10*s;
   if(near&&!old?.near&&old&&Math.abs(cx-old.x)>.1&&(cat.motion||cat.climb))this.impact(tree,.55,Math.sign(cx-old.x),false);
   tree.pass.set(cat,{x:cx,near});
  }
  tree.impulses=tree.impulses.filter(i=>tree.clock-i.at<2400);
  let angle=0,shift=0;
  const shakeLimit=.3*s;
  for(const i of tree.impulses){
   const elapsed=(tree.clock-i.at)/1000;
   angle+=i.direction*14*i.strength*Math.exp(-1.85*elapsed)*Math.sin(11*elapsed);
   if(i.shake)shift+=i.direction*i.strength*shakeLimit*Math.exp(-14*elapsed)*Math.sin(34*elapsed);
  }
  const angleCss='rotate('+Math.max(-14,Math.min(14,angle)).toFixed(2)+'deg)',shiftCss=Math.max(-shakeLimit,Math.min(shakeLimit,shift)).toFixed(2)+'px';
  if(tree.toy.style.transform!==angleCss)tree.toy.style.transform=angleCss;
  // Shake both visual layers together without moving the measured support.
  if(tree.node.style.translate!==shiftCss)tree.node.style.translate=shiftCss;
 }
};
