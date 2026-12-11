const householdToyLimit = 24;
const householdToyKinds = ['ball', 'toy_mouse', 'toy_fish', 'toy_yarn', 'toy_feather', 'toy_blue_ball', 'toy_crinkle_ball'];
window.pixelCatHouseholdV1 = {
  hasButton(config) {
    return config.show_spawn_toy ?? config.show_controls ?? config.show_home !== false;
  },
  putOutToy(cat, t) {
    if (!cat.active || !cat.support || cat.paused || cat.suspended || cat.userHeld || cat.blocked(t)) return;
    const scene = cat.ensurePropScene();
    const requested = cat.config.spawn_toy_kind;
    const mixed = !householdToyKinds.includes(requested);
    if (mixed && !scene.toySelection?.length) scene.toySelection = [...householdToyKinds];
    const index = mixed ? Math.floor(Math.random() * scene.toySelection.length) : -1;
    const toy = this.spawnTemporary(cat, cat, mixed ? scene.toySelection[index] : requested, t);
    if (!toy) return;
    if (mixed) scene.toySelection.splice(index, 1);
    toy.reflexUntil = scene.toyReflexUntil = scene.time + 4200;
    return toy;
  },
  spawnTemporary(cat, owner, kind, t, placement) {
    const scene = cat.ensurePropScene();
    const toys = scene.props.filter(p => p.householdUntil !== undefined);
    const oldestIdle = toys.length >= householdToyLimit && !placement &&
      toys.find(p => !p.claimedBy && !p.carrier && !p.held && !p.flight && !p.ballMotion);
    if (toys.length >= householdToyLimit && !oldestIdle) return;
    const toy = scene.spawn(cat, kind, placement, true);
    if (!toy) return;
    const lifetime = Math.max(1, Math.min(30, Number(owner.config.spawn_toy_minutes) || 5));
    toy.householdUntil = t + lifetime * 60000;
    if (oldestIdle) scene.remove(oldestIdle);
    return toy;
  },
  bringMouse(cat, surface, x, t, art) {
    const toy = this.spawnTemporary(cat, surface.toyHomeOwner, 'toy_mouse', t,
      {surface, x:x + cat.size / 2, carried:true});
    if (!toy) return;
    toy.claimedBy = cat.ownerKey;
    if (!window.pixelCatMouthV1?.attach(cat, toy, t, art, 'arrival')) {
      cat.propScene.remove(toy);
      return;
    }
    // The temporary toy belongs to the shared scene after the visitor leaves.
    toy.homeOwner = null;
    toy.geometryOwner = surface.toyHomeOwner;
  },
  update(cat, states) {
    const entity = cat.config.attention_entity ?? cat.config.attention_sensor;
    const button = cat.config.spawn_toy_button;
    if (!entity && !button) return;
    const rule = cat.config.attention_rule;
    const attention = this.attentionState(entity, states, rule);
    const pressState = /^input_button\.[a-z0-9_]+$/.test(button) ? states?.[button]?.state : undefined;
    const stamp = pressState === 'unknown' ? 0 : Date.parse(pressState);
    const previous = cat.household;
    cat.household = {attention, stamp, cue: previous?.cue, presses: previous?.presses, nextCue: previous?.nextCue};
    const state = cat.household;
    if (Object.is(attention, previous?.attention) && Object.is(stamp, previous?.stamp)) return;
    if (!cat.active || !cat.support || cat.paused || cat.suspended || cat.userHeld || cat.blocked()) {
      state.cue = state.presses = undefined;
      return;
    }
    const now = performance.now();
    const last = previous?.attention;
    const noticed = rule === 'any' ? last !== undefined && attention !== undefined && last !== attention :
      rule === 'off' ? last === 'on' && attention === 'off' :
      last === 'off' && attention === 'on' || typeof attention === 'number' && attention > last;
    if (noticed && now >= (state.nextCue ?? 0) && this.resting(cat, now)) {
      state.nextCue = now + 30000;
      const roll = cat.ensureMood().random();
      const pose = roll < .2 ? 'backRoll' : roll < .65 ? 'yawn' : roll < .85 ? 'look' : null;
      state.cue = pose ? {pose, until: now + 5000} : undefined;
    }
    if (stamp > previous?.stamp) {
      const presses = state.presses ??= [];
      if (presses.length < householdToyLimit) presses.push({button, stamp, until: now + 500});
    }
  },
  attentionState(entity, states, rule) {
    const value = states?.[entity]?.state;
    if (rule === 'any') return typeof value === 'string' && !['unknown','unavailable'].includes(value) ? value : undefined;
    if (rule === 'on' || rule === 'off' || /^(light|switch|input_boolean|binary_sensor)\.[a-z0-9_]+$/.test(entity)) {
      return value === 'on' || value === 'off' ? value : undefined;
    }
    if (!/^(button|input_button|event)\.[a-z0-9_]+$/.test(entity)) return undefined;
    return value === 'unknown' ? 0 : Date.parse(value);
  },
  nearbySurface(cat, candidates) {
    return this.nearbySurfaces(cat, candidates).next().value;
  },
  *nearbySurfaces(cat, candidates, nearHome = false) {
    const from = cat.support, home = cat.home;
    if (!from || !home) return;
    const x = nearHome ? (home.left + home.right) / 2 : cat.x;
    const y = nearHome ? home.top : from.top;
    const distance = surface => Math.hypot(
      Math.max((surface.left ?? surface.min) - x, x - (surface.right ?? surface.max), 0), surface.top - y);
    const ordered = candidates.map(surface => ({surface, distance: distance(surface)}))
      .sort((a, b) => a.distance - b.distance);
    const canReach = (start, end) => start.id === end.id ||
      start.el && start.el === end.el && Math.abs(start.top - end.top) <= 1 ||
      window.pixelCatSurfaceWorldV1?.knownRoute?.(cat, start, end) || cat.reachable(start, end);
    for (const {surface} of ordered.slice(0, 8)) {
      const destination = surface.toyHomeOwner === cat ? home : surface;
      if (canReach(from, destination) && canReach(destination, home)) yield surface;
    }
  },
  resting(cat, t) {
    return ['loaf', 'alertLying', 'sit', 'sithead'].includes(cat.idle?.pose) &&
      !cat.support.narrow && !cat.support.bed && !cat.support.internal && !cat.bedInside && !cat.bedEntry &&
      !cat.motion && !cat.route?.length && !cat.play && !cat.social?.episode && !cat.goal && !cat.command &&
      !cat.previewPose && !cat.mouthAction && !cat.carriedToy && !cat.pendingStartle &&
      !window.pixelCatSettlingV1?.holding(cat, t);
  },
  spawn(cat, t) {
    const state = cat.household;
    const presses = state?.presses;
    if (!presses?.length) return;
    state.presses = undefined;
    if (cat.blocked(t)) return;
    const scene = cat.ensurePropScene();
    scene.householdStamps ??= new Map();
    for (const press of presses) {
      if (t > press.until || press.stamp <= (scene.householdStamps.get(press.button) ?? 0)) continue;
      scene.householdStamps.set(press.button, press.stamp);
      this.putOutToy(cat, t);
    }
  },
  ready(cat, t) {
    const state = cat.household;
    if (!state?.cue) return false;
    if (t > state.cue.until || !this.resting(cat, t) || cat.blocked(t)) { state.cue = undefined; return false; }
    return t >= cat.idle.start + (cat.idle.bridgeMs || 0) + 800;
  },
  pose(cat, t, choices) {
    if (!this.ready(cat, t)) return;
    const {pose} = cat.household.cue;
    cat.household.cue = undefined;
    return choices.includes(pose) ? pose : choices.includes('look') ? 'look' : undefined;
  },
  retire(scene, toy, t, active) {
    if (toy.householdUntil === undefined || t < toy.householdUntil || !active.length) return false;
    if (toy.carrier) {
      const cat = active.find(actor => actor.ownerKey === toy.carrier);
      if (cat && !cat.userHeld && !cat.motion && !cat.route?.length && !cat.mouthAction) {
        window.pixelCatMouthV1?.release(cat, toy, scene, t, true);
      }
      return false;
    }
    if (toy.claimedBy || toy.ballMotion || toy.flight || toy.held) return false;
    if (toy.householdFadeAt === undefined) {
      toy.householdFadeAt = t;
      toy.moving = false;
      toy.node.style.pointerEvents = 'none';
      toy.node.setAttribute('tabindex', '-1');
      const visual = toy.visual ?? toy.node;
      visual.style.transition = 'opacity 650ms ease';
      visual.style.opacity = '0';
    }
    return t - toy.householdFadeAt >= 650;
  }
};
