import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

let time = 1000;
const context = {window: {}, performance: {now: () => time}};
vm.runInNewContext(fs.readFileSync('prototype/cat-household.js', 'utf8'), context);
const household = context.window.pixelCatHouseholdV1;
const config = {
  attention_sensor: 'binary_sensor.hallway',
  spawn_toy_button: 'input_button.cat_toy',
  spawn_toy_kind: 'toy_fish',
  spawn_toy_minutes: 1,
};
const scene = {
  time: 1000,
  props: [],
  remove(toy) { this.props.splice(this.props.indexOf(toy), 1); },
  spawn(cat, kind, placement, temporary) {
    assert.equal(temporary, true);
    const toy = {kind, node: {style: {}, setAttribute() {}}};
    this.props.push(toy);
    return toy;
  },
};
const makeCat = () => ({
  config, active: true, support: {}, idle: {pose: 'loaf', start: 0},
  blocked: () => false, ensureMood: () => ({random: () => .1}), ensurePropScene: () => scene,
});
const states = (motion, press) => ({
  [config.attention_sensor]: {state: motion},
  [config.spawn_toy_button]: {state: press === undefined ? 'unknown' : new Date(press).toISOString()},
});
const cat = makeCat();
const peer = makeCat();
const set = (motion, stamp) => {
  for (const actor of [cat, peer]) household.update(actor, states(motion, stamp));
};

set('off');
assert.equal(household.ready(cat, time), false);
set('on', time);
assert.equal(household.pose(cat, time, ['backRoll', 'yawn']), 'backRoll');
assert.equal(household.pose(peer, time, ['look']), 'look');
for (const actor of [cat, peer]) household.spawn(actor, time);
assert.equal(scene.props.length, 1);
assert.equal(scene.props[0].kind, 'toy_fish');
assert.equal(scene.props[0].householdUntil, 61000);

for (time of [2000, 3500, 6100, 8900]) {
  set('on', time);
  for (const actor of [cat, peer]) household.spawn(actor, time);
}
assert.equal(scene.props.length, 5, 'Distinct rapid presses are accepted');
for (let n=0;n<25;n++)set('on',++time);
for (const actor of [cat,peer]) household.spawn(actor,time);
assert.equal(scene.props.length,24,'Burst input is bounded and idle toys can be replaced');
const toy = scene.props[0];
toy.householdUntil=61000;
toy.claimedBy = 'another cat';
assert.equal(household.retire(scene, toy, 62000, [cat]), false);
assert.equal(toy.node.style.opacity, undefined);
toy.claimedBy = null;
assert.equal(household.retire(scene, toy, 62000, [cat]), false);
assert.equal(toy.node.style.opacity, '0');
assert.equal(household.retire(scene, toy, 62700, [cat]), true);

time = 33000;
cat.paused = true;
set('off', time);
set('on', time + 1);
assert.equal(household.ready(cat, time), false);
assert.equal(cat.household.presses, undefined);
cat.paused = false;
household.update(cat, states('on', time + 1));
assert.equal(cat.household.presses, undefined, 'Resuming does not replay a consumed press');
cat.idle.pose = 'sleep';
set('off', time + 1);
set('on', time + 1);
assert.equal(household.ready(cat, time), false, 'Sleeping cats remain asleep');

for (const [entity, rule, initial, next] of [
  ['light.hall', 'auto', 'off', 'on'],
  ['switch.hall', 'off', 'on', 'off'],
  ['button.remote', 'auto', 'unknown', new Date(time).toISOString()],
  ['event.remote', 'auto', new Date(time).toISOString(), new Date(time + 1).toISOString()],
  ['sensor.custom', 'any', 'waiting', 'arrived'],
]) {
  const actor = makeCat();
  actor.config = {attention_entity: entity, attention_rule: rule};
  const send = state => household.update(actor, {[entity]: {state}});
  send(initial);
  assert.equal(household.ready(actor, time), false, 'Existing state is only a baseline');
  send(next);
  assert.equal(household.pose(actor, time, ['backRoll']), 'backRoll', entity);
  send(next);
  assert.equal(household.ready(actor, time), false, 'Identical state is ignored');
  actor.household.nextCue = 0;
  send('unavailable');
  send(next);
  assert.equal(household.ready(actor, time), false, 'Recovery to a valid state does not send a cue');
}
assert.equal(household.hasButton({show_controls:true}),true);
assert.equal(household.hasButton({show_controls:false}),false);
assert.equal(household.hasButton({show_controls:true,show_spawn_toy:false}),false);
assert.equal(household.hasButton({show_controls:false,show_spawn_toy:true}),true);
scene.props.length=0;
const manual=household.putOutToy(cat,time);
assert.equal(manual.kind,'toy_fish');
assert.equal(manual.householdUntil,time+60000);
assert.equal(manual.reflexUntil,scene.time+4200);
assert.equal(scene.toyReflexUntil,manual.reflexUntil);
const surprise = makeCat();
surprise.config = {};
const choices = Array.from({length: 10}, () => household.putOutToy(surprise, time).kind);
assert.equal(new Set(choices.slice(0, 5)).size, 5, 'An unconfigured button offers every toy once per round');
assert.equal(new Set(choices.slice(5)).size, 5, 'The next round refills the selection');
assert.equal(household.putOutToy(cat, time).kind, 'toy_fish', 'Explicit selections bypass the rotation');
const support = {id: 'current', top: 200, min: 50, max: 110};
const home = {id: 'home', top: 210, min: 30, max: 100, home: true};
const candidates = Array.from({length: 205}, (_, i) => ({id: String(i), top: 210, min: 55 + i, max: 110 + i}));
let checks = 0;
const searchCat = {x: 60, support, home, reachable(from, to) { checks++; return to === home || to === candidates[4]; }};
assert.equal(household.nearbySurface(searchCat, candidates), candidates[4]);
assert.ok(checks <= 16, 'Spawning limits the number of checked edges on large views');
console.log('PASS: first button press, entity state changes, bounded placement, shared deduplication, cooldown, cap and safe expiry.');
