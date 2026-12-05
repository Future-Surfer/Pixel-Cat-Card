const yarnWoundLength = 13;
const yarnUnwoundLength = 18;
const yarnCanvasSize = 2 * (yarnUnwoundLength + 2);
const yarnCentre = yarnCanvasSize / 2;
window.pixelCatYarnTailV1 = {
  direction(tail, vx, vy, dt, scale) {
    const speed = Math.hypot(vx, vy);
    const targetX = speed > 2 * scale ? -vx / speed : 0;
    const targetY = speed > 2 * scale ? -vy / speed : 1;
    const blend = 1 - Math.exp(-Math.max(0, dt) / 75);
    const opposite = tail.x * targetX + tail.y * targetY < 0 && speed > 2 * scale;
    tail.x = opposite ? targetX : tail.x + (targetX - tail.x) * blend;
    tail.y = opposite ? targetY : tail.y + (targetY - tail.y) * blend;
    const angle = Math.atan2(tail.y, tail.x);
    return Math.round(angle * 12 / Math.PI) * Math.PI / 12;
  },
  attach(prop) {
    const group = document.createElement('div');
    group.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none';
    prop.node.style.left = prop.node.style.top = '0px';
    group.append(prop.node);
    prop.visual = group;
  },
  paint(prop, dt, {velocity = prop.held || prop.flight || prop.ballMotion, mirror = false, placement} = {}) {
    if (!prop.visual) return;
    const scale = prop.scale;
    let tail = prop.yarnTail;
    if (!tail) {
      const node = document.createElement('canvas');
      node.width = node.height = yarnCanvasSize;
      node.dataset.yarnTail = prop.id;
      node.setAttribute('aria-hidden', 'true');
      node.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;image-rendering:pixelated';
      node.style.width = node.style.height = yarnCanvasSize * scale + 'px';
      prop.visual.insertBefore(node, prop.node);
      tail = prop.yarnTail = {node, context:node.getContext('2d'), x:0, y:1};
    }
    if (prop.held && performance.now() - prop.held.at > 85) velocity = null;
    const centreX = mirror ? prop.asset.width - 4 : 3;
    const length = prop.asset.stateKey === 'unwound' ? yarnUnwoundLength : yarnWoundLength;
    // The anchor surface remains assigned during a flight. Only a supported prop
    // should use it to constrain the strand.
    const grounded = placement && !prop.held && !prop.flight && !prop.carrier;
    let side, span, floor;
    if (grounded) {
      const {surface, left, top} = placement;
      const leftRoom = centreX - Math.ceil((surface.left - left) / scale - 1e-6);
      const rightRoom = Math.floor((surface.right - left) / scale + 1e-6) - centreX - 1;
      floor = Math.max(0, Math.floor((surface.top - top) / scale + 1e-6) - 4);
      const preferred = (Math.abs(velocity?.vx || 0) > 2 * scale ? -Math.sign(velocity.vx) : tail.surfaceSide) || 1;
      const room = sign => sign > 0 ? rightRoom : leftRoom;
      side = room(preferred) >= length || room(preferred) >= room(-preferred) ? preferred : -preferred;
      span = Math.max(0, Math.min(length, room(side)));
      tail.surfaceSide = tail.x = side;
      tail.y = 0;
    }
    const angle = grounded ? (side > 0 ? 0 : Math.PI) : this.direction(tail, velocity?.vx || 0, velocity?.vy || 0, dt, scale);
    const key = grounded ? 'surface:' + side + ':' + span + ':' + floor + ':' + length : 'free:' + angle + ':' + length;
    if (key !== tail.key) {
      const {context} = tail, x = Math.cos(angle), y = Math.sin(angle);
      context.clearRect(0, 0, yarnCanvasSize, yarnCanvasSize);
      context.fillStyle = prop.asset.tailInk;
      if (grounded) {
        for (let cell = 0; cell <= span; cell++) {
          context.fillRect(yarnCentre + side * cell, yarnCentre + Math.min(cell, floor), 1, 1);
        }
      } else {
        for (let distance = 0; distance <= length; distance += .4) {
          const droop = .8 * (distance / length) ** 2 * Math.abs(x);
          context.fillRect(Math.round(yarnCentre + x * distance), Math.round(yarnCentre + y * distance + droop), 1, 1);
        }
      }
      tail.key = key;
      prop.node.dataset.tailDirection = String(angle);
      prop.node.dataset.tailSupport = grounded ? 'surface' : 'free';
    }
    // Anchor inside the artwork on its rendered grid so the body covers the root of the strand.
    tail.node.style.transform = `translate(${(centreX - yarnCentre) * scale}px,${(3 - yarnCentre) * scale}px)`;
  },
};
