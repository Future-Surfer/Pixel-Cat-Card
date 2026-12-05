import '/dist/pixel-cat-card.js';

const $ = selector => document.querySelector(selector);
const world = $('#world'), helper = 'input_button.lab_toy';
let cats = [], stamp = Date.now();
const config = (index, layout) => ({
  type: 'custom:pixel-cat-home', name: index ? 'Pip ' + index : 'Miso', cat_id: 'toy-lab-' + index,
  include_bed: false, include_bowl: false, show_scratching_post: index === 0 && layout === 'tree', dashboard_props: false,
  test_cat_tree: index === 0 && layout === 'tree', shared_home_surfaces: true,
  interaction_behaviour: true, mood_behaviour: true, toy_hunting: true,
  spawn_toy_button: index === 0 ? helper : undefined, spawn_toy_kind: $('#kind').value,
});
function reset() {
  const layout = $('#layout').value;
  world.replaceChildren();
  cats = Array.from({length: layout === 'crowd' ? 6 : layout === 'tree' ? 2 : 1}, (_, index) => {
    const cat = document.createElement('pixel-cat-home');
    cat.setConfig(config(index, layout));
    world.append(cat);
    return cat;
  });
  cats[0].hass = {states: {[helper]: {state: 'unknown'}}};
  $('#upper').disabled = layout !== 'tree';
}
function press(count) {
  const cat = cats[0];
  for (let index = 0; index < count; index++) {
    stamp += 1;
    cat.hass = {states: {[helper]: {state: new Date(stamp).toISOString()}}};
  }
}
$('#layout').onchange = reset;
$('#kind').onchange = () => { cats[0].config.spawn_toy_kind = $('#kind').value; };
$('#one').onclick = () => press(1);
$('#burst').onclick = () => press(20);
$('#clear').onclick = () => cats[0].propScene?.clear();
$('#upper').onclick = () => window.pixelCatPropWorldV1?.treeMouse(cats[0]);
$('#chew').onclick = () => window.pixelCatToyWearV1?.offer(cats[0]);
setInterval(() => {
  const props = cats[0]?.propScene?.props || [];
  const count = test => props.filter(test).length;
  $('#status').value = props.length + ' toys · ' + count(p => p.flight) + ' airborne · ' +
    count(p => p.node.dataset.pileContact) + ' pile contacts · ' +
    count(p => p.node.dataset.launch === 'walk-off') + ' tree falls · ' +
    count(p => p.node.dataset.toyCondition === 'damaged') + ' chewed';
}, 160);
reset();
