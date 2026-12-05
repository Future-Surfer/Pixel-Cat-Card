function toyGrabRipple({clientX, clientY}) {
  const cue = document.createElement('div');
  cue.dataset.pixelCatGrabRipple = 'ready';
  cue.setAttribute('aria-hidden', 'true');
  cue.style.cssText = 'position:fixed;pointer-events:none;z-index:12;transform:translate(-50%,-50%);width:58px;height:58px';
  const ring = document.createElement('span');
  ring.style.cssText = 'position:absolute;inset:0;box-sizing:border-box;border:3px solid white;border-radius:50%;box-shadow:0 0 0 2px #233745,inset 0 0 0 2px #233745';
  const echo = ring.cloneNode();
  cue.append(ring, echo);
  document.body.append(cue);
  echo.animate([{transform:'scale(1)', opacity:1}, {transform:'scale(1.65)', opacity:0}],
    {duration:380, easing:'ease-out', fill:'forwards'});
  const move = (x, y) => {
    cue.style.left = x + 'px';
    cue.style.top = y + 'px';
  };
  move(clientX, clientY);
  return {
    hold({clientX, clientY}) {
      if (cue.dataset.pixelCatGrabRipple === 'ready') {
        cue.dataset.pixelCatGrabRipple = 'held';
        ring.style.borderColor = '#a2f8de';
      }
      move(clientX, clientY);
    },
    remove() { cue.remove(); },
  };
}

window.pixelCatPropGestureV1 = {
  bind(toy, scene) {
    const node = toy.node;
    const canStart = () => !toy.flight && !toy.ballMotion && !toy.carrier && !toy.claimedBy &&
      toy.householdFadeAt === undefined && !window.pixelCatEffectsV1?.reduced();
    const actor = () => [...scene.members].find(cat => cat.active && !cat.paused && !cat.blocked?.());
    const touchHoldMs = 280;
    let gesture;
    const finish = (event, cancelled) => {
      if (!gesture || event.pointerId !== undefined && event.pointerId !== gesture.id) return;
      const {id, samples, moved, touch, timer, cue} = gesture;
      if (timer !== undefined) clearTimeout(timer);
      cue?.remove();
      gesture = null;
      if (touch) scene.onTouchToyGesture?.('end', id);
      if (!moved) return;
      const held = toy.held;
      toy.held = null;
      if (node.hasPointerCapture?.(id)) node.releasePointerCapture(id);
      if (!held) return;
      const cat = actor(), props = window.pixelCatPropWorldV1, motion = window.pixelCatPropMotionV1;
      const surface = cat && props.surfaces(cat).find(s => s.el === toy.surfaceEl &&
        (s.id.slice(s.id.indexOf(':')) === toy.surfaceSuffix || s.tree && s.tree === toy.surfaceTree));
      if (!surface) return;
      if (cancelled) return;
      const last = samples.at(-1), first = samples.find(s => last.t - s.t <= 100) || last;
      const seconds = Math.max(.016, (last.t - first.t) / 1000);
      const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));
      const releaseStale = performance.now() - last.t > 100;
      const vx = releaseStale ? 0 : clamp((last.x - first.x) / seconds, 190 * toy.scale);
      const vy = releaseStale ? 0 : clamp((last.y - first.y) / seconds, 140 * toy.scale);
      const toss = Math.hypot(vx, vy) >= 25 * toy.scale;
      motion.launch(toy, surface, held, vx, toss ? Math.min(vy, -22 * toy.scale) : 0, 'throw');
      event.preventDefault?.();
      event.stopPropagation?.();
    };
    node.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.isPrimary === false || !canStart() || !actor()) return;
      const rect = node.getBoundingClientRect();
      const touch = event.pointerType === 'touch';
      gesture = {id: event.pointerId, dx: rect.left + rect.width / 2 - event.clientX,
        dy: rect.bottom - event.clientY, touch, samples: [{x: event.clientX, y: event.clientY, t: performance.now()}]};
      if (!touch) node.setPointerCapture(event.pointerId);
      else {
        const press = gesture;
        const ready = () => gesture === press && canStart() && !!actor();
        if (scene.onTouchToyGesture) {
          scene.onTouchToyGesture('press', event.pointerId, event, touchHoldMs, ready);
        } else {
          const point = {clientX:event.clientX, clientY:event.clientY};
          press.timer = setTimeout(() => {
            if (ready() && !press.cue) press.cue = toyGrabRipple(point);
          }, touchHoldMs);
        }
      }
    });
    node.addEventListener('pointermove', event => {
      if (gesture?.id !== event.pointerId) return;
      const {samples} = gesture, first = samples[0];
      if (!gesture.moved) {
        if (Math.hypot(event.clientX - first.x, event.clientY - first.y) < 6) return;
        if (!canStart() || gesture.touch && performance.now() - first.t < touchHoldMs) {
          finish(event, true);
          return;
        }
        gesture.moved = true;
        if (gesture.touch) node.setPointerCapture(event.pointerId);
        node.focus?.({preventScroll: true});
      }
      toy.held = {x: event.clientX + gesture.dx, y: event.clientY + gesture.dy};
      if (gesture.touch) {
        if (scene.onTouchToyGesture) scene.onTouchToyGesture('hold', event.pointerId, event);
        else {
          gesture.cue ??= toyGrabRipple({clientX:first.x, clientY:first.y});
          gesture.cue.hold(event);
        }
      }
      samples.push({x: event.clientX, y: event.clientY, t: performance.now()});
      if (samples.length > 8) samples.shift();
      const previous=samples.at(-2),elapsed=Math.max(.016,(samples.at(-1).t-previous.t)/1000);
      toy.held.at=samples.at(-1).t;
      toy.held.vx=(event.clientX-previous.x)/elapsed;toy.held.vy=(event.clientY-previous.y)/elapsed;
      event.preventDefault();
    });
    node.addEventListener('touchmove', event => {
      if (gesture?.touch && gesture.moved && event.cancelable) event.preventDefault();
    }, {passive:false});
    node.addEventListener('pointerup', event => finish(event, false));
    node.addEventListener('pointercancel', event => finish(event, true));
    node.addEventListener('lostpointercapture', event => finish(event, true));
    node.addEventListener('keydown', event => {
      if (event.key === 'Escape' && gesture) finish(event, true);
    });
    toy.cancelHold = () => finish({}, true);
  },
};
