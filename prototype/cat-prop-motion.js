// A prop's x is its centre and y is the bottom of its painted footprint.
window.pixelCatPropMotionV1 = {
  flightLimit: 60,
  gravity(prop) { return (prop.asset.flutter ? 44 : 400) * prop.scale; },
  fits(prop, surface, x) {
    const radius = prop.asset.width * prop.scale / 2;
    return surface.el?.isConnected !== false && x >= surface.left + radius && x <= surface.right - radius;
  },
  key(surface) { return surface.id.slice(surface.id.lastIndexOf(':') + 1); },
  bind(prop, surface) {
    prop.surfaceEl = surface.el;
    prop.surfaceSuffix = surface.id.slice(surface.id.indexOf(':'));
    prop.surfaceTree = surface.tree;
  },
  place(prop, surface, x) {
    const pad = Math.max(prop.asset.width * prop.scale / 2, prop.asset.rolls || prop.asset.id === 'ball' ? 0 : 4 * prop.scale);
    const span = Math.max(1, surface.right - surface.left - 2 * pad);
    this.bind(prop, surface);
    prop.u = Math.max(0, Math.min(1, (x - surface.left - pad) / span));
    prop.low = Math.max(0, prop.u - .18);
    prop.high = Math.min(1, prop.u + .18);
    prop.contactGeometry = null;
  },
  launch(prop, surface, point, vx = 0, vy = 0, reason = 'drop') {
    this.bind(prop, surface);
    const serial = prop.launchSerial = (prop.launchSerial ?? 0) + 1;
    prop.flight = {x: point.x, y: point.y, vx, vy, age: 0, left: surface.left, top: surface.top, reason, serial};
    if (reason === 'throw') prop.throwId = prop.id + ':' + ((prop.throws = (prop.throws || 0) + 1));
    prop.node.dataset.launch = reason;
    if (prop.asset.bounce || prop.asset.id === 'ball') prop.node.dataset.bounces = '0';
  },
  crossing(prop, motion, top, step) {
    const g = this.gravity(prop);
    const discriminant = motion.vy ** 2 + 2 * g * (top - motion.y);
    if (discriminant < 0) return;
    const seconds = (-motion.vy + Math.sqrt(discriminant)) / g;
    if (seconds < 0 || seconds > step) return;
    return {seconds, x: motion.x + motion.vx * seconds};
  },
  step(prop, anchor, activeMs, surfaces, toys = []) {
    const f = prop.flight;
    f.x += anchor.left - f.left;
    f.y += anchor.top - f.top;
    f.left = anchor.left;
    f.top = anchor.top;
    let remaining = Math.max(0, Math.min(100, activeMs)) / 1000;
    if (f.delay) {
      const wait = Math.min(f.delay, remaining);
      f.delay -= wait;
      remaining -= wait;
    }
    // A pop starts just above a checked placement. Crossing another card’s
    // geometry must not redirect that placement to an unrelated support.
    const landingSurfaces = f.reason === 'spawn' || f.reason === 'return' ? [anchor] : surfaces;
    const limit = this.flightLimit;
    while (remaining > 0 && f.age < limit) {
      const dt = Math.min(remaining, 1 / 60);
      remaining -= dt;
      if (prop.asset.flutter) this.flutter(prop, anchor, f, dt);
      let landing;
      for (const surface of landingSurfaces) {
        if (!f.rebounds && (f.reason === 'bop' || f.reason === 'walk-off') && surface.top <= anchor.top + .01) continue;
        const hit = this.crossing(prop, f, surface.top, dt);
        if (hit && this.fits(prop, surface, hit.x) && (!landing || hit.seconds < landing.seconds)) {
          landing = {...hit, surface};
        }
      }
      if (!f.slid && f.reason === 'spawn') {
        let stack;
        for (const pile of toys) {
          const top = anchor.top - pile.prop.asset.height * pile.prop.scale;
          const hit = this.crossing(prop, f, top, dt);
          const contact = hit && Math.abs(hit.x - pile.x) < pile.half + prop.asset.width * prop.scale / 2;
          if (contact && (!landing || hit.seconds <= landing.seconds) && (!stack || hit.seconds < stack.seconds)) {
            stack = {...hit, top, pile};
          }
        }
        if (stack) {
          const {pile, x, top} = stack, radius = prop.asset.width * prop.scale / 2;
          const left = pile.x - pile.half - radius, right = pile.x + pile.half + radius;
          const edge = (x < pile.x ? [left, right] : [right, left]).find(next => this.fits(prop, anchor, next));
          if (edge !== undefined) {
            const seconds = Math.sqrt(2 * (anchor.top - top) / this.gravity(prop));
            Object.assign(f, {x, y: top, vx: (edge - x) / seconds, vy: 0, slid: true});
            prop.node.dataset.pileContact = pile.prop.id;
            continue;
          }
        }
      }
      if (landing) {
        this.place(prop, landing.surface, landing.x);
        const impact = f.vy + this.gravity(prop) * landing.seconds;
        f.impact ??= {x:landing.x, y:landing.surface.top, surface:landing.surface, speed:impact};
        const rebound = impact * (prop.asset.bounce ?? (prop.asset.id === 'ball' ? .39 : 0));
        if (rebound > 18 * prop.scale) {
          const surface = landing.surface;
          Object.assign(f, {x:landing.x,y:surface.top,vx:f.vx*.75,vy:-rebound,left:surface.left,top:surface.top,rebounds:(f.rebounds||0)+1});
          prop.node.dataset.bounces = String(f.rebounds);
          return surface;
        }
        prop.flight = null;
        if (prop.ballMotion) {
          prop.ballMotion.vx = f.vx * .55;
        } else if (Math.abs(f.vx) > 12 * prop.scale && f.reason === 'throw') {
          prop.ballMotion = {vx: f.vx * .25, fall: null};
        }
        prop.node.dataset.lastLanding = landing.surface.id;
        if (f.reason === 'walk-off') prop.mouseMotion = {phase: 'pause', remaining: 600, turn: false};
        return landing.surface;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt + .5 * this.gravity(prop) * dt * dt;
      f.vy += this.gravity(prop) * dt;
      f.age += dt;
    }
    return anchor;
  },
  flutter(prop, anchor, flight, dt) {
    const sway = Math.sin(flight.age * 10 + .7);
    const steer = sway * 37 * prop.scale;
    flight.vx += (steer - flight.vx) * (1 - Math.exp(-dt * 15));
    flight.vy = Math.min((13 + 8 * (1 - Math.abs(sway))) * prop.scale, flight.vy * Math.exp(-dt * (flight.vy < 0 ? 3 : 1.1)));
    if (flight.reason === 'spawn' || flight.reason === 'return') {
      const half = prop.asset.width * prop.scale / 2;
      flight.vx = Math.max((anchor.left + half - flight.x) / dt,
        Math.min((anchor.right - half - flight.x) / dt, flight.vx));
    }
  },
  lowerSupport(prop, surface, x, vx, surfaces, sameTree = false) {
    return surfaces.find(candidate => {
      const dy = candidate.top - surface.top;
      return dy > 2 * prop.scale && dy <= 110 * prop.scale &&
        (!sameTree || candidate.treeOwner === surface.treeOwner || candidate.toyHomeOwner === surface.treeOwner) &&
        this.fits(prop, candidate, x + vx * Math.sqrt(2 * dy / this.gravity(prop)));
    });
  },
  roll(prop, surface, dt, surfaces) {
    const motion = prop.ballMotion, step = Math.max(0, Math.min(100, dt)) / 1000;
    const radius = prop.asset.width * prop.scale / 2;
    const pad = Math.max(radius, prop.asset.rolls || prop.asset.id === 'ball' ? 0 : 4 * prop.scale);
    const left = surface.left + pad, right = surface.right - pad;
    const oldX = left + (right - left) * prop.u;
    const sign = Math.sign(motion.vx), friction = 60 * prop.scale;
    const elapsed = Math.min(step, Math.abs(motion.vx) / friction);
    const x = oldX + motion.vx * elapsed - .5 * sign * friction * elapsed ** 2;
    motion.vx -= sign * friction * elapsed;
    prop.spin = (prop.spin || 0) + (x - oldX) / radius;
    if (x < left || x > right) {
      const edge = sign < 0 ? left : right;
      if (this.lowerSupport(prop, surface, edge, motion.vx, surfaces)) {
        this.launch(prop, surface, {x: edge, y: surface.top}, motion.vx, 0, 'bop');
        prop.node.dataset.lastDrop = surface.id;
        return;
      }
      motion.vx *= -.35;
    }
    prop.u = Math.max(0, Math.min(1, (x - left) / Math.max(1, right - left)));
    if (Math.abs(motion.vx) < prop.scale) prop.ballMotion = null;
  }
};
