(() => {
  const sessions = new WeakMap();
  let serial = 0;
  const frostHold = 440;
  const entrySpacing = 220;
  const svgNS = 'http://www.w3.org/2000/svg';
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paint(session) {
    const phases = [...session.guests].map(cat => cat.flapGuest.phase);
    const phase = phases.some(p => p === 'entering' || p === 'exiting') ? 'open'
      : session.frostGuest ? 'ajar' : 'closed';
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

  function showThroughPanel(session, cat, art, t) {
    const rows = art.stand;
    const {outside} = threshold(cat, session);
    cat.x = outside;
    cat.y = cat.home.top;
    cat.facing = -1;
    cat.draw(rows);
    const points = rows.flatMap((row, y) => [...row].flatMap((pixel, x) =>
      pixel === '.' ? [] : [[23 - x, y]]));
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const left = Math.min(...xs), top = Math.min(...ys);
    const view = document.createElementNS(svgNS, 'svg');
    view.setAttribute('viewBox', [left, top, Math.max(...xs) - left + 1,
      Math.max(...ys) - top + 1].join(' '));
    view.style.color = cat.config.color;
    view.append(cat.svg.firstElementChild.cloneNode(true));
    session.frost.replaceChildren(view);
    session.frostGuest = cat;
    session.revealAt = t + frostHold;
    paint(session);
  }

  function approach(cat, session, t, art) {
    cat.layer.style.visibility = 'hidden';
    cat.flapGuest.crossing = true;
    if (session.frostGuest && session.frostGuest !== cat) return true;
    const doorOpen = session.row.dataset.catFlap === 'open';
    if (!doorOpen && !session.frostGuest) {
      showThroughPanel(session, cat, art, t);
      return true;
    }
    if (t < (session.frostGuest ? session.revealAt : session.nextEntry || 0)) return true;
    session.frostGuest = null;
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
      const panel = document.createElement('span');
      const frost = document.createElement('span');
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
        .flap-frost {position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity 100ms}
        [data-cat-flap="ajar"] .flap-frost {opacity:.78}
        .flap-frost svg {position:absolute;inset:auto 0 0;width:100%;height:92%;
          filter:blur(.85px) drop-shadow(0 0 1px color-mix(in srgb,var(--primary-text-color,#222) 75%,transparent))}
        @media(prefers-reduced-motion:reduce) {
          .flap-panel,.flap-frost {transition:none}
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
      art.className = 'flap-art';
      art.style.cssText = 'max-width:100%;width:'+canvas.width*scale+'px;height:'+canvas.height*scale+'px';
      outline.className = 'flap-outline';
      panel.className = 'flap-panel';
      frost.className = 'flap-frost';
      panel.append(frost);
      art.append(outline,panel);
      art.setAttribute('aria-hidden','true');
      button.append(art);
      row.append(style);
      row.append(button);
      dock.prepend(row);
      const session = {host, dock, row, button, canvas, outline, frost, frames, guests: new Set(), visibleTime: 0};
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
          if (session.frostGuest === cat) {
            session.frostGuest = null;
            session.frost.replaceChildren();
          }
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
      if (guest.phase === 'arriving' && approach(cat, session, t, art)) return true;
      if (guest.phase === 'entering' && !cat.motion) {
        guest.phase = 'visiting';
        guest.crossing = false;
        guest.expires = t + 300000 + Math.random() * 300000;
        cat.layer.style.clipPath = '';
        paint(session);
        if (session.row.dataset.catFlap === 'closed') session.frost.replaceChildren();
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
