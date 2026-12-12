(() => {
  const sessions = new WeakMap(), visits = new WeakMap(), guestsByView = new WeakMap();
  const activeLimit = 24, flapLimit = 8, queueLimit = 24;
  const setting = (value,fallback,min,max) => Number.isFinite(Number(value))&&value!==null&&value!==''
    ? Math.max(min,Math.min(max,Math.round(Number(value)))) : fallback;
  const hasRoom = session => session.guests.size<flapLimit && (guestsByView.get(session.root)||0)<activeLimit;
  const maxAutomatic = host => setting(host.config.flap_auto_max,4,1,4);
  let serial = 0;
  const approachHold = 320;
  const entrySpacing = 220;
  const svgNS = 'http://www.w3.org/2000/svg';
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paint(session) {
    const phases = [...session.guests].map(cat => cat.flapGuest.phase);
    const phase = session.studioCat?.flapGuest.studioStage?.door ?? (phases.some(p => p === 'entering' || p === 'exiting') ? 'open'
      : session.approaching ? 'ajar' : 'closed');
    if (session.row.dataset.catFlap === phase) return;
    session.row.dataset.catFlap = phase;
    const {canvas} = session;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const {pixels} = session.frames[phase];
    ctx.fillStyle = '#fff';
    pixels.forEach((row, y) => row.forEach((colour, x) => {
      if (!colour || (row[x - 1] && row[x + 1] && pixels[y - 1]?.[x] && pixels[y + 1]?.[x])) return;
      ctx.fillRect(x, y, 1, 1);
    }));
    session.outline.style.maskImage = 'url('+canvas.toDataURL()+')';
  }

  const clamp = value => Math.max(0,Math.min(1,value));

  function prepareDrawing(cat, session) {
    const guest = cat.flapGuest;
    const cover = document.createElement('div');
    cover.dataset.flapPaneProjection = '';
    cover.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none;visibility:hidden;opacity:.78';
    const sprite = document.createElementNS(svgNS,'svg');
    sprite.setAttribute('viewBox','0 0 24 24');
    sprite.style.cssText = 'position:absolute;overflow:visible;filter:blur(.85px) drop-shadow(0 0 1px #777)';
    const use = document.createElementNS(svgNS,'use');
    const drawing = cat.svg.firstElementChild;
    drawing.id = cat.localName+'-flap-pose-'+guest.serial;
    use.setAttribute('href','#'+drawing.id);
    sprite.append(use);
    cover.append(sprite);
    cat.layer.append(cover);
    guest.cover = cover;
    const draw = cat.draw;
    cat.draw = function(rows) {
      if (!guest.crossing) return draw.call(this,rows);
      if (guest.studioStage) {
        const stage=guest.studioStage;
        draw.call(this,stage.rows);
        renderCrossing(this,session,stage.rows,0,false,false,stage);
        return;
      }
      const raised = session.raised && guest.phase !== 'exiting';
      const approaching = guest.phase === 'arriving';
      const motion = this.motion;
      const p = approaching ? 0 : motion ? clamp((guest.time-motion.start)/(motion.duration||1)) : 1;
      const frames = window.pixelCatFlapTrialArtV1;
      const pose = raised && (p<.12?frames[0]:p<.43?frames[1]:p<.55?frames[2]:p<.58?frames[3]:p<.61?frames[4]:p<.65?frames[5]:null);
      const shown = pose?.rows || rows;
      if (raised && p>=.58 && guest.arrivalRoute) {
        this.facing = guest.arrivalRoute.direction;
        if (!motion) this.x = arrivalDestination(this,guest.arrivalRoute);
      }
      draw.call(this,shown);
      renderCrossing(this,session,shown,p,raised,approaching);
    };
  }

  function paneApproach(cat,session) {
    const {outside} = threshold(cat,session);
    return cat.flapGuest.arrivalRoute?.direction===1
      ? Math.floor(doorEdge(session)/cat.scale)*cat.scale-cat.size+5*cat.scale
      : outside-5*cat.scale;
  }

  // Native cells from Cat flap · open. The header steps out one cell at row four.
  const apertureCells = [[3,3,10,4],[3,4,11,14]];
  const rectPath = (left,top,right,bottom) => [[left,top],[right,top],[right,bottom],[left,bottom]];

  function clipToRect(points, [left,top,right,bottom]) {
    for (const [axis,bound,sign] of [[0,left,1],[0,right,-1],[1,top,1],[1,bottom,-1]]) {
      const polygon = points;
      points = [];
      for (let i=0;i<polygon.length;i++) {
        const from = polygon[i], to = polygon[(i+1)%polygon.length];
        const startsInside = (from[axis]-bound)*sign>=0;
        const endsInside = (to[axis]-bound)*sign>=0;
        if (startsInside) points.push(from);
        if (startsInside!==endsInside) {
          const u=(bound-from[axis])/(to[axis]-from[axis]);
          points.push(from.map((coordinate,j)=>coordinate+(to[j]-coordinate)*u));
        }
      }
    }
    return points;
  }

  function maskPath(polygons, x, y, scale=1) {
    const path = polygons.filter(points=>points.length>=3).map(points=>'M'+points.map(([px,py])=>
      ((px-x)/scale).toFixed(2)+' '+((py-y)/scale).toFixed(2)).join('L')+'Z').join('');
    return path ? `path(evenodd, "${path}")` : 'path("M0 0Z")';
  }

  function renderCrossing(cat, session, rows, progress, raised, approaching, stage) {
    const guest = cat.flapGuest, s = cat.scale, size = cat.size;
    const frame = session.outline.getBoundingClientRect();
    const plane = cat.layer.getBoundingClientRect();
    const door = frame.left+frame.width/2;
    const depth = clamp(progress/.43), ground = cat.home.top;
    const feet = rows.findLastIndex(row=>/[^.]/.test(row))+1;
    const scale = raised ? .8+.2*depth : 1;
    const width = size*scale;
    const step = cat.svg.getBoundingClientRect();
    let x = step.left, top = step.top;
    if (raised) {
      const drift = approaching ? 0 : clamp((progress-.55)/.45);
      const hop = raised && progress<.43 ? (1-depth)*8+Math.sin(Math.PI*depth)*13 : 0;
      const destination = guest.arrivalRoute ? arrivalDestination(cat,guest.arrivalRoute)
        : cat.motion?.x ?? cat.x;
      x = door-width/2 + (destination-(door-width/2))*drift;
      top = ground-hop-feet*s*scale;
      cat.svg.style.transformOrigin = 'top left';
      cat.svg.style.transform = `translate(${x}px,${top}px) scale(${scale})`;
    }
    const factor = width/size;
    const cellX=frame.width/session.canvas.width, cellY=frame.height/session.canvas.height;
    const opening=apertureCells.map(([l,t,r,b])=>[frame.left+l*cellX,frame.top+t*cellY,frame.left+r*cellX,frame.top+b*cellY]);
    const pane=session.paneCorners.map(node=>{
      const point=node.getBoundingClientRect();
      return [point.left,point.top];
    });
    const glass=opening.map(rect=>clipToRect(pane,rect));
    const grounded = stage ? stage.layer==='front' : raised && depth>=1;
    const rightward = stage ? guest.studioDirection===1 : guest.phase==='entering' && guest.arrivalRoute?.direction===1;
    const jamb = rightward ? opening.at(-1)[2] : opening[0][0];
    const foregroundLeft = rightward ? Math.max(x,jamb) : x;
    const foregroundRight = rightward ? x+width : Math.min(jamb,x+width);
    const foreground = !approaching && !raised && stage?.layer!=='behind' && foregroundRight>foregroundLeft
      ? [rectPath(foregroundLeft,top,foregroundRight,top+width)] : [];
    // Behind the jamb, only the uncovered part of the aperture is sharp.
    const sharp = approaching ? [] : [...foreground,...opening.map(rect=>rectPath(...rect)),...glass];
    cat.svg.style.clipPath = grounded ? '' : maskPath(sharp,x,top,factor);
    const frosted = !grounded && glass.some(points=>points.length>=3);
    guest.cover.style.visibility = frosted ? 'visible' : 'hidden';
    if (frosted) {
      guest.cover.style.left = (frame.left-plane.left)+'px';
      guest.cover.style.top = (frame.top-plane.top)+'px';
      guest.cover.style.width = frame.width+'px';
      guest.cover.style.height = frame.height+'px';
      guest.cover.style.clipPath = maskPath(glass,frame.left,frame.top);
      const sprite = guest.cover.firstElementChild;
      sprite.style.width = sprite.style.height = width+'px';
      sprite.style.left = (x-frame.left)+'px';
      sprite.style.top = (top-frame.top)+'px';
      sprite.style.color = cat.svg.style.color;
    }
    const sill=opening.at(-1)[3];
    const shadowOpacity = stage ? stage.layer==='behind'?0:1 : approaching ? 0 : raised
      ? depth<.5 ? 0 : clamp((top+feet*s*scale-sill)/Math.max(1,ground-sill)) : 1;
    guest.shadow = {edge:raised||grounded ? window.innerWidth : jamb,
      rightward:rightward&&!raised&&!grounded,x,top,scale:s*scale,opacity:shadowOpacity};
    if (raised && !approaching) cat.setAttribute('data-hop-contact',progress<.43?'airborne':progress<.55?'front-paws':progress<.58?'hind-paws':progress<.61?'turn':'side-on');
  }

  function studioTimeline(session) {
    const {stages}=session.studio;
    const first=stages[0];
    const gait=window.pixelCatFlapStudioTrialsV1.step.stages.slice(0,4);
    const hop=session.raised;
    const approach=[];
    let elapsed=0,contact=false;
    // The original walk advances one cell between consecutive poses and
    // two at the loop seam. The approach ends on the preceding gait pose.
    for (let cycle=4;cycle>0;cycle--) for (const [index,frame] of gait.entries()) {
      const x=first.x-5*cycle+index+(hop?2:0);
      const nose=Math.max(...frame.rows.map(row=>row.search(/[^.][.]*$/)));
      contact ||= !hop && x+nose>=4;
      elapsed+=cycle===1?130:105;
      approach.push({id:'approach-'+approach.length,rows:frame.rows,x,lift:first.lift,
        door:contact?'ajar':'closed',layer:contact?'crossing':'behind',until:elapsed});
    }
    const crossing=stages.map(frame=>({...frame,until:elapsed+frame.until}));
    if (hop) {
      // Spend part of the authored pre-push hold turning into its frontal
      // first pose. The front contact stays at the same floor coordinate.
      const turn=window.pixelCatFlapStudioTurnV1;
      const hold=Math.min(125,Math.floor(first.until/3));
      approach.push({...first,id:'approach-turn-1',rows:turn[0],until:elapsed+hold},
        {...first,id:'approach-turn-2',rows:turn[1],x:first.x-1,until:elapsed+2*hold});
    }
    return [...approach,...crossing];
  }

  function studioX(stage,cat,session,direction) {
    const centre=Math.round(doorEdge(session)/cat.scale)*cat.scale;
    return centre+(direction===1?stage.x:-stage.x-24)*cat.scale;
  }

  function playStudio(cat,session,t) {
    const guest=cat.flapGuest;
    if (!guest.studioDirection) {
      const last=session.studio.stages.at(-1);
      const route=arrivalRoutes(cat,session).filter(({direction})=>{
        const x=studioX(last,cat,session,direction);
        return x>=cat.home.min && x<=cat.home.max;
      }).find(({direction})=>direction===guest.arrivalRoute?.direction);
      if (!route) return false;
      guest.studioDirection=route.direction;
      guest.studioTime=0;
      guest.studioTimeline=studioTimeline(session);
      guest.phase='entering';
      guest.crossing=true;
      session.studioCat=cat;
    }
    const elapsed=guest.studioTime+=Math.min(80,Math.max(0,t-(guest.studioTick??t)));
    guest.studioTick=t;
    const stage=guest.studioTimeline.find(frame=>elapsed<frame.until);
    if (!stage) {
      guest.studioStage=null;
      guest.studioTimeline=null;
      session.studioCat=null;
      session.nextEntry=t+entrySpacing;
      cat.setAttribute('data-flap-studio-stage','complete');
      cat.deadline=t+1000;
      return false;
    }
    guest.studioStage=stage;
    cat.x=studioX(stage,cat,session,guest.studioDirection);
    cat.y=cat.home.top-stage.lift*cat.scale;
    cat.facing=guest.studioDirection;
    cat.layer.style.visibility='visible';
    cat.setAttribute('data-flap-studio-stage',stage.id);
    paint(session);
    cat.draw(stage.rows);
    return true;
  }

  function approach(cat, session, t, art) {
    const guest = cat.flapGuest;
    if (t < (session.nextEntry || 0) || session.studioCat || session.approaching && session.approaching !== cat) {
      cat.layer.style.visibility = 'hidden';
      return true;
    }
    if (!guest.cover) {
      prepareDrawing(cat,session);
      chooseArrival(cat,session,t);
    }
    if (session.studio) {
      if ([...session.guests].some(other=>other.flapGuest.phase==='exiting')) return true;
      if (playStudio(cat,session,t)) return true;
    }
    guest.crossing = true;
    if (!session.approaching && session.row.dataset.catFlap !== 'open' &&
        t >= (session.fallUntil || 0)) {
      session.approaching = cat;
      guest.pushAt = t + approachHold;
      paint(session);
    }
    if (session.approaching === cat && t < guest.pushAt) {
      cat.facing = session.raised ? -1 : (guest.arrivalRoute?.direction ?? -1);
      cat.x = session.raised ? threshold(cat,session).outside : paneApproach(cat,session);
      cat.y = cat.home.top;
      cat.layer.style.visibility = 'visible';
      cat.draw(session.raised ? window.pixelCatFlapTrialArtV1[0].rows : art.stand);
      return true;
    }
    session.approaching = null;
    session.nextEntry = t + entrySpacing;
    cross(cat, session, true, t, art);
    return false;
  }

  function invite(host, session) {
    if (reducedMotion() || !(host.active||session.live) || !hasRoom(session)) return false;
    guestsByView.set(session.root,(guestsByView.get(session.root)||0)+1);
    const cat = document.createElement('pixel-cat-home');
    const trait = () => Math.random();
    cat.flapGuest = {host, serial: ++serial, phase: 'arriving', name: window.pixelCatPolishV1.name()};
    cat.setAttribute('data-flap-guest', '');
    cat.setConfig({
      type: 'custom:pixel-cat-home',
      color: window.pixelCatPolishV1.colour(),
      temperament: {boldness: trait(), curiosity: trait(), sociability: trait(), patience: trait()},
      cell_size: host.worldScale,
      // The raised hop still needs reviewed front-on kitten contacts.
      life_stage: !session.raised && Math.random()>=.75 ? 'kitten' : 'adult',
      show_home: true, show_controls: false, include_bed: false, include_bowl: false,
      show_scratching_post: false, home_mouse: false, debug_labels: false,
      mood_behaviour: true, social_behaviour: true, interaction_behaviour: true,
    });
    session.guests.add(cat);
    session.dock.append(cat);
    paint(session);
    return true;
  }

  function visible(session) {
    const {host} = session;
    if (session.preview || document.hidden || !host.isConnected || host.blocked()) return false;
    const rect = session.outline.getBoundingClientRect();
    return rect.width>0 && rect.bottom>0 && rect.top<window.innerHeight &&
      rect.right>0 && rect.left<window.innerWidth;
  }

  function service(session) {
    const {host,visit} = session;
    if (location.pathname!==visit.path) {
      visit.path=location.pathname;
      visit.started=false;
      visit.remaining=0;
    }
    if (!session.live&&!session.pending&&!visit.remaining&&(visit.started||!host.config.flap_open_visitors)) return;
    if (!visible(session)) return;
    if (!visit.started) {
      visit.started=true;
      visit.remaining=setting(host.config.flap_open_visitors,0,0,4);
    }
    if (session.pending && invite(host,session)) session.pending--;
    else if (visit.remaining && session.guests.size<maxAutomatic(host) && invite(host,session)) visit.remaining--;
    if (session.live) window.pixelCatFlapV1.visit(host,performance.now(),250);
  }

  function doorEdge(session) {
    const rect = session.outline.getBoundingClientRect();
    return rect.left + rect.width / 2;
  }

  function threshold(cat, session) {
    const outside = Math.min(cat.home.max + cat.size, Math.ceil(doorEdge(session) / cat.scale) * cat.scale);
    return {outside, inside: Math.max(cat.home.min, Math.min(cat.home.max, outside - cat.size))};
  }

  function arrivalRoutes(cat, session) {
    const {host} = session, home = cat.home, s = cat.scale;
    const centre = doorEdge(session);
    const tree = window.pixelCatTreeV1?.geometry(host);
    const post = host.homePost;
    const furniture = tree ? tree.model.ropes.filter(rope => rope.bottom>=tree.model.height-4)
      .map(rope => [tree.x+rope.left*tree.s,tree.x+rope.right*tree.s]) : [];
    if (post?.offset != null && host.home) {
      const left = host.home.left-4+post.offset*post.scale;
      furniture.push([left,left+post.asset.width*post.scale]);
    }
    const start = centre-cat.size/2;
    return [-1,1].flatMap(direction=>{
      const x = direction===1 ? Math.floor(centre/s)*s : threshold(cat,session).inside;
      const left = Math.min(start,x), right = Math.max(start,x)+cat.size;
      if (x<home.min || x>home.max || direction===-1&&x+cat.size/2>=centre || furniture.some(([a,b])=>left<b && right>a)) return [];
      return [{direction,x}];
    });
  }

  const arrivalDestination = (cat,route) => Math.max(cat.home.min,Math.min(cat.home.max,route.x));

  function chooseArrival(cat, session, t) {
    const routes = arrivalRoutes(cat,session);
    const previous = t-(session.lastChoiceAt ?? -Infinity)<5000 ? session.lastChoice : null;
    const choices = routes.length===2 && previous?.count>=2
      ? routes.filter(route=>route.direction!==previous.direction) : routes;
    const route = choices[Math.floor(Math.random()*choices.length)];
    const direction = route?.direction ?? -1;
    session.lastChoiceAt = t;
    session.lastChoice = {direction,count:previous?.direction===direction?previous.count+1:1};
    cat.flapGuest.arrivalRoute = route;
    cat.setAttribute('data-flap-direction',direction===1?'right':'left');
  }

  function cross(cat, session, entering, t, art) {
    const {inside, outside} = threshold(cat, session);
    cat.flapGuest.phase = entering ? 'entering' : 'exiting';
    cat.flapGuest.crossing = true;
    cat.idle = null;
    cat.route = [];
    cat.command = cat.goal = null;
    cat.finishing = false;
    if (entering) {
      cat.x = session.raised ? outside : paneApproach(cat,session);
      cat.y = cat.home.top;
      cat.facing = session.raised ? -1 : (cat.flapGuest.arrivalRoute?.direction ?? -1);
      if (Math.random() < .12) {
        const floor = cat.surfaces.find(surface => surface.toyHomeOwner === session.host);
        if (floor && !floor.narrow) window.pixelCatHouseholdV1?.bringMouse(cat, floor, inside, t, art);
      }
    }
    cat.urgency = 'relaxed';
    cat.deadline = t + 2500;
    const landing = entering && !session.raised && cat.flapGuest.arrivalRoute
      ? arrivalDestination(cat,cat.flapGuest.arrivalRoute) : inside;
    cat.moveTo(entering ? landing : outside, cat.home.top, 0, 'walk', cat.home, t);
    paint(session);
  }

  window.pixelCatFlapV1 = {
    connectOnly(host,preview) {
      host.active=false;host.flapOnlyConnected=true;host.style.display='';
      host.home=null;host.support=null;host.layer=null;host.svg=null;
      host.removeAttribute('data-cat-id');
      host.ownerKey=host.config.cat_id || 'flap-only-'+(++serial);
      host.shadowRoot.innerHTML='<style>:host{display:block}ha-card{display:block;color:var(--primary-text-color,#222);padding:5px 12px}.dock{position:relative;min-height:48px}</style><ha-card><div class="dock"></div></ha-card>';
      this.mount(host,{only:true,preview});
    },

    mount(host,{only=false,preview=false}={}) {
      if ((!only&&(host.config.cat_flap !== true || host.config.show_home === false)) || sessions.has(host)) return;
      const frames = window.pixelCatFlapArtV1;
      const dock = host.shadowRoot.querySelector('.dock');
      if (!frames || !dock) return;
      const raised = host.config.cat_flap_trial === 'raised' && !!window.pixelCatFlapTrialArtV1;
      const studio=host.config.cat_flap_studio_trial===true && window.pixelCatFlapStudioTrialsV1?.[host.config.cat_flap_trial];
      const row = document.createElement('div');
      const button = document.createElement('button');
      const canvas = document.createElement('canvas');
      const outline = document.createElement('span');
      const panel = document.createElement('span');
      const style = document.createElement('style');
      style.textContent = `
        .flap-art {position:relative;display:block;pointer-events:none;perspective:72px}
        .flap-outline {position:absolute;inset:0;image-rendering:pixelated;background:currentColor;
          opacity:.42;mask-size:100% 100%}
        .flap-panel {position:absolute;left:21.43%;right:21.43%;top:18.75%;bottom:12.5%;
          box-sizing:border-box;overflow:hidden;
          box-shadow:inset 0 1px color-mix(in srgb,currentColor 65%,transparent),
            inset 0 0 0 1px color-mix(in srgb,currentColor 30%,transparent);
          background:linear-gradient(165deg,color-mix(in srgb,currentColor 7%,transparent),
            color-mix(in srgb,currentColor 21%,transparent));transform-origin:center top;
          clip-path:polygon(0 0,87.5% 0,100% 9.09%,100% 100%,0 100%);
          transition:transform 260ms cubic-bezier(.22,.66,.32,1),background-color 160ms}
        [data-cat-flap="open"] .flap-panel {transform:rotateX(76deg)}
        [data-cat-flap-studio][data-cat-flap="ajar"] .flap-panel {transform:rotateX(33deg)}
        .flap-art.raised {bottom:8px}
        .flap-art.raised::after {content:'';position:absolute;inset:auto -2px -2px;height:2px;background:currentColor;opacity:.24}
        @media(prefers-reduced-motion:reduce) {
          .flap-panel {transition:none}
        }
      `;
      const scale = Math.max(1, Math.min(2, host.worldScale || host.scale || 2));
      row.style.cssText = 'position:absolute;inset:0;pointer-events:none';
      if (studio) row.dataset.catFlapStudio='';
      button.type = 'button';
      button.setAttribute('aria-label', 'Invite a guest through the cat flap');
      button.title = 'Invite a guest through the cat flap';
      button.style.cssText = 'position:absolute;right:calc(var(--test-tree-width, 0px) + 3px);bottom:0;width:max(44px, '+24*scale+'px);max-width:100%;min-height:44px;margin:0;padding:0;border:0;background:none;display:grid;place-items:end center;cursor:pointer;pointer-events:auto';
      if(only){
        button.style.right='50%';button.style.transform='translateX(50%)';
        dock.style.minHeight=Math.max(48,frames.closed.height*scale+2)+'px';
      }
      canvas.width = frames.closed.width;
      canvas.height = frames.closed.height;
      const art = document.createElement('span');
      art.className = raised ? 'flap-art raised' : 'flap-art';
      art.style.cssText = 'max-width:100%;width:'+canvas.width*scale+'px;height:'+canvas.height*scale+'px';
      if (studio) art.style.bottom=studio.height*scale+'px';
      outline.className = 'flap-outline';
      panel.className = 'flap-panel';
      // Zero-area markers follow the exact CSS perspective, including mid-fall reversal.
      const paneCorners = [[0,0],[87.5,0],[100,9.09],[100,100],[0,100]].map(([x,y])=>{
        const marker=document.createElement('span');
        marker.style.cssText=`position:absolute;left:${x}%;top:${y}%;width:0;height:0`;
        panel.append(marker);
        return marker;
      });
      art.append(outline,panel);
      art.setAttribute('aria-hidden','true');
      button.append(art);
      row.append(style);
      row.append(button);
      dock.prepend(row);
      const visit = visits.get(host) || {path:location.pathname,started:false,remaining:0};
      visits.set(host,visit);
      const session = {host,root:host.root,dock,row,button,canvas,outline,paneCorners,raised,frames,visit,preview,studio,
        live:only&&!preview,guests:new Set(),visibleTime:0,pending:0};
      const feedback=document.createElement('span');
      feedback.setAttribute('role','status');
      feedback.style.cssText='position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden';
      row.append(feedback);
      sessions.set(host, session);
      button.onclick = event => {
        event.stopPropagation();
        if (preview) return;
        feedback.textContent='';
        if (reducedMotion()) {feedback.textContent='Visits are off while reduced motion is enabled.';return;}
        if (!session.pending && invite(host,session)) return;
        if(session.pending<queueLimit){session.pending++;feedback.textContent='Guest queued.';}
        else feedback.textContent='The visitor queue is full. Try again after a guest arrives.';
      };
      button.disabled=preview;
      if(!preview) session.timer=setInterval(()=>service(session),250);
      paint(session);
    },

    unmount(cat,reconfigure=false) {
      if (cat.flapGuest) {
        const session = sessions.get(cat.flapGuest.host);
        if (session?.guests.delete(cat)) {
          guestsByView.set(session.root,Math.max(0,(guestsByView.get(session.root)||0)-1));
          if (session.approaching === cat) session.approaching = null;
          if (session.studioCat === cat) session.studioCat = null;
          paint(session);
        }
        return;
      }
      const session = sessions.get(cat);
      if (!reconfigure) visits.delete(cat);
      if (!session) return;
      clearInterval(session.timer);
      for (const guest of [...session.guests]) guest.remove();
      sessions.delete(cat);
      session.button.onclick = null;
      session.guests.clear();
      session.row.remove();
    },

    dock(cat) {
      return cat.flapGuest && sessions.get(cat.flapGuest.host)?.dock;
    },

    surfaces(cat) {
      const host = cat.flapGuest?.host;
      if (!host || cat.surfaces.some(surface => surface.toyHomeOwner === host)) return;
      window.pixelCatHomeLifeV1?.toyFloor(cat, host, cat.home);
    },

    visit(host, t, gap) {
      const session = sessions.get(host);
      if (!session || gap <= 0 || gap > 1000 || reducedMotion()) return;
      // Check geometry only once per interval, without accruing time off screen.
      if (t < (session.checkAt || 0)) return;
      session.checkAt = t + 1000;
      const interval=setting(host.config.flap_auto_interval,session.live?0:null,0,120);
      if(interval===0 || session.pending || session.visit.remaining || !hasRoom(session) ||
         session.guests.size >= (interval===null?setting(host.config.flap_auto_max,1,1,4):maxAutomatic(host)) ||
         host.suspended || host.stranded || (!host.support&&!session.live) || !visible(session)) return;
      session.visibleTime += 1000;
      session.nextVisit ??= interval===null ? 900000 + Math.random()*900000 : interval*60000;
      if (session.visibleTime < session.nextVisit) return;
      session.visibleTime = 0;
      session.nextVisit = undefined;
      invite(host, session);
    },

    tick(cat, t, art) {
      const guest = cat.flapGuest;
      if (!guest) return;
      const session = sessions.get(guest.host);
      if (!session) { cat.remove(); return true; }
      guest.time = t;
      if (session.studioCat===cat && playStudio(cat,session,t)) return true;
      if (guest.phase === 'arriving' && approach(cat, session, t, art)) return true;
      if (guest.phase === 'entering' && !cat.motion) {
        guest.phase = 'visiting';
        guest.crossing = false;
        const minutes=setting(guest.host.config.flap_visit_minutes,null,1,30);
        guest.expires = t + (minutes===null ? 300000+Math.random()*300000 : minutes*60000);
        cat.svg.style.clipPath = '';
        guest.cover.style.visibility = 'hidden';
        guest.shadow = null;
        if (![...session.guests].some(other=>other.flapGuest.crossing && other.flapGuest.phase !== 'arriving')) session.fallUntil = t + 260;
        paint(session);
      }
      if (guest.phase === 'visiting' && t >= guest.expires && !cat.motion && !cat.userHeld && !cat.climb && !cat.mouthAction) {
        guest.phase = 'returning';
        guest.retryAt = 0;
      }
      if (guest.phase === 'returning' && !cat.motion && !cat.userHeld && !cat.climb) {
        const {inside} = threshold(cat, session);
        if (cat.support?.home && Math.abs(cat.x - inside) <= 2 * cat.scale) {
          if (!session.studioCat) cross(cat, session, false, t);
        }
        else if (!cat.route.length && t >= guest.retryAt) {
          cat.requestVisit('home::click', 'prompted', {id:'click', x:inside});
          guest.retryAt = t + 5000;
        }
      }
      if (guest.phase === 'exiting' && !cat.motion) {
        session.fallUntil = t + 260;
        cat.remove();
        return true;
      }
      return false;
    },
  };
})();
