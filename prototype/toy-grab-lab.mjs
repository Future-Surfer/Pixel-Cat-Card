const bundle = location.pathname.startsWith('/local/') ? './pixel-cat-card-dev.js' : '../dist/pixel-cat-card.js';
await import(bundle);

const effect = document.querySelector('#effect');
const cue = document.querySelector('#cue');
const status = document.querySelector('#status');
const world = document.querySelector('.scene');
let press;
let previewEnd;

function moveCue({clientX, clientY}) {
  cue.style.left = clientX + 'px';
  cue.style.top = clientY + 'px';
}

function showCue(phase) {
  cue.dataset.phase = phase;
  cue.dataset.effect = effect.value;
  const parts = effect.value === 'spark' ? 8 : effect.value === 'ripple' ? 2 : 1;
  cue.replaceChildren(...Array.from({length: parts}, (_, index) => {
    const part = document.createElement('i');
    part.style.setProperty('--angle', index * 45 + 'deg');
    return part;
  }));
  cue.hidden = false;
}

function clearCue() {
  window.clearTimeout(press?.timer);
  window.clearTimeout(previewEnd);
  cue.hidden = true;
  press = undefined;
}

function touchGesture(phase, id, event, delay, stillEligible) {
  if (phase === 'press') {
    clearCue();
    status.value = 'Holding…';
    press = {id, timer: setTimeout(() => {
      if (!stillEligible()) {
        clearCue();
        status.value = 'Try another toy';
        return;
      }
      showCue('ready');
      status.value = 'Ready to drag';
    }, delay)};
    moveCue(event);
    if (effect.value === 'progress') {
      showCue('press');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const started = performance.now();
        function fill(now) {
          if (press?.id !== id || cue.hidden || cue.dataset.phase !== 'press') return;
          cue.style.setProperty('--progress', Math.min(1, (now - started) / delay) * 360 + 'deg');
          requestAnimationFrame(fill);
        }
        cue.style.setProperty('--progress', '0deg');
        requestAnimationFrame(fill);
      }
    }
  } else if (press?.id === id && phase === 'hold') {
    clearTimeout(press.timer);
    if (cue.dataset.phase !== 'held' || cue.hidden) showCue('held');
    moveCue(event);
    status.value = 'Toy grabbed · let go to toss';
  } else if (press?.id === id && phase === 'end') {
    clearCue();
    status.value = 'Press and hold a toy';
  }
}

effect.onchange = clearCue;
document.querySelector('#preview').onclick = event => {
  clearCue();
  const rect = event.currentTarget.getBoundingClientRect();
  moveCue({clientX: rect.left + rect.width / 2, clientY: rect.bottom + 48});
  showCue('ready');
  previewEnd = setTimeout(clearCue, 950);
};

function addFloor(name, id) {
  const cat = document.createElement('pixel-cat-home');
  cat.setConfig({
    type: 'custom:pixel-cat-home', name, cat_id: id,
    include_bed: false, include_bowl: false, show_scratching_post: false,
    dashboard_props: false, shared_home_surfaces: true, toy_hunting: false,
    interaction_behaviour: false, show_controls: false,
    show_spawn_toy: id === 'grab-lab', spawn_toy_button: 'input_button.grab_lab_toy',
  });
  world.append(cat);
  return cat;
}
const cat = addFloor('Toy floor', 'grab-lab');
addFloor('Landing spot', 'grab-lab-landing');

const kinds = ['ball', 'toy_mouse', 'toy_fish', 'toy_yarn', 'toy_feather'];
let seedFrame;
function resetToys(attempt = 0) {
  cancelAnimationFrame(seedFrame);
  clearCue();
  const floor = cat.surfaces?.find(surface => surface.toyHomeOwner === cat);
  if (!cat.active || !floor) {
    if (attempt < 240) seedFrame = requestAnimationFrame(() => resetToys(attempt + 1));
    else status.value = 'Toy floor unavailable. Check whether Reduce Motion is enabled.';
    return;
  }
  const scene = cat.ensurePropScene();
  scene.clear();
  scene.onTouchToyGesture = touchGesture;
  kinds.forEach((kind, index) => {
    const toy = scene.spawn(cat, kind, {surface: floor, u: (index + 1) / (kinds.length + 1)});
    if (toy) toy.moving = false;
  });
  status.value = 'Press and hold a toy';
}
document.querySelector('#reset').onclick = () => resetToys();
resetToys();
