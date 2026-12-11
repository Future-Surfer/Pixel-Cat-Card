(() => {
  const sessions = new WeakMap();
  let serial = 0;
  const approachHold = 320;
  const entrySpacing = 220;
  const svgNS = 'http://www.w3.org/2000/svg';
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paint(session) {
    const phases = [...session.guests].map(cat => cat.flapGuest.phase);
    const phase = phases.some(p => p === 'entering' || p === 'exiting') ? 'open'
      : session.approaching ? 'ajar' : 'closed';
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
      const raised = session.raised && guest.phase !== 'exiting';
      const approaching = guest.phase === 'arriving';
      const motion = this.motion;
      const p = approaching ? 0 : motion ? clamp((guest.time-motion.start)/(motion.duration||1)) : 1;
      const frames = window.pixelCatFlapTrialArtV1;
      const pose = raised && (p<.12?frames[0]:p<.43?frames[1]:p<.55?frames[2]:p<.58?frames[3]:p<.61?frames[4]:p<.65?frames[5]:null);
      const shown = pose?.rows || rows;
      draw.call(this,shown);
      renderCrossing(this,session,shown,p,raised,approaching);
    };
  }

  const paneApproach = (cat,session) => threshold(cat,session).outside - 5*cat.scale;

  function renderCrossing(cat, session, rows, progress, raised, approaching) {
    const guest = cat.flapGuest, s = cat.scale, size = cat.size;
    const frame = session.outline.getBoundingClientRect();
    const pane = session.panel.getBoundingClientRect();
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
      x = door-width/2 + ((cat.motion?.x ?? door-width/2)-(door-width/2))*drift;
      top = ground-hop-feet*s*scale;
      cat.svg.style.transformOrigin = 'top left';
      cat.svg.style.transform = `translate(${x}px,${top}px) scale(${scale})`;
    }
    const edge = guest.phase==='entering' ? door-5*s*(1-clamp(progress/.27)) : door;
    const near = approaching ? 0 : raised ? clamp((progress-.05)/.38) : clamp((edge-x)/width);
    const firstInk = raised && near>0 ? rows.findIndex(row=>/[^.]/.test(row))/24 : 0;
    const revealed = firstInk+(1-firstInk)*near;
    const cut = raised ? top+width*revealed : edge;
    const hidden = approaching ? 'inset(0 100% 0 0)' : raised
      ? `inset(0 0 ${(1-revealed)*100}% 0)` : `inset(0 ${(1-near)*100}% 0 0)`;
    cat.svg.style.clipPath = hidden;
    const left = Math.max(pane.left,frame.left,raised||approaching ? -Infinity : cut);
    const right = Math.min(pane.right,frame.right);
    const upper = Math.max(pane.top,frame.top,raised&&!approaching ? cut : -Infinity);
    const bottom = Math.min(pane.bottom,frame.bottom);
    const visible = right>left && bottom>upper && near<1;
    guest.cover.style.visibility = visible ? 'visible' : 'hidden';
    if (visible) {
      guest.cover.style.left = (left-plane.left)+'px';
      guest.cover.style.top = (upper-plane.top)+'px';
      guest.cover.style.width = (right-left)+'px';
      guest.cover.style.height = (bottom-upper)+'px';
      const sprite = guest.cover.firstElementChild;
      sprite.style.width = sprite.style.height = width+'px';
      sprite.style.left = (x-left)+'px';
      sprite.style.top = (top-upper)+'px';
      sprite.style.color = cat.svg.style.color;
    }
    // A floor projection has its own receiver and aperture edge.
    const shadowEdge = approaching ? 0 : raised ? x+width*near : edge;
    guest.shadow = {edge:shadowEdge,x,top,scale:s*scale,ground};
    if (raised && !approaching) cat.setAttribute('data-hop-contact',progress<.43?'airborne':progress<.55?'front-paws':progress<.58?'hind-paws':progress<.61?'turn':'side-on');
  }

  function approach(cat, session, t, art) {
    const guest = cat.flapGuest;
    if (t < (session.nextEntry || 0) || session.approaching && session.approaching !== cat) {
      cat.layer.style.visibility = 'hidden';
      return true;
    }
    if (!guest.cover) prepareDrawing(cat,session);
    guest.crossing = true;
    if (!session.approaching && session.row.dataset.catFlap !== 'open' &&
        t >= (session.fallUntil || 0)) {
      session.approaching = cat;
      guest.pushAt = t + approachHold;
      paint(session);
    }
    if (session.approaching === cat && t < guest.pushAt) {
      cat.facing = -1;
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
    if (reducedMotion() || !host.active) return;
    const cat = document.createElement('pixel-cat-home');
    const trait = () => Math.random();
    cat.flapGuest = {host, serial: ++serial, phase: 'arriving'};
    cat.setAttribute('data-flap-guest', '');
    cat.setConfig({
      type: 'custom:pixel-cat-home',
      color: window.pixelCatPolishV1.colour(),
      temperament: {boldness: trait(), curiosity: trait(), sociability: trait(), patience: trait()},
      cell_size: host.worldScale,
      show_home: true, show_controls: false, include_bed: false, include_bowl: false,
      show_scratching_post: false, home_mouse: false, debug_labels: false,
      mood_behaviour: true, social_behaviour: true, interaction_behaviour: true,
    });
    session.guests.add(cat);
    session.dock.append(cat);
    paint(session);
  }

  function doorEdge(session) {
    const rect = session.outline.getBoundingClientRect();
    return rect.left + rect.width / 2;
  }

  function threshold(cat, session) {
    const outside = Math.min(cat.home.max + cat.size, Math.ceil(doorEdge(session) / cat.scale) * cat.scale);
    return {outside, inside: Math.max(cat.home.min, Math.min(cat.home.max, outside - cat.size))};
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
      cat.facing = -1;
      if (Math.random() < .12) {
        const floor = cat.surfaces.find(surface => surface.toyHomeOwner === session.host);
        if (floor && !floor.narrow) window.pixelCatHouseholdV1?.bringMouse(cat, floor, inside, t, art);
      }
    }
    cat.urgency = 'relaxed';
    cat.deadline = t + 2500;
    cat.moveTo(entering ? inside : outside, cat.home.top, 0, 'walk', cat.home, t);
    paint(session);
  }

  window.pixelCatFlapV1 = {
    mount(host) {
      if (host.config.cat_flap !== true || host.config.show_home === false || sessions.has(host)) return;
      const frames = window.pixelCatFlapArtV1;
      const dock = host.shadowRoot.querySelector('.dock');
      if (!frames || !dock) return;
      const raised = host.config.cat_flap_trial === 'raised' && !!window.pixelCatFlapTrialArtV1;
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
        .flap-panel {position:absolute;left:21.43%;right:21.43%;top:20%;bottom:13.33%;
          box-sizing:border-box;overflow:hidden;border:1px solid color-mix(in srgb,currentColor 30%,transparent);
          border-top-color:color-mix(in srgb,currentColor 65%,transparent);border-radius:2px 2px 1px 1px;
          background:linear-gradient(165deg,color-mix(in srgb,currentColor 7%,transparent),
            color-mix(in srgb,currentColor 21%,transparent));transform-origin:center top;
          transition:transform 260ms cubic-bezier(.22,.66,.32,1),background-color 160ms}
        [data-cat-flap="open"] .flap-panel {transform:rotateX(76deg)}
        .flap-art.raised {bottom:8px}
        .flap-art.raised::after {content:'';position:absolute;inset:auto -2px -2px;height:2px;background:currentColor;opacity:.24}
        @media(prefers-reduced-motion:reduce) {
          .flap-panel {transition:none}
        }
      `;
      const scale = Math.max(1, Math.min(2, host.worldScale || host.scale || 2));
      row.style.cssText = 'position:absolute;inset:0;pointer-events:none';
      button.type = 'button';
      button.setAttribute('aria-label', 'Invite a guest through the cat flap');
      button.title = 'Invite a guest through the cat flap';
      button.style.cssText = 'position:absolute;right:calc(var(--test-tree-width, 0px) + 3px);bottom:0;width:max(44px, '+24*scale+'px);max-width:100%;min-height:44px;margin:0;padding:0;border:0;background:none;display:grid;place-items:end center;cursor:pointer;pointer-events:auto';
      canvas.width = frames.closed.width;
      canvas.height = frames.closed.height;
      const art = document.createElement('span');
      art.className = raised ? 'flap-art raised' : 'flap-art';
      art.style.cssText = 'max-width:100%;width:'+canvas.width*scale+'px;height:'+canvas.height*scale+'px';
      outline.className = 'flap-outline';
      panel.className = 'flap-panel';
      art.append(outline,panel);
      art.setAttribute('aria-hidden','true');
      button.append(art);
      row.append(style);
      row.append(button);
      dock.prepend(row);
      const session = {host, dock, row, button, canvas, outline, panel, raised, frames, guests: new Set(), visibleTime: 0};
      sessions.set(host, session);
      button.onclick = event => {
        event.stopPropagation();
        invite(host, session);
      };
      paint(session);
    },

    unmount(cat) {
      if (cat.flapGuest) {
        const session = sessions.get(cat.flapGuest.host);
        if (session?.guests.delete(cat)) {
          if (session.approaching === cat) session.approaching = null;
          paint(session);
        }
        return;
      }
      const session = sessions.get(cat);
      if (!session) return;
      sessions.delete(cat);
      session.button.onclick = null;
      for (const guest of session.guests) guest.remove();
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
      if (session.guests.size || document.hidden || host.suspended || host.stranded || !host.support || host.blocked(t)) return;
      const rect = session.outline.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight || rect.right <= 0 || rect.left >= window.innerWidth) return;
      session.visibleTime += 1000;
      session.nextVisit ??= 900000 + Math.random() * 900000;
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
      if (guest.phase === 'arriving' && approach(cat, session, t, art)) return true;
      if (guest.phase === 'entering' && !cat.motion) {
        guest.phase = 'visiting';
        guest.crossing = false;
        guest.expires = t + 300000 + Math.random() * 300000;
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
        if (cat.support?.home && Math.abs(cat.x - inside) <= 2 * cat.scale) cross(cat, session, false, t);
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
