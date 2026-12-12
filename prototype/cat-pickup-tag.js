(() => {
const svgNS = 'http://www.w3.org/2000/svg';
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

window.pixelCatPickupTagV1 = (() => {
  const views = new WeakMap();
  let reducedMotion;
  return {
    paint(cat, drag, grip) {
      if (!window.innerWidth || !document.body) return;
      const left = 5;
      const right = window.innerWidth - 5;
      const top = 5;
      const bottom = window.innerHeight - 5;
      if (right <= left || bottom - top < 22) {
        this.clear(cat);
        return;
      }

      let view = views.get(cat);
      if (!view) {
        const overlay = document.createElement('div');
        overlay.className = 'pickup-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        const svg = document.createElementNS(svgNS, 'svg');
        const line = document.createElementNS(svgNS, 'polyline');
        svg.append(line);
        const plate = document.createElement('span');
        plate.className = 'pickup-name';
        plate.textContent = cat.config.name || cat.flapGuest?.name || 'Cat';
        const style = document.createElement('style');
        style.textContent = `.pickup-overlay { position: fixed; inset: 0; z-index: 10000; pointer-events: none; }
.pickup-overlay svg { width: 100%; height: 100%; overflow: visible; }
.pickup-overlay polyline { fill: none; stroke: #42362d; stroke-width: 2; shape-rendering: crispEdges; }
.pickup-name {
 position: absolute; top: 0; left: 0; box-sizing: border-box; width: max-content; height: 22px;
 padding: 3px 8px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
 color: #fff7df; background: #42362d; font: 700 12px/16px ui-monospace, monospace;
 clip-path: polygon(4px 0,calc(100% - 4px) 0,calc(100% - 4px) 2px,100% 2px,100% calc(100% - 2px),calc(100% - 4px) calc(100% - 2px),calc(100% - 4px) 100%,4px 100%,4px calc(100% - 2px),0 calc(100% - 2px),0 2px,4px 2px);
}`;
        overlay.append(style, svg, plate);
        document.body.append(overlay);
        view = {overlay, plate, line, side: -1};
        views.set(cat, view);
      }

      const maxWidth = Math.min(140, right - left);
      if (maxWidth !== view.maxWidth) {
        view.plate.style.maxWidth = maxWidth + 'px';
        view.maxWidth = maxWidth;
        view.width = view.plate.offsetWidth;
      }

      const x = drag.x + grip[0] * cat.scale;
      const y = drag.top + grip[1] * cat.scale;
      const gap = drag.touch ? 36 : 23;
      const roomRight = right - x;
      const roomLeft = x - left;
      const desired = gap + view.width;
      if (view.side === 1 && roomRight < desired && roomLeft > roomRight + 14) view.side = -1;
      if (view.side === -1 && roomLeft < desired && roomRight > roomLeft + 14) view.side = 1;

      const goalX = clamp(x + (view.side === 1 ? gap : -gap - view.width), left, right - view.width);
      const goalY = clamp(y - (drag.touch ? 46 : 31), top, bottom - 22);
      const now = performance.now();
      reducedMotion ??= matchMedia('(prefers-reduced-motion: reduce)');
      const pinned = reducedMotion.matches;
      const alpha = pinned ? 1 : 1 - Math.exp(-Math.min(50, now - (view.time ?? now)) / 55);
      view.x = clamp(goalX + clamp(((view.x ?? goalX) - goalX) * (1 - alpha), -8, 8), left, right - view.width);
      view.y = clamp(goalY + clamp(((view.y ?? goalY) - goalY) * (1 - alpha), -6, 6), top, bottom - 22);
      view.time = now;

      const plateX = Math.round(view.x);
      const plateY = Math.round(view.y);
      const endX = view.side === 1 ? plateX : plateX + view.width;
      const endY = plateY + 11;
      const elbowX = endX - view.side * 7;
      const elbowY = endY;
      view.plate.style.transform = 'translate(' + plateX + 'px,' + plateY + 'px)';
      view.line.setAttribute('points', x + ',' + y + ' ' + elbowX + ',' + elbowY + ' ' + endX + ',' + endY);
    },
    clear(cat) {
      views.get(cat)?.overlay.remove();
      views.delete(cat);
    }
  };
})();
})();
