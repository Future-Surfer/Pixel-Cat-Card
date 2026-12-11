(() => {
  const sessions = new WeakMap();
  let serial = 0;
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paint(session) {
    const phases = [...session.guests].map(cat => cat.flapGuest.phase);
    const phase = phases.some(p => p === 'entering' || p === 'exiting') ? 'open'
      : phases.includes('arriving') ? 'ajar' : 'closed';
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
      cat.x = outside;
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
      const row = document.createElement('div');
      const button = document.createElement('button');
      const canvas = document.createElement('canvas');
      const outline = document.createElement('span');
      const scale = Math.max(1, Math.min(2, host.worldScale || host.scale || 2));
      row.style.cssText = 'position:absolute;inset:0;pointer-events:none';
      button.type = 'button';
      button.setAttribute('aria-label', 'Invite a guest through the cat flap');
      button.title = 'Invite a guest through the cat flap';
      button.style.cssText = 'position:absolute;right:calc(var(--test-tree-width, 0px) + 3px);bottom:0;width:max(44px, '+24*scale+'px);max-width:100%;min-height:44px;margin:0;padding:0;border:0;background:none;display:grid;place-items:end center;cursor:pointer;pointer-events:auto';
      canvas.width = frames.closed.width;
      canvas.height = frames.closed.height;
      outline.style.cssText = 'display:block;image-rendering:pixelated;background:currentColor;opacity:.46;mask-size:100% 100%;pointer-events:none;max-width:100%;width:'+canvas.width*scale+'px;height:'+canvas.height*scale+'px';
      button.append(outline);
      row.append(button);
      dock.prepend(row);
      const session = {host, dock, row, button, canvas, outline, frames, guests: new Set(), visibleTime: 0};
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
        if (session?.guests.delete(cat)) paint(session);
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
      if (guest.phase === 'arriving') cross(cat, session, true, t, art);
      if (guest.phase === 'entering' && !cat.motion) {
        guest.phase = 'visiting';
        guest.crossing = false;
        guest.expires = t + 300000 + Math.random() * 300000;
        cat.layer.style.clipPath = '';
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
      if (guest.phase === 'exiting' && !cat.motion) { cat.remove(); return true; }
      if (guest.phase === 'entering' || guest.phase === 'exiting') {
        const right = cat.layer.getBoundingClientRect().right;
        cat.layer.style.clipPath = 'inset(0 '+Math.max(0, right - doorEdge(session))+'px 0 0)';
      }
      return false;
    },
  };
})();
