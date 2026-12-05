// A local, short-lived cue from a successful player drop. Ordinary gaze still governs pursuit.
const sameLandingFloor = (a, b) => a && b && (a.el === b.el || a.rectNode && a.rectNode === b.rectNode) &&
  Math.abs(a.top - b.top) <= 1;
const placementPoses = {
  bed: ['loaf', 'sleep', 'alertLying', 'clean'],
  tree: ['sit', 'perch', 'look', 'lookdown'],
  toy: ['look', 'sniff'],
  peer: ['look', 'glance'],
};
window.pixelCatPlacementV1 = {
  land(cat, surface, x, drop, t) {
    cat.placementInterest = null;
    if (cat.paused) return;
    const scale = cat.scale, centre = x + 12 * scale;
    let target;
    if (surface.top - (drop.top + 23 * scale) <= 25 * scale) {
      const mouth = window.pixelCatMouthV1;
      let nearest = 15 * scale;
      for (const toy of cat.propScene?.props ?? []) {
        if (toy.flight || toy.held || toy.carrier || toy.ballMotion ||
            toy.householdFadeAt !== undefined || toy.asset.affordance === 'scratch') continue;
        const floor = mouth?.surface(cat, toy);
        if (!sameLandingFloor(surface, floor)) continue;
        const point = mouth.point(toy, floor), distance = Math.abs(point.x - centre);
        if (distance <= nearest) {
          nearest = distance;
          target = {kind: 'toy', id: toy.id, x: point.x};
        }
      }
      for (const peer of cat.social?.peers?.() ?? []) {
        if (!sameLandingFloor(surface, peer.support)) continue;
        const peerX = peer.x + 12 * peer.scale, distance = Math.abs(peerX - centre);
        if (distance < nearest) {
          nearest = distance;
          target = {kind: 'peer', id: peer.ownerKey, x: peerX};
        }
      }
    }
    if (!target && (surface.bed || surface.iglooRoof || drop.box)) target = {kind: 'bed'};
    if (!target && surface.tree) target = {kind: 'tree'};
    if (!target) return;
    cat.placementInterest = {...target, surfaceId: surface.id, until: t + 5000, readyAt: t + 450};
  },
  current(cat, t) {
    const cue = cat.placementInterest;
    if (cue && (cat.support?.id !== cue.surfaceId || cat.paused || t >= cue.until)) {
      cat.placementInterest = null;
      return;
    }
    return cue;
  },
  weight(cat, pose, t) {
    const cue = this.current(cat, t);
    return cue && placementPoses[cue.kind].includes(pose) ? 4 : 1;
  },
  face(cat, pose, t) {
    const cue = this.current(cat, t);
    if (cue?.x !== undefined && placementPoses[cue.kind].includes(pose)) {
      cat.facing = cue.x >= cat.x + 12 * cat.scale ? 1 : -1;
    }
  },
  hunt(cat, t, surfaceFor) {
    if (this.spawnReflex(cat, t, surfaceFor)) return true;
    const cue = this.current(cat, t);
    if (cue?.kind !== 'toy' || cue.tried || t < cue.readyAt || cat.toyHuntRequested) return false;
    const toy = cat.propScene.props.find(prop => prop.id === cue.id);
    const surface = toy && surfaceFor(cat, toy);
    if (!sameLandingFloor(cat.support, surface) || !cat.observedToyPoint(toy, surface)) return false;
    cue.tried = true;
    const {playfulness, sleepiness} = cat.ensureMood().values;
    return cat.ensureMood().random() < (.35 + .55 * playfulness) * (1 - .55 * sleepiness) &&
      cat.beginToyHunt(t, false, toy);
  },
  spawnReflex(cat, t, surfaceFor) {
    const scene = cat.propScene, now = scene.time, floor = cat.support, scale = cat.scale;
    if (now >= (scene.toyReflexUntil ?? 0) || now < (cat.nextToyReflexAt ?? 0) ||
        !floor || floor.narrow || cat.bedInside || cat.pendingStartle || cat.toyHuntRequested || cat.playRequested ||
        !['stand','sit','sithead','perch','look','lookdown','glance','loaf','alertLying'].includes(cat.idle?.pose)) return false;
    const centre = cat.x + 12 * scale;
    let nearest = 43 * scale, nearestPop = 27 * scale, choice, pop;
    for (const toy of scene.props) {
      if (now >= (toy.reflexUntil ?? 0) || toy.householdFadeAt !== undefined || toy.held ||
          toy.claimedBy || toy.carrier || toy.ballMotion || toy.cooldownUntil > now) continue;
      const surface = surfaceFor(cat, toy);
      if (!sameLandingFloor(floor, surface)) continue;
      const point = !toy.flight && cat.observedToyPoint(toy, surface);
      if (!point || Math.abs(point.y - floor.top) > 3 * scale) {
        // A very close pop can prompt an orienting look. Only real sight of the
        // landed toy can qualify it for a strike.
        if (now >= (cat.nextToyNoticeAt ?? 0) && (!toy.flight || toy.flight.reason === 'spawn')) {
          const source = toy.flight || window.pixelCatMouthV1?.point(toy, surface);
          const distance = Math.abs((source?.x ?? Infinity) - centre);
          if (distance < nearestPop) { nearestPop = distance; pop = source; }
        }
        continue;
      }
      const distance = Math.abs(point.x - centre);
      if (distance >= nearest) continue;
      nearest = distance;
      choice = {toy, point};
    }
    if (!choice) {
      if (!pop) return false;
      cat.nextToyNoticeAt = now + 5500;
      return cat.ensureMood().random() < .75 && this.lookAtPop(cat, t, pop.x >= centre ? 1 : -1, 450);
    }
    cat.nextToyReflexAt = now + 6000;
    const {toy, point} = choice, direction = point.x >= centre ? 1 : -1;
    const mood = cat.ensureMood(), roll = mood.random();
    const chance = (.46 + .5 * mood.values.playfulness) * (1 - .65 * mood.values.sleepiness);
    const landing = cat.toyLanding(toy.id, direction), steps = (landing - cat.x) * direction / scale;
    const pounce = steps >= 6 && steps <= 29 && landing >= floor.min && landing <= floor.max &&
      cat.social?.clear?.(floor, landing) !== false && cat.social?.corridor?.(floor, landing) !== false;
    const rolls = toy.asset.rolls || toy.asset.id === 'ball';
    const bat = rolls && cat.toyApproachFor(toy, surfaceFor(cat, toy), point.x);
    if (roll < chance && (bat ? Math.abs(bat.approach - cat.x) <= scale : !rolls && pounce)) {
      const started = bat ? cat.startToyBat(t, toy, bat) : cat.startPlay(t, false, {id:toy.id, direction});
      if (!started) return false;
      toy.claimedBy = cat.ownerKey;
      cat.toyHunt = {id:toy.id, started:t, forced:false, stage:'play'};
      cat.setAttribute('data-toy-target', toy.id);
      cat.setAttribute('data-toy-reflex', bat ? 'bat' : 'pounce');
      if (!bat) {
        const ready = t + 180 + 140 * mood.random();
        Object.assign(cat.play, {stage:'reflex', pose:'look', waitUntil:ready});
        cat.deadline = ready + 1000;
      }
      return true;
    }
    return roll < Math.min(.9, chance + .25) && this.lookAtPop(cat, t, direction, 800);
  },
  lookAtPop(cat, t, direction, duration) {
    cat.facing = direction;
    cat.previewPose = 'look';
    cat.forcedIdleUntil = cat.deadline = t + duration;
    cat.idle.poseUntil = t;
    cat.setAttribute('data-toy-reflex', 'look');
    return true;
  },
  peerWeight(cat, peer, t) {
    const cue = this.current(cat, t);
    return cue?.kind === 'peer' && cue.id === peer?.ownerKey ? 3 : 1;
  },
};
