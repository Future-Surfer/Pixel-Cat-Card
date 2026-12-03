const catAttentionClicks=new WeakMap();
window.pixelCatCardAttentionV1=function(event,{cardOwnerFor,clickDestination,attentionWinner,CAT_OWNERS}){
 if(!this.root||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
 let state=catAttentionClicks.get(event);
 if(!state){
  const path=event.composedPath();
  const interactive=path.some(el=>el.dataset?.pixelCatOverlay!==undefined||el.dataset?.catPost!==undefined||
   el.localName==='pixel-cat-home'||el.localName==='ha-more-info-dialog'||
   el.matches?.('button,a[href],input,textarea,select,[contenteditable="true"],[role="button"],[role="link"]'));
  state={path,card:interactive?null:path.find(el=>el.localName==='ha-card'||el.hasAttribute?.('data-cat-surface')),handled:new WeakSet()};
  catAttentionClicks.set(event,state);
 }
 if(!state.card||!state.path.includes(this.root)||state.handled.has(this.root))return;
 state.handled.add(this.root);
 if(this.blocked())return;
 const owner=cardOwnerFor(state.card);
 const candidates=[...CAT_OWNERS].filter(([cat,info])=>info.root===this.root&&cat.isConnected).map(([cat])=>cat);
 if(!candidates.length)candidates.push(this);
 const destinations=new Map();
 for(const cat of candidates){
  if(cat.active===false||cat.userHeld||cat.paused||cat.suspended||cat.config.click_attention===false)continue;
  const surfaces=cat.surfaces?.filter(s=>!s.home&&cardOwnerFor(s.el)===owner)||[];
  const destination=clickDestination(surfaces,event.clientX,event.clientY,cat.scale,s=>!!cat.pathTo(s)&&!!cat.pathTo(cat.home,s));
  if(destination)destinations.set(cat,destination);
 }
 const cat=attentionWinner([...destinations.keys()],event.clientX,event.clientY)||(candidates.length===1?candidates[0]:null);
 const destination=destinations.get(cat);if(!destination)return;
 cat.setAttribute('data-attention-source','card-click');cat.setAttribute('data-attention-target',destination.id);
 cat.requestVisit(destination.id,'interested',destination.point);
};
