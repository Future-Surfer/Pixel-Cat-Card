const propPhysicsSurfaces = new WeakMap();
window.pixelCatPropWorldV1 = {
  surfaces(cat) {
    const source = cat.surfaces;
    if (!source) return [];
    let surfaces = propPhysicsSurfaces.get(source);
    if (!surfaces) {
      surfaces = source.filter(s => !s.home && !s.bed && !s.foodOwner && !s.iglooRoof &&
        (!s.internal || s.toyHomeOwner)).sort((a, b) => a.top - b.top);
      propPhysicsSurfaces.set(source, surfaces);
    }
    return surfaces;
  },
  spawnPlacement(cat, asset, props) {
    const scale = cat.worldScale || cat.scale;
    const pad = Math.max(4, asset.width / 2) * scale;
    const card = cat.shadowRoot?.querySelector('ha-card');
    const candidates = this.surfaces(cat).filter(s => !s.narrow && !s.candidate &&
      (s.toyHomeOwner || s.el !== card && s.el !== cat) &&
      s.el?.isConnected !== false && s.top >= (asset.flutter ? 23 : 8) * scale + asset.height * scale &&
      s.top < (window.innerHeight || 2000) - 8 &&
      Math.min(s.right, window.innerWidth || Infinity) - Math.max(s.left, 0) > 2 * pad);
    const count = surface => props.filter(p => p.householdUntil !== undefined && p.householdFadeAt === undefined &&
      p.surfaceEl === surface.el && p.surfaceSuffix === surface.id.slice(surface.id.indexOf(':'))).length;
    const home = candidates.find(s => s.toyHomeOwner === cat);
    const homePoint = home && this.spawnPoint(home, pad, scale);
    if (homePoint && count(home) < 2) return homePoint;
    const nearby = window.pixelCatHouseholdV1.nearbySurfaces(cat, candidates, true);
    let placement = homePoint, bestCount = homePoint ? count(home) : Infinity;
    for (const surface of nearby) {
      const occupied = count(surface);
      if (occupied >= bestCount) continue;
      const point = this.spawnPoint(surface, pad, scale);
      if (point) {
        placement = point;
        bestCount = occupied;
        if (occupied === 0) break;
      }
    }
    return placement;
  },
  spawnPoint(surface, pad, scale) {
    const left = Math.max(surface.left, 0) + pad;
    const right = Math.min(surface.right, window.innerWidth || Infinity) - pad;
    if (right < left) return;
    const owner = surface.toyHomeOwner;
    if (!owner) return {surface, x: left + (right - left) * (.15 + .7 * Math.random())};
    const home = owner.home, cell = owner.worldScale || owner.scale;
    const bed = window.pixelCatSetupV1?.bed(owner, window.pixelCatRoamingExtrasV1 || {});
    const tree = window.pixelCatTreeV1?.geometry?.(owner);
    const furniture = [
      bed && [home.left - 4 + 22 * cell, home.left - 4 + (22 + bed.width) * cell],
      owner.homePost && [home.left + owner.homePost.offset * cell,
        home.left + (owner.homePost.offset + owner.homePost.asset.width) * cell],
      owner.foodBowl && [home.left + 6 * cell, home.left + 12 * cell],
      tree && [tree.x, home.right + 4],
    ].filter(Boolean);
    const clear = [];
    for (let x = left; x <= right; x += scale) {
      if (furniture.every(([start, end]) => x + pad <= start || x - pad >= end)) clear.push(x);
    }
    if (clear.length) return {surface, x: clear[Math.floor(Math.random() * clear.length)]};
  },
  entry(cat, prop, surface, point, reason = 'spawn') {
    if (window.pixelCatEffectsV1?.reduced()) return;
    const lift = {x: point.x, y: point.y - (prop.asset.flutter ? 23 : 8) * prop.scale};
    window.pixelCatPropMotionV1.launch(prop, surface, lift, 0, 0, reason);
    prop.flight.delay = reason === 'spawn' ? prop.entryDelay || 0 : 0;
    prop.flight.popPending = true;
    window.pixelCatPopV1?.(cat, {point: lift, surface, scale: prop.scale, seed: prop.id + reason});
  },
  disturb(source, prop, flight, point, surface, t, pop) {
    const kind = pop ? 'Nearby toy pop' : 'Nearby toy landing';
    const strength = pop ? .45 : Math.max(.12, Math.min(1, point.speed / (82 * prop.scale)));
    for (const cat of source.propScene?.members ?? []) {
      if (!cat.active || cat.root !== source.root || cat.paused || cat.suspended || cat.layoutPaused ||
          cat.userHeld || cat.stranded || !cat.config.prop_reactions || cat.pendingStartle ||
          cat.motion?.kind === 'startle' || t < (cat.nextLandingReactionAt ?? 0) || !cat.support) continue;
      if (!pop && (flight.reason === 'mouth' && prop.lastInteractor === cat.ownerKey ||
          flight.reason === 'bop' && prop.node.dataset.lastStrike === cat.ownerKey)) continue;
      const scale = Math.max(cat.scale, prop.scale);
      const vertical = Math.abs(surface.top - cat.support.top);
      const distance = Math.hypot(point.x - (cat.x + 12 * cat.scale), vertical) / scale;
      if (vertical > 7 * scale || distance >= 28) continue;
      const proximity = 1 - distance / 28;
      if (cat.ensureMood().random() >= (.13 + .48 * strength) * (.4 + .6 * proximity)) continue;
      cat.receiveDisturbance({id:prop.id + '/' + flight.serial + (pop ? '/pop' : '/impact'), kind,
        source:prop.id, subject:prop.id, x:point.x, y:point.y, surfaceId:surface.id,
        intensity:strength * (.55 + .45 * proximity)}, t);
    }
  },
  treeMouse(cat) {
    const upper = this.surfaces(cat).find(s => s.treeOwner === cat && s.tree);
    if (!upper) return;
    const scene = cat.ensurePropScene();
    if (scene.props.filter(p => p.householdUntil !== undefined).length >= 24) return;
    const toy = scene.spawn(cat, 'toy_mouse', {surface: upper, u: .94}, true);
    if (!toy) return;
    Object.assign(toy, {moving: true, direction: 1, mouseSeed: 1,
      mouseMotion: {phase: 'move', remaining: 5000}, householdUntil: performance.now() + 300000});
    return toy;
  },
  recover(cat, prop) {
    if (!prop.spawnAnchor || !prop.flight && !prop.held && !prop.lastPoint) return;
    const anchor = prop.spawnAnchor, motion = window.pixelCatPropMotionV1;
    const pad = Math.max(4, prop.asset.width / 2) * prop.scale;
    const surfaces = this.surfaces(cat);
    const flight = prop.flight, last = prop.held || flight || prop.lastPoint;
    const original = surfaces.find(s => s.el === anchor.el && motion.key(s) === anchor.level);
    const points = surfaces.filter(s => !s.candidate && !s.narrow && s.el?.isConnected !== false &&
      s.right - s.left > 2 * pad).sort((a, b) => {
      const distance = s => Math.hypot(Math.max(s.left - last.x, last.x - s.right, 0), s.top - last.y);
      return distance(a) - distance(b);
    });
    const target = [original, ...points.slice(0, 8)].filter(Boolean)
      .reduce((point, s) => point ?? this.spawnPoint(s, pad, prop.scale), undefined);
    if (!target) return;
    const {surface} = target;
    const savedX = surface.left + (surface.right - surface.left) * anchor.fraction;
    const x = surface === original && !surface.toyHomeOwner && motion.fits(prop, surface, savedX)
      ? savedX : target.x;
    prop.flight = prop.held = prop.ballMotion = null;
    motion.place(prop, surface, x);
    // Only a player throw gets an animated return, and only once for that throw.
    if (flight?.reason === 'throw' && prop.returnedThrow !== prop.throwId) {
      prop.returnedThrow = prop.throwId;
      this.entry(cat, prop, surface, {x, y: surface.top}, 'return');
    } else {
      prop.node.dataset.lastLanding = surface.id;
    }
    return surface;
  },
  notice(cat, t) {
    const social = cat.social;
    if (!cat.propScene || !social?.propMemory || cat.config.toy_hunting === false || cat.paused || cat.userHeld ||
        cat.motion || cat.route?.length || cat.goal || cat.command || cat.play || cat.previewPose ||
        cat.carriedToy || cat.mouthAction || social.episode || !['sit','sithead','perch','look','glance'].includes(cat.idle?.pose) ||
        t < (cat.airToyCheckAt ?? 0)) return;
    cat.airToyCheckAt = t + 180;
    const seen = [...social.propMemory.values()].find(p => p.throwing && social.clock - p.observedAt < 240 &&
      p.throwId !== cat.lastAirToy && Math.hypot(p.x - cat.x - 12 * cat.scale, p.y - cat.y) < 76 * cat.scale);
    if (!seen) return;
    cat.lastAirToy = seen.throwId;
    cat.airToyCheckAt = t + 3000;
    const choice = cat.ensureMood().random();
    if (choice >= .75) return;
    const prop = cat.propScene.props.find(p => p.id === seen.id && p.flight?.reason === 'throw');
    if (!prop) return;
    const motion = window.pixelCatPropMotionV1;
    if (choice < .35) {
      const estimate = this.surfaces(cat).map(surface => ({
        surface, hit: motion.crossing(prop, seen, surface.top, .8),
      })).filter(({surface, hit}) => hit && motion.fits(prop, surface, hit.x))
        .sort((a, b) => a.hit.seconds - b.hit.seconds)[0];
      const target = estimate?.surface;
      const surface = target?.toyHomeOwner === cat ? cat.home : target?.toyHomeOwner ? null : target;
      if (surface) {
        const {hit} = estimate;
        const route = cat.pathTo(surface);
        if (route && cat.pathTo(cat.home, surface)) {
          const x = Math.max(surface.min, Math.min(surface.max, Math.round((hit.x - 12 * cat.scale) / cat.scale) * cat.scale));
          cat.route = [...route, {settle: true, surface, x}];
          cat.urgency = 'interested';
          cat.deadline = t + 1200;
          cat.setAttribute('data-air-toy', 'follow');
          return;
        }
      }
    }
    cat.facing = seen.x >= cat.x + 12 * cat.scale ? 1 : -1;
    cat.previewPose = 'look';
    cat.forcedIdleUntil = cat.deadline = t + 1100;
    cat.idle.poseUntil = t;
    cat.setAttribute('data-air-toy', 'watch');
  },
  step(cat, prop, surface, dt, point, pile, t = performance.now()) {
    const motion = window.pixelCatPropMotionV1;
    const surfaces = this.surfaces(cat);
    if (!prop.mouseMotion?.turn) prop.edgeTrial = null;
    if (!dt) {if(prop.flight)motion.step(prop,surface,0,surfaces);return surface;}
    if (!prop.flight && prop.ballMotion) motion.roll(prop, surface, dt, surfaces);
    if (!prop.flight && surface.tree && prop.moving && !prop.carrier && prop.mouseMotion?.turn &&
        prop.edgeTrial !== prop.mouseMotion && (prop.u <= .001 || prop.u >= .999)) {
      prop.edgeTrial = prop.mouseMotion;
      // An edge choice is made once per rest, independently of the cats.
      const x = prop.direction > 0 ? surface.right - prop.asset.width * prop.scale / 2 :
        surface.left + prop.asset.width * prop.scale / 2;
      if (Math.abs(x - point.x) <= 7 * prop.scale && (prop.mouseSeed % 3) === 0 &&
          motion.lowerSupport(prop, surface, x, prop.direction * 8 * prop.scale, surfaces, true)) {
        motion.launch(prop, surface, {x, y: surface.top}, prop.direction * 8 * prop.scale, 0, 'walk-off');
      }
    }
    const starting = prop.flight;
    if (!starting) return surface;
    if (starting.popPending) {
      starting.popPending = false;
      this.disturb(cat, prop, starting, starting, surface, t, true);
    }
    const next = motion.step(prop, surface, dt, surfaces, pile);
    if (starting.impact && !starting.impactSent) {
      starting.impactSent = true;
      this.disturb(cat, prop, starting, starting.impact, starting.impact.surface, t, false);
    }
    const flight = prop.flight;
    if (!flight) return next;
    const belowLaunchArea = flight.y > next.top + 160 * prop.scale;
    const belowAllLandings = belowLaunchArea && (!prop.asset.flutter ||
      !surfaces.some(s => s.top >= flight.y && s.el?.isConnected !== false));
    if (flight.age >= motion.flightLimit(prop) || belowAllLandings) {
      const recovered = this.recover(cat, prop);
      if (recovered) return recovered;
      prop.expired = true;
    }
    return next;
  },
};
