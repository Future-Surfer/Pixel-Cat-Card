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
    session.frames[phase].pixels.forEach((row, y) => row.forEach((colour, x) => {
      if (!colour) return;
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, 1, 1);
    }));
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
    session.row.append(cat);
    paint(session);
  }

  function doorEdge(session) {
    const rect = session.canvas.getBoundingClientRect();
    return rect.left + rect.width / 2;
  }

  function threshold(cat, session) {
    const outside = Math.ceil(doorEdge(session) / cat.scale) * cat.scale;
    return {outside, inside: Math.max(cat.home.min, Math.min(cat.home.max, outside - cat.size))};
  }

  function cross(cat, session, entering, t) {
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
      const scale = Math.max(1, Math.min(2, host.worldScale || host.scale || 2));
      row.style.cssText = 'position:relative;margin-top:6px;border-bottom:1px solid #bbb;min-height:'+(24*scale+2)+'px';
      button.type = 'button';
      button.setAttribute('aria-label', 'Knock on the cat flap');
      button.title = 'Knock on the cat flap';
      button.style.cssText = 'position:absolute;right:3px;bottom:0;min-width:44px;min-height:44px;padding:0;border:0;background:none;display:grid;place-items:end center;cursor:pointer';
      canvas.width = frames.closed.width;
      canvas.height = frames.closed.height;
      canvas.style.cssText = 'image-rendering:pixelated;width:'+canvas.width*scale+'px;height:'+canvas.height*scale+'px';
      button.append(canvas);
      row.append(button);
      dock.after(row);
      const session = {row, button, canvas, frames, guests: new Set()};
      sessions.set(host, session);
      button.onclick = () => invite(host, session);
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
      return cat.flapGuest && sessions.get(cat.flapGuest.host)?.row;
    },

    surfaces(cat) {
      const host = cat.flapGuest?.host;
      if (!host?.home || host.config.shared_home_surfaces === false ||
          cat.surfaces.some(surface => surface.toyHomeOwner === host)) return;
      const {left, right, top, el, rectNode, rectSnapshot} = host.home;
      const floor = {left, right, top, el, rectNode, rectSnapshot};
      cat.surfaces.push({...floor, id:'flap-host:'+host.ownerKey, internal:true, label:'Host dock'});
    },

    tick(cat, t) {
      const guest = cat.flapGuest;
      if (!guest) return;
      const session = sessions.get(guest.host);
      if (!session) { cat.remove(); return true; }
      if (guest.phase === 'arriving') cross(cat, session, true, t);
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
        cat.layer.style.clipPath = 'inset(0 '+Math.max(0, window.innerWidth - doorEdge(session))+'px 0 0)';
      }
      return false;
    },
  };
})();
