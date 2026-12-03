// Keep a still cat on the home card while the system requests reduced motion.
(() => {
 const svgNamespace='http://www.w3.org/2000/svg';
 let preference;
 const stationaryLayers=new WeakMap();
 window.pixelCatReducedMotionV1={
  mount(actor,art){
   if(actor.config.show_home===false||!art.stand)return;
   const dock=actor.shadowRoot.querySelector('.dock');
   if(!dock||dock.querySelector('[data-reduced-motion-cat]'))return;
   const sprite=document.createElementNS(svgNamespace,'svg');
   sprite.setAttribute('data-reduced-motion-cat','');
   sprite.setAttribute('aria-hidden','true');
   const floor=art.stand.findLastIndex(row=>/[^.]/.test(row))+1;
   sprite.setAttribute('viewBox',`0 0 24 ${floor}`);
   sprite.setAttribute('width',24*actor.scale);
   sprite.setAttribute('height',floor*actor.scale);
   sprite.style.color=actor.config.color||'#222';
   sprite.innerHTML=art.stand.map((row,y)=>Array.from(row,(pixel,x)=>
    pixel==='.'?'':`<rect x="${x}" y="${y}" width="1" height="1" fill="currentColor"/>`).join('')).join('');
   const notice=document.createElement('p');
   notice.setAttribute('data-reduced-motion-notice','');
   notice.textContent='Reduce Motion is on. Your cat stays still. To restore animation, you can turn off Reduce Motion in your device’s accessibility settings.';
   const styles=document.createElement('style');
   styles.textContent=`
    [data-reduced-motion-cat]{display:none;position:absolute;bottom:0;right:0;z-index:1;max-width:100%;pointer-events:none;shape-rendering:crispEdges}
    [data-reduced-motion-notice]{display:none;margin:8px 0 0;font-size:.85em;line-height:1.45}
    @media (prefers-reduced-motion:reduce){[data-reduced-motion-cat],[data-reduced-motion-notice]{display:block}}
   `;
   dock.append(styles,sprite);
   dock.after(notice);
  },
  tick(actor,t,art){
   preference??=matchMedia('(prefers-reduced-motion: reduce)');
   if(!preference.matches){
    if(stationaryLayers.delete(actor)){
     actor.suspended=actor.blocked(t);
     actor.invalidate();
    }
    return false;
   }
   if(stationaryLayers.get(actor)!==actor.layer){
    stationaryLayers.set(actor,actor.layer);
    this.mount(actor,art);
    if(actor.userHeld)window.pixelCatDragV1?.restore(actor);
   }
   actor.suspended=true;
   if(actor.layer.style.visibility!=='hidden')actor.layer.style.visibility='hidden';
   if(window.pixelCatLayoutV1?.gate(actor,t))return true;
   actor.freezeClocks(t-(actor.lastTick??t));
   actor.lastTick=t;
   if(actor.needsMeasure)actor.measure();
   actor.propScene?.tick(t,actor);
   actor.status('Reduced motion');
   return true;
  },
 };
})();
