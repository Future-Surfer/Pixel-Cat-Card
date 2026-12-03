import assert from 'node:assert/strict';
import {compileScene} from './media-scene.mjs';
import recipe from './media-recipes/entity-card.mjs';
import {mediaPath} from './media-path.mjs';
import {sceneCommands} from '../prototype/media-scene.mjs';

const scene=compileScene(recipe),track=scene.tracks[0].playback;
const held=track.stages.find(s=>s.cat.kind==='held'),drop=track.stages.find(s=>s.cat.kind==='drop');
assert.deepEqual(mediaPath([{x:2,y:3},{x:8,y:9}],0),{x:2,y:3});
assert.deepEqual(mediaPath([{x:2,y:3},{x:8,y:9}],1),{x:8,y:9});
assert.throws(()=>mediaPath([{x:NaN,y:0},{x:1,y:1}],.5),/finite/);
assert.deepEqual(sceneCommands(scene.payload,scene.sample(0)),sceneCommands(scene.payload,scene.sample(scene.duration-scene.frameMs)),'The loop joins at identical pixels');
const art=JSON.stringify(scene.api.art.lifted);
for(let t=0;t<scene.duration;t+=scene.frameMs){
 const sample=scene.sample(t),cat=sample.actors[0];
 assert.deepEqual(sample,scene.payload.frames[t/scene.frameMs],'Seeking has no mutable playback clock');
 if(t>=held.start&&t<held.start+held.ms){
  const grip=scene.api.window.pixelCatDragV1.grip(scene.api.art.lifted,cat.facing);
  assert.equal(sample.cursor.shape,'grab');
  assert.equal(cat.x+grip[0]*recipe.scale,sample.cursor.x,'Cursor retains the released grip throughout the curved carry');
  assert.equal(cat.top+grip[1]*recipe.scale,sample.cursor.y);
 }
 for(const r of sceneCommands(scene.payload,sample))assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=recipe.width&&r.y+r.h<=recipe.height,'Including an entering/exiting cursor, all raster commands stay inside the export');
}
for(let i=scene.payload.frames.length-1;i>=0;i-=17)assert.deepEqual(scene.sample(i*scene.frameMs),scene.payload.frames[i],'Reverse seeking is deterministic');
const landed=scene.sample(drop.start+drop.ms-scene.frameMs).actors[0];
const carried=scene.sample(held.start+1000),carriedCat=carried.actors[0];
assert.deepEqual(carriedCat.shadow,{x:15,y:20,blur:7.5,opacity:.24},'Held shadow parameters come from native drag paint');
assert.equal(landed.shadow,undefined,'Native release removes the held shadow');
assert.ok(sceneCommands(scene.payload,carried).length>sceneCommands(scene.payload,{...carried,actors:[{...carriedCat,shadow:undefined}]}).length,'The held silhouette paints a blurred shadow');
assert.equal(recipe.cursorScale,1.75,'The simulated cursor is enlarged without changing its pointer path');
assert.ok(drop.dropPlan.duration<=drop.ms,'The scene allows the native landing to complete');
assert.equal(landed.x,drop.cat.to);
assert.equal(landed.airborne,false);
assert.equal(scene.sample(held.start+held.ms-scene.frameMs).actors[0].facing,-1,'The native pointer handler turns the carried cat towards leftward travel');
assert.equal(landed.facing,-1,'Landing preserves the drag-facing direction');
assert.equal(held.start,track.stages[0].ms,'The cursor interrupts scratching directly, without a scripted exit');
assert.equal(scene.sample(1800).actors[0].pose,'postScratch');
assert.ok(scene.sample(1800).cursor,'Cursor arrives while scratching is active');
assert.equal(scene.sample(1780).cursor,undefined);
assert.equal(recipe.furniture.length,1,'Only the cat and card remain');
assert.equal(recipe.floor.visible,false);
assert.equal(track.stages.find(s=>s.id==='return').cat.to-drop.cat.to,24*recipe.scale,'Drop is one body length away');
assert.ok(!sceneCommands(scene.payload,scene.sample(0)).some(r=>['#b69a7c','#8e755b','#a58a6d'].includes(r.c)),'The support and floor shadow are invisible');
assert.equal(landed.top+scene.api.window.pixelCatDragV1.bottom(landed.rows)*recipe.scale,recipe.ground);
assert.equal(JSON.stringify(scene.api.art.lifted),art,'Export leaves released artwork intact');
assert.equal(scene.payload.assets.temperatureTile.fictional,true,'The card contains fictional values');
assert.ok(scene.payload.frames.some(f=>f.actors[0].pose==='postScratch'));
const invalid=structuredClone(recipe);invalid.tracks[0].stages.find(s=>s.cat.kind==='drop').cat.to=NaN;
assert.throws(()=>compileScene(invalid),/finite landing/);
console.log('PASS: simulated cursor, native grip and landing, deterministic seeking, bounded pixels and seamless entity-card loop.');
