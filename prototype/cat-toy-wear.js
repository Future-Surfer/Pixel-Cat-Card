window.pixelCatToyWearV1 = {
  bite(cat, prop, surface, t) {
    const mouth = window.pixelCatMouthV1;
    if (!prop?.asset.worn || prop.claimedBy !== cat.ownerKey || cat.idle?.pose !== 'eat' ||
        !mouth?.toyContact(cat, prop, surface)) return false;
    const {worn, ...base} = prop.asset;
    prop.asset = {...base, ...worn};
    prop.paintKey = null;
    prop.node.dataset.toyCondition = 'damaged';
    prop.node.dataset.toyVariant = worn.stateKey;
    prop.node.dataset.origin = worn.origin;
    prop.cooldownUntil = cat.propScene.time + 4000;
    const effects = window.pixelCatEffectsV1;
    if (effects) {
      effects.recipes.toyFibres ??= {
        colour:'#d7b585',count:3,probability:1,life:660,gravity:48,drift:9,size:.4,
      };
      effects.emit(cat,'toyFibres',cat.mouthPoint,surface,prop.id+':bite:'+t,prop.scale,{colour:base.biteColour});
    }
    return true;
  },
  afterPounce(cat, toy, surface, point, t, art) {
    if (!toy.asset.worn || toy.householdFadeAt != null || cat.mouthAction || cat.goal || cat.command ||
        cat.route?.length || cat.social?.episode) return false;
    const floor = surface.toyHomeOwner === cat ? cat.home : surface;
    if (cat.support?.id !== floor?.id) return false;
    const mouth = window.pixelCatMouthV1;
    const target = {toy, s:floor, ...point, afterPounce:true};
    const plan = mouth.plan(cat, target, 'eat', art);
    if (!plan || Math.abs(plan.x - cat.x) > 7 * cat.scale ||
        cat.social?.clear?.(floor, plan.x) === false || mouth.random(cat) >= .35) return false;
    cat.cancelPlay(t);
    if (!mouth.begin(cat, 'chew', target, t, art)) return false;
    cat.setAttribute('data-last-toy-pounce', toy.id);
    cat.setAttribute('data-last-toy-pounce-result', 'contact');
    cat.setAttribute('data-last-pounce-followup', 'chew');
    return true;
  },
  offer(cat, t = performance.now()) {
    const mouth = window.pixelCatMouthV1;
    const toy = cat.propScene?.props.find(prop => prop.asset.worn && !prop.claimedBy && !prop.carrier &&
      !prop.flight && !prop.held && !prop.ballMotion && prop.householdFadeAt == null);
    if (!toy || !mouth) return false;
    const surface = mouth.surface(cat,toy);
    if (!surface) return false;
    // The home-toy alias exposes the same floor to props; cats still stand on home.
    const support = surface.toyHomeOwner === cat ? cat.home : surface;
    return mouth.begin(cat,'chew',{toy,s:support,...mouth.point(toy,surface)},t);
  },
};
