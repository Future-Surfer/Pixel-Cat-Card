import {test,expect} from '@playwright/test';
const seed=Number(process.env.PIXEL_CAT_TEST_SEED||20261120);
test.beforeEach(async({page})=>{
 page.__errors=[];page.on('pageerror',e=>page.__errors.push(e.message));page.on('console',m=>{if(m.type()==='error')page.__errors.push(m.text());});
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.addInitScript(seed=>{let state=seed>>>0;Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};},seed);
 await page.goto('/');await expect(page.locator('#bundle-status')).toContainText('loaded');
});
test.afterEach(async({page},info)=>{
  const actors=await page.locator('pixel-cat-home').evaluateAll(nodes=>nodes.map(a=>({id:a.config?.cat_id,paused:a.paused,suspended:a.suspended,frame:a.getAttribute('data-frame'),position:[a.x,a.y],motion:a.motion?.kind}))).catch(()=>[]);
 await info.attach('diagnostics',{body:Buffer.from(JSON.stringify({seed,project:info.project.name,errors:page.__errors,actors},null,2)),contentType:'application/json'});
 expect(page.__errors).toEqual([]);
});
async function placed(page){await expect.poll(()=>page.locator('#first').evaluate(a=>!!a.signature&&!a.layoutPaused&&!a.suspended)).toBe(true);}

test('an entity press spawns one selected gallery toy and expires it',async({page},info)=>{
 const iconOnly=info.project.name==='narrow';
 const cat=page.locator('#first'),peer=page.locator('#second');
 await placed(page);
 for(const actor of [cat,peer])await actor.evaluate((a,style)=>{
  a.setConfig({...a.config,show_controls:false,show_spawn_toy:true,spawn_toy_style:style,spawn_toy_button:'input_button.cat_toy',spawn_toy_kind:'toy_fish'});
  a.hass={states:{'input_button.cat_toy':{state:'unknown'}}};
 },iconOnly?'icon':undefined);
 await placed(page);
 await expect.poll(()=>peer.evaluate(a=>!!a.support&&!a.layoutPaused&&!a.suspended)).toBe(true);
 await cat.evaluate(a=>{
  const scene=a.ensurePropScene(), spawn=scene.spawn;
  scene.spawn=function(actor,...args){
   const pathTo=actor.pathTo;
   const invalidates=new Map([...this.members].map(cat=>[cat,cat.invalidate]));
   let routes=0, refreshes=0;
   actor.pathTo=function(...args){routes++;return pathTo.apply(this,args);};
   for(const [cat,invalidate] of invalidates)cat.invalidate=function(){refreshes++;return invalidate.call(this);};
   try{return spawn.call(this,actor,...args);}
   finally{
    actor.pathTo=pathTo;
    for(const [cat,invalidate] of invalidates)cat.invalidate=invalidate;
    if(args[2]===true)a.dataset.spawnWork=routes+':'+refreshes;
   }
  };
 });
 const stamp=new Date().toISOString();
 for(const actor of [cat,peer])await actor.evaluate((a,value)=>{
  a.hass={states:{'input_button.cat_toy':{state:value}}};
 },stamp);
 const fish=page.locator('canvas[data-asset-id="toy_fish"]');
 await expect(fish).toHaveCount(1);
 await expect(cat).toHaveAttribute('data-spawn-work','0:0');
 await expect(fish).toBeVisible();
 await expect(fish).toHaveAttribute('data-origin','ai');
 await cat.evaluate(a=>{
  const toy=a.propScene.props.find(p=>p.asset.id==='toy_fish');
  toy.householdUntil=performance.now()-1;
 });
 await expect(fish).toHaveCount(0);
 await expect(cat.getByRole('button',{name:'Pause',exact:true})).toBeHidden();
 const spawn=cat.getByRole('button',{name:'Add toy',exact:true});
 await expect(spawn).toHaveText(iconOnly?'':'Add toy');
 await expect(spawn.locator('svg')).toBeVisible();
 await spawn.click();
 await expect(fish).toHaveCount(1);
 expect(await cat.evaluate(a=>a.propScene.props.find(p=>p.asset.id==='toy_fish').householdUntil)).toBeGreaterThan(0);
 await cat.evaluate(a=>{delete a.config.spawn_toy_kind; a.propScene.clear();});
 for(let i=0;i<7;i++)await spawn.click();
 const gallery=await cat.evaluate(a=>a.propScene.props.filter(p=>p.householdUntil!==undefined).map(p=>p.asset.id));
 expect(new Set(gallery)).toEqual(new Set(['ball','toy_mouse','toy_fish','toy_yarn','toy_feather','toy_blue_ball','toy_crinkle_ball']));

});

test('gallery balls rotate on the floor and use the saved yarn revision',async({page})=>{
 await page.goto('/prototype/toy-motion-lab.html');
 const cat=page.locator('#world pixel-cat-home');
 await expect.poll(()=>cat.evaluate(a=>Boolean(a.support&&!a.layoutPaused))).toBe(true);
 const rebound=await cat.evaluate(()=>{
  const motion=window.pixelCatPropMotionV1;
  const scale=2,surface={id:'floor:top',left:0,right:300,top:200,el:document.body};
  const assets=[...window.pixelCatRoamingExtrasV1.dashboardProps,...window.pixelCatRoamingExtensionsV1.dashboardProps];
  const measure=id=>{
   const asset=assets.find(toy=>toy.id===id);
   const prop={asset,scale,node:{dataset:{}}};
   motion.launch(prop,surface,{x:100,y:surface.top-12*scale},0,0,'drop');
   let rise=0,firstRebound=false;
   for(let i=0;prop.flight&&i<180;i++){
    motion.step(prop,surface,1000/60,[surface]);
    if(prop.flight?.rebounds===1){
     firstRebound=true;
     rise=Math.max(rise,surface.top-prop.flight.y);
    }
   }
   return {rise,settled:firstRebound&&!prop.flight,bounces:Number(prop.node.dataset.bounces)};
  };
  return {orange:measure('ball'),blue:measure('toy_blue_ball')};
 });
 expect(rebound.orange).toMatchObject({settled:true,bounces:1});
 expect(rebound.blue.settled).toBe(true);
 expect(rebound.blue.bounces).toBeGreaterThanOrEqual(3);
 expect(rebound.blue.rise).toBeGreaterThan(3*rebound.orange.rise);
 for(const kind of ['toy_blue_ball','toy_crinkle_ball']){
  await page.getByRole('combobox',{name:'Toy',exact:true}).selectOption(kind);
  await page.getByRole('button',{name:'Drop one'}).click();
  const toy=page.locator('canvas[data-asset-id="'+kind+'"]');
  await expect.poll(()=>cat.evaluate(a=>a.propScene?.props[0]?.node.dataset.lastLanding)).toBeTruthy();
  const initial=await toy.evaluate(node=>node.toDataURL());
  await cat.evaluate(a=>{a.propScene.props[0].ballMotion={vx:26*a.scale};});
  await expect.poll(()=>toy.evaluate(node=>node.toDataURL())).not.toBe(initial);
  await expect.poll(()=>cat.evaluate(a=>a.propScene.props[0]?.ballMotion===null)).toBe(true);
  await expect.poll(()=>cat.evaluate(a=>a.propScene.props[0]?.flight)).toBeNull();
  await page.getByRole('button',{name:'Clear toys'}).click();
 }
 await page.getByRole('combobox',{name:'Toy',exact:true}).selectOption('toy_yarn');
 await page.getByRole('button',{name:'Drop one'}).click();
 await expect.poll(()=>cat.evaluate(a=>a.propScene?.props[0]?.asset.galleryRevision)).toBe(3);
 await expect(page.locator('canvas[data-asset-id="toy_yarn"]')).toHaveAttribute('data-origin','mixed');
});

test('the single-cat toy lab handles a burst and a pointer throw',async({page})=>{
 await page.goto('/prototype/toy-motion-lab.html');
 const cat=page.locator('#world pixel-cat-home');
 await expect.poll(()=>cat.evaluate(a=>!!a.support&&!a.layoutPaused)).toBe(true);
 await page.getByRole('combobox',{name:'Toy',exact:true}).selectOption('ball');
 await page.getByRole('button',{name:'Drop 20'}).click();
 const toys=page.locator('canvas[data-asset-id="ball"]');
 await expect(toys).toHaveCount(20);
 await expect.poll(()=>cat.evaluate(a=>a.propScene.props.every(p=>!p.flight))).toBe(true);
 const data=await cat.evaluate(a=>a.propScene.props.map(p=>[p.surfaceSuffix,p.node.dataset.pileContact||'']));
 expect(data.every(([surface])=>surface.includes('toy-lab-0'))).toBe(true);
 expect(new Set(data.map(([surface])=>surface)).size).toBe(1);
 await page.getByRole('button',{name:'Clear toys'}).click();
 await page.getByRole('button',{name:'Drop one'}).click();
 await expect(toys).toHaveCount(1);
 await expect.poll(()=>cat.evaluate(a=>!a.propScene.props[0]?.flight)).toBe(true);
 const box=await toys.boundingBox(), x=box.x+box.width/2, y=box.y+box.height/2;
 await page.mouse.move(x,y);
 await page.mouse.down();
 await page.mouse.move(x+35,y-33,{steps:4});
 await page.mouse.up();
 await expect(toys).toHaveAttribute('data-launch','throw');
 await expect.poll(()=>cat.evaluate(a=>a.propScene.props.length)).toBe(1);
});

test('the tree toy lab lets a mouse walk from the upper perch to a lower support',async({page})=>{
 await page.goto('/prototype/toy-motion-lab.html');
 await page.getByRole('combobox',{name:'Layout',exact:true}).selectOption('tree');
 const cat=page.locator('#world pixel-cat-home').first();
 await expect.poll(()=>cat.evaluate(a=>a.surfaces?.some(s=>s.tree===2)&&!a.layoutPaused)).toBe(true);
 await page.getByRole('button',{name:'Mouse on upper perch'}).click();
 const mouse=page.locator('canvas[data-asset-id="toy_mouse"]');
 await expect(mouse).toHaveCount(1);
 await expect(mouse).toHaveAttribute('data-launch','walk-off',{timeout:9000});
 await expect(mouse).toHaveAttribute('data-last-landing',/home:test-tree$/,{timeout:3000});
});

test('a cat chews a stationary fish into its torn gallery state',async({page})=>{
 await page.goto('/prototype/toy-motion-lab.html');
 const cat=page.locator('#world pixel-cat-home');
 await expect.poll(()=>cat.evaluate(a=>!!a.support&&!a.layoutPaused)).toBe(true);
 await cat.evaluate(a=>{a.config.toy_hunting=false;});
 await page.getByRole('combobox',{name:'Toy',exact:true}).selectOption('toy_fish');
 await page.getByRole('button',{name:'Drop one'}).click();
 const fish=page.locator('canvas[data-asset-id="toy_fish"]');
 await expect(fish).toHaveAttribute('data-motion','resting');
 await expect(fish).toHaveAttribute('data-toy-condition','pristine');
 const before=await fish.getAttribute('data-prop-id');
 const launched=await cat.evaluate(a=>{
  const toy=a.propScene.props.find(p=>p.asset.id==='toy_fish');
  const mouth=window.pixelCatMouthV1, surface=mouth.surface(a,toy), floor=a.home;
  const point=mouth.point(toy,surface), step=a.scale, t=performance.now();
  const plan=[1,-1].map(direction=>{
   const landing=Math.round((point.x-a.toyPaw(direction)*step)/step)*step;
   return {direction,landing,origin:landing-direction*12*step};
  }).find(p=>p.origin>=floor.min&&p.origin<=floor.max&&p.landing>=floor.min&&p.landing<=floor.max);
  if(!plan)return false;
  a.cancelPlay(t);a.route=[];a.motion=null;a.idle=null;a.support=floor;
  a.x=plan.origin;a.y=floor.top;
  a.ensureMood().random=()=>0;
  if(!a.startPlay(t,true,{id:toy.id,direction:plan.direction}))return false;
  toy.claimedBy=a.ownerKey;
  a.toyHunt={id:toy.id,started:t,forced:true,stage:'play'};
  Object.assign(a.play,{stage:'pounce',waitUntil:Infinity});
  return a.moveTo(plan.landing,floor.top,0,'jump',floor,t)!==false;
 });
 expect(launched).toBe(true);
 await expect(cat).toHaveAttribute('data-last-pounce-followup','chew',{timeout:9000});
 await expect(fish).toHaveAttribute('data-toy-condition','damaged',{timeout:9000});
 await expect(fish).toHaveAttribute('data-toy-variant','torn');
 await expect(fish).toHaveAttribute('data-prop-id',before);
 expect(await cat.evaluate(a=>a.mouthState.lastMeal)).toBeUndefined();
});

test('chewing yarn keeps its identity and lengthens the visible strand',async({page})=>{
 await page.goto('/prototype/toy-motion-lab.html');
 const cat=page.locator('#world pixel-cat-home');
 await expect.poll(()=>cat.evaluate(a=>!!a.support&&!a.layoutPaused)).toBe(true);
 await page.getByRole('combobox',{name:'Toy',exact:true}).selectOption('toy_yarn');
 await page.getByRole('button',{name:'Drop one'}).click();
 const yarn=page.locator('canvas[data-asset-id="toy_yarn"]'), strand=page.locator('canvas[data-yarn-tail]');
 await expect(strand).toHaveCount(1);
 const attachment=await cat.evaluate(a=>{
  const prop=a.propScene.props.find(p=>p.asset.id==='toy_yarn');
  const root=prop.yarnTail, visual=prop.visual;
  const offset=()=>{
   const ball=prop.node.getBoundingClientRect(),string=root.node.getBoundingClientRect();
   return [(ball.left-string.left)/prop.scale,(ball.top-string.top)/prop.scale];
  };
  const original=offset(), oldTranslate=visual.style.translate;
  visual.style.translate='13.25px -24.5px';
  const shifted=offset();
  visual.style.translate=oldTranslate;
  const centre=root.node.width/2;
  return {rootAlpha:root.context.getImageData(centre,centre,1,1).data[3],
    shared:prop.node.parentElement===visual&&root.node.parentElement===visual, centre, original, shifted};
 });
 expect(attachment.rootAlpha).toBe(255);
 expect(attachment.shared).toBe(true);
 for(const [i,distance] of attachment.original.entries()){
  expect(distance).toBeCloseTo(attachment.centre-3,2);
  expect(attachment.shifted[i]).toBeCloseTo(distance,2);
 }
 await expect(yarn).toHaveAttribute('data-motion','resting');
 await expect(yarn).toHaveAttribute('data-tail-support','surface');
 const footprint=await cat.evaluate(a=>{
  const prop=a.propScene.props.find(p=>p.asset.id==='toy_yarn'), tail=prop.yarnTail;
  const {width,height}=tail.node, rgba=tail.context.getImageData(0,0,width,height).data;
  let lowest=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(rgba[(y*width+x)*4+3])lowest=y;
  return Math.abs(tail.node.getBoundingClientRect().top+(lowest+1)*prop.scale-prop.node.getBoundingClientRect().bottom);
 });
 expect(footprint).toBeLessThan(.1);
 const id=await yarn.getAttribute('data-prop-id');
 const lengthBefore=await cat.evaluate(a=>a.propScene.props.find(p=>p.asset.id==='toy_yarn').yarnTail.key.split(':').at(-1));
 await page.getByRole('button',{name:'Offer toy to chew'}).click();
 await expect(yarn).toHaveAttribute('data-toy-variant','unwound',{timeout:9000});
 await expect(yarn).toHaveAttribute('data-prop-id',id);
 const damagedColours=await cat.evaluate(a=>[...new Set(a.propScene.props.find(p=>p.asset.id==='toy_yarn').asset.pixels.flat().filter(Boolean))].sort());
 expect(damagedColours).toEqual(['#4f2f11','#f3a65e']);
 expect(lengthBefore).toBe('13');
 await expect.poll(()=>cat.evaluate(a=>a.propScene.props.find(p=>p.asset.id==='toy_yarn').yarnTail.key.split(':').at(-1))).toBe('18');
 await page.getByRole('button',{name:'Clear toys'}).click();
 await expect(strand).toHaveCount(0);
});

async function scratchFocus(page){
 await page.getByRole('button',{name:'Set up edge scratching',exact:true}).click();await placed(page);
 await expect.poll(()=>page.locator('#first').evaluate(a=>!a.needsMeasure&&!a.layoutPaused&&a.verticalCardRects?.some(s=>s.el?.id==='scratch-wall'))).toBe(true);
 // Establish a supported starting stance; this journey exercises the real scratch approach, not travel from home.
 await page.locator('#first').evaluate(a=>{const floor=a.surfaces.find(s=>s.el?.getAttribute?.('aria-label')==='Shared floor'),wall=document.querySelector('#scratch-wall').getBoundingClientRect();a.social?.finish('fixture start');a.motion=null;a.route=[];a.support=floor;a.x=Math.max(floor.min,Math.min(floor.max,wall.left-24*a.scale));a.y=floor.top;a.idle=null;a.deadline=performance.now()+4000;});
 await page.locator('#edge-lab').getByRole('combobox').selectOption('edgeScratch');
 await expect.poll(()=>page.locator('#first').evaluate(a=>a.social?.episode?.kind==='vertical-scratch'&&a.social.episode.stage==='stroke'&&!!a.social.episode.contacts),{timeout:15000}).toBe(true);
 expect(await page.locator('#first').evaluate(a=>a.social.episode.prop.visualOwner.id)).toBe('scratch-wall');
}

test('packaged bundle paints independent adult and kitten actors',async({page})=>{
 await placed(page);await expect(page.locator('pixel-cat-home')).toHaveCount(2);
 const scales=await page.locator('pixel-cat-home').evaluateAll(nodes=>nodes.map(a=>a.scale));expect(scales[1]).toBe(scales[0]/2);
 await expect(page.locator('#first').getByRole('button',{name:'Pause',exact:true})).toBeVisible();
 await expect.poll(()=>page.locator('#first').evaluate(a=>a.svg.querySelectorAll('rect').length)).toBeGreaterThan(0);
});

test('a seated cat can choose the authored back-roll on an open home floor',async({page})=>{
 const cat=page.locator('#first');
 await cat.evaluate(a=>a.setConfig({...a.config,include_bed:false,include_bowl:false,show_scratching_post:false,mood_behaviour:true}));
 await placed(page);
 await cat.evaluate(a=>{
  const home=a.home,rows=a.dragBinding.art.sit,t=performance.now();
  a.support=home;
  a.x=(home.min+home.max)/2;
  a.y=home.top;
  a.facing=1;
  a.motion=null;
  a.route=[];
  a.deadline=t+10000;
  a.idle={pose:'sit',rows,start:t-1200,poseUntil:t,support:home.id,placement:{x:a.x,top:a.y-24*a.scale},contactX:a.x+14*a.scale};
  a.ensureMood().random=()=>0;
 });
 await expect(cat).toHaveAttribute('data-frame',/^idle-backRoll-/);
 await expect(cat).toHaveAttribute('data-sequence-id','1e45b460-9a78-46eb-b96d-4dbe33f02801');
 expect(await cat.evaluate(a=>a.support===a.home)).toBe(true);
});

async function checkReportedCards(page, viewTag) {
  await page.evaluate(viewTag => {
   document.querySelector('#world').remove();
   const view = document.createElement(viewTag);
   const cards = view.attachShadow({mode:'open'});
   cards.innerHTML = '<style>:host{display:block}#roster{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}</style><div id="roster"></div>';
   document.querySelector('#mount').append(view);
   const config = {
    type:'custom:pixel-cat-home', life_stage:'adult', name:'Smudge', color:'#000000',
    primary_home:true, bed_style:'box', arrival:'igloo', show_controls:false, debug_labels:false,
    mood_behaviour:true, social_behaviour:true, interaction_behaviour:true, dashboard_props:true,
    prop_reactions:true, landing_reactions:true, startle_followups:true, test_cat_tree:true,
    card_climbing:true, native_vertical_surfaces:true, debug_mood:true, settling_mode:'default',
    shared_home_surfaces:false, cat_id:'smudge', bed_primary_color:'#70818d', floor_shadow:false,
    toy_balls:2, temperament:{boldness:0.25, patience:0.25}
   };
   const roster = cards.querySelector('#roster');
   for (let index = 0; index < 4; index++) {
    const cat = document.createElement(config.type.slice(7));
    cat.setConfig(index === 0 ? config : {...config, cat_id:`companion-${index}`, name:`Companion ${index}`});
    cat.hass = {states:{}};
    roster.append(cat);
   }
  }, viewTag);
  const cats = page.locator(`${viewTag} pixel-cat-home`);
  const actorStatus = () => cats.evaluateAll(actors => actors.map(cat => ({
   world: cat.root?.localName, grid: cat.getGridOptions(), masonry: cat.getCardSize(),
   painted: !!cat.signature && !cat.suspended && getComputedStyle(cat.layer).visibility === 'visible' &&
    getComputedStyle(cat.layer).opacity === '1' && !!cat.svg.querySelector('rect')
  })));
  const expected = Array.from({length:4}, () => ({
   world:viewTag, grid:{columns:6, rows:'auto', min_columns:3}, masonry:2, painted:true
  }));
  await expect.poll(actorStatus).toEqual(expected);
  await cats.evaluateAll(actors => {
   for (const cat of actors) {
    const layer = cat.layer;
    for (const state of ['19','20','21']) cat.hass = {states:{'sensor.temperature':{state}}};
    if (cat.layer !== layer) throw new Error('An entity update remounted the cat');
   }
  });

  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(cats.locator('[data-reduced-motion-cat]:visible')).toHaveCount(4);
  await expect(cats.locator('[data-reduced-motion-notice]:visible')).toHaveCount(4);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect.poll(actorStatus).toEqual(expected);

  const layersBeforeDetach = await page.locator(viewTag).evaluate(view => {
   window.detachedView = view;
   const layers = [...view.shadowRoot.querySelectorAll('pixel-cat-home')].map(cat => cat.layer);
   view.remove();
   return layers.map(layer => layer.isConnected);
  });
  expect(layersBeforeDetach).toEqual([false, false, false, false]);
  await page.evaluate(() => document.querySelector('#mount').append(window.detachedView));
  await expect.poll(actorStatus).toEqual(expected);
}

test('four cats with the reported settings survive the Sections lifecycle', async ({page}) => {
 await checkReportedCards(page, 'hui-sections-view');
});

test('four cats with the reported settings survive the Masonry lifecycle', async ({page}) => {
 await checkReportedCards(page, 'hui-masonry-view');
});

test('entity clicks open More Info without looking up cat routes', async ({page}) => {
 await placed(page);
 await page.evaluate(() => {
  const tile = document.createElement('hui-tile-card');
  const shadow = tile.attachShadow({mode:'open'});
  shadow.innerHTML = '<ha-card><span role="button" tabindex="0">Temperature</span><p>Ordinary surface</p></ha-card>';
  const card = shadow.querySelector('ha-card');
  card.style.cssText = 'display:block;position:absolute;bottom:20px;right:25px;width:200px;height:80px;background:white';
  const dialog = document.createElement('ha-more-info-dialog');
  dialog.hidden = true;
  dialog.innerHTML = '<section role="dialog" aria-modal="true" aria-label="Temperature details">19 °C</section>';
  dialog.querySelector('section').style.cssText = 'position:fixed;top:12px;right:12px;background:white;padding:8px';
  shadow.querySelector('[role="button"]').addEventListener('click', () => {dialog.hidden = false;});
  document.querySelector('.stage').append(tile);
  document.body.append(dialog);
  const cats = [...document.querySelectorAll('pixel-cat-home')];
  window.routesDuringClicks = [];
  let routes = 0;
  // Count only the lookup for this test surface, regardless of autonomous route work.
  window.addEventListener('click', () => {
   routes = 0;
   for (const cat of cats) cat.surfaces = [...cat.surfaces.filter(s => s.el !== card),{el:card,id:'fixture-tile'}];
  }, {capture:true});
  for (const cat of cats) {
   const pathTo = cat.pathTo;
   cat.pathTo = function (...args) {
    if (args[0]?.id !== 'fixture-tile') return pathTo.apply(this,args);
    routes++;
    return null;
   };
  }
  document.addEventListener('click', () => {window.routesDuringClicks.push(routes);});
 });
 await page.getByText('Ordinary surface',{exact:true}).click();
 await page.getByRole('button',{name:'Temperature', exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Temperature details'})).toBeVisible();
 expect(await page.evaluate(() => window.routesDuringClicks)).toEqual([2,0]);
 await expect.poll(() => page.locator('#first').evaluate(cat => !cat.suspended && cat.layer.style.visibility === 'visible')).toBe(true);
});

test('real editor saves, reloads and preserves unknown YAML settings',async({page})=>{
 await page.getByRole('button',{name:'Edit cat',exact:true}).click();
 await page.locator('#editor').getByLabel('Name',{exact:true}).fill('Nori');
 await page.locator('#editor').getByLabel('Name',{exact:true}).press('Tab');
 await expect.poll(()=>page.locator('#editor').evaluate(e=>e.config.name)).toBe('Nori');
 await page.getByRole('button',{name:'Save and close',exact:true}).click();await expect(page.locator('#saved-config')).toContainText('Nori');
 await page.reload();await expect(page.locator('#saved-config')).toContainText('Nori');await expect(page.locator('#saved-config')).toContainText('preserve-me');
 await page.getByRole('button',{name:'Edit cat',exact:true}).click();await expect(page.locator('#editor').getByLabel('Name',{exact:true})).toHaveValue('Nori');
});
test('manual Pause survives cached view leave and reconnect',async({page})=>{
 await placed(page);await page.locator('#first').getByRole('button',{name:'Pause',exact:true}).click();
 await expect(page.locator('#first').getByRole('button',{name:'Resume',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Leave dashboard',exact:true}).click();await expect(page.locator('pixel-cat-home')).toHaveCount(0);
 await page.getByRole('button',{name:'Return to dashboard',exact:true}).click();await expect(page.locator('pixel-cat-home')).toHaveCount(2);
 await expect.poll(()=>page.locator('#first').evaluate(a=>a.href===location.pathname&&!a.suspended&&a.paused)).toBe(true);
 await page.locator('#first').getByRole('button',{name:'Resume',exact:true}).click();await placed(page);
});
test('theme and viewport reflow retain usable actors and Pause',async({page})=>{
 await placed(page);await page.locator('#first').getByRole('button',{name:'Pause',exact:true}).click();
 await page.getByRole('button',{name:'Toggle theme',exact:true}).click();await expect(page.locator('body')).toHaveClass('dark');
 const v=page.viewportSize();await page.setViewportSize({width:v.width-40,height:v.height-50});
 await expect.poll(()=>page.locator('#first').evaluate(a=>!a.layoutPaused&&a.paused&&Number.isFinite(a.x)&&Number.isFinite(a.y))).toBe(true);
 await expect(page.locator('#first').getByRole('button',{name:'Resume',exact:true})).toBeVisible();
});
test('dashboard resize keeps cats opaque and stops watching former surfaces',async({page})=>{
 await placed(page);
 const result=await page.evaluate(async()=>{
  const world=document.querySelector('#world'),floor=document.querySelector('article'),cats=[...world.querySelectorAll('pixel-cat-home')];
  const layout=()=>window.pixelCatLayoutV1.report(world);
  const until=async predicate=>{const deadline=performance.now()+3000;while(!predicate()){if(performance.now()>deadline)throw Error('Layout condition timed out');await new Promise(requestAnimationFrame);}};
  await until(()=>cats.every(a=>!a.needsMeasure&&a.surfaces.some(s=>s.el===floor)));
  const original=layout().generation;
  floor.style.height='85px';
  await until(()=>layout().generation>original&&cats.every(a=>a.layoutPaused));
  const opacity=cats.map(a=>getComputedStyle(a.layer).opacity);
  await until(()=>cats.every(a=>!a.layoutPaused));
  floor.removeAttribute('data-cat-surface');
  for(const cat of cats)cat.invalidate();
  await until(()=>cats.every(a=>!a.cardPanelElements.includes(floor)&&!a.needsMeasure));
  const before=layout().generation;
  floor.style.height='100px';
  for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);
  return {opacity, before, after:layout().generation};
 });
 expect(result.opacity).toEqual(['1','1']);
 expect(result.after).toBe(result.before);
});

test('reduced motion keeps a still cat visible and resumes roaming when cleared',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.reload();
 // The fixture uses fixed card positions. Leave room for the notice above the next card.
 await page.addStyleTag({content:'#second-host{top:220px}'});
 await page.locator('#first').evaluate(a=>a.setConfig({...a.config,bed_style:'box',arrival:'igloo'}));
 await page.locator('#second').evaluate(a=>a.setConfig({...a.config,show_controls:false}));
 const first=page.locator('#first'),sprite=first.locator('[data-reduced-motion-cat]');
 const notice=first.locator('[data-reduced-motion-notice]');
 const secondNotice=page.locator('#second').locator('[data-reduced-motion-notice]');
 await expect(notice).toBeVisible();
 await expect(notice).toContainText('Reduce Motion is on. Your cat stays still.');
 await expect(notice).toContainText('accessibility settings');
 await expect(secondNotice).toBeVisible();
 await expect(sprite).toBeVisible();
 await expect(first.locator('[data-cat-bed]')).toBeVisible();
 await expect.poll(()=>first.evaluate(a=>a.suspended&&a.layer?.style.visibility==='hidden'&&!a.motion&&!a.boxBed)).toBe(true);
 const bounds=await sprite.boundingBox();
 await first.getByRole('button',{name:'Pause',exact:true}).click();
 await expect(first.getByRole('button',{name:'Resume',exact:true})).toBeVisible();
 await expect(sprite).toBeVisible();
 expect(await sprite.boundingBox()).toEqual(bounds);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await expect(sprite).toBeHidden();
 await expect(notice).toBeHidden();
 await expect(secondNotice).toBeHidden();
 await expect.poll(()=>first.evaluate(a=>a.paused&&!a.suspended&&a.layer?.style.visibility==='visible')).toBe(true);
 await first.getByRole('button',{name:'Resume',exact:true}).click();
 await placed(page);
});
test('pointer pickup and Escape cancellation preserve manual Pause',async({page})=>{
 await placed(page);await page.locator('#first').getByRole('button',{name:'Pause',exact:true}).click();
 const box=await page.locator('#first').evaluate(a=>{const r=a.svg.querySelector('rect').getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};});expect(box.width).toBeGreaterThan(0);
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+40,box.y-20,{steps:5});
 await expect.poll(()=>page.locator('#first').evaluate(a=>!!a.userHeld)).toBe(true);
 await page.keyboard.press('Escape');await page.mouse.up();
 await expect.poll(()=>page.locator('#first').evaluate(a=>!a.userHeld&&!a.dragState&&a.paused)).toBe(true);
});

test('a crowded shared tree platform still accepts another cat',async({page})=>{
 await page.setViewportSize({width:page.viewportSize().width,height:1300});
 await placed(page);
 await page.addStyleTag({content:'#second-host{top:290px}.stage{height:925px}.stage>article{top:860px}'});
 const first=page.locator('#first'),second=page.locator('#second'),third=page.locator('#third');
 await second.evaluate(a=>a.setConfig({...a.config,life_stage:'adult',post_type:'tree'}));
 await first.evaluate(a=>{
  const host=document.createElement('section');
  host.className='home';
  host.style.top='620px';
  const cat=document.createElement('pixel-cat-home');
  cat.id='third';
  cat.setConfig({...a.config,cat_id:'browser-olive',name:'Olive'});
  host.append(cat);
  document.querySelector('.stage').append(host);
 });
 const guest='guest-tree:browser-pip:2',own='home:test-tree:upper';
 for(const cat of [first,third])await expect.poll(()=>cat.evaluate((a,id)=>!a.layoutPaused&&a.surfaces.some(s=>s.id===id),guest)).toBe(true);
 for(const cat of [second,third])await cat.getByRole('button',{name:'Pause',exact:true}).click({timeout:5000});
 const drop=async(cat,id,edge)=>{
  const points=await cat.evaluate((a,{id,edge})=>{
   a.support=a.home;a.x=a.home.min+30*a.scale;a.y=a.home.top;a.motion=null;a.route=[];a.idle=null;a.deadline=performance.now()+10000;
   a.facing=1;a.draw(a.dragBinding.art.stand);
   const ink=a.svg.querySelectorAll('g rect');
   const pixel=ink[Math.floor(ink.length/2)].getBoundingClientRect(),perch=a.surfaces.find(s=>s.id===id);
   const [x,y]=window.pixelCatDragV1.grip(a.dragBinding.art.lifted,1);
   return {start:[pixel.x+pixel.width/2,pixel.y+pixel.height/2],drop:[perch[edge]+x*a.scale,perch.top-(25-y)*a.scale]};
  },{id,edge});
  await page.mouse.move(...points.start);
  await page.mouse.down();
  await page.mouse.move(...points.drop,{steps:8});
  await expect.poll(()=>cat.evaluate(a=>a.dragState?.target?.surface.id)).toBe(id);
  await page.mouse.up();
  await expect.poll(()=>cat.evaluate((a,id)=>!a.userHeld&&a.support?.id===id&&a.y===a.support.top&&a.idle?.pose==='sit',id)).toBe(true);
 };
 await drop(first,guest,'min');
 expect(await first.evaluate(a=>a.placementInterest?.kind)).toBe('tree');
 await first.getByRole('button',{name:'Pause',exact:true}).click();
 await drop(second,own,'max');
 expect(await page.evaluate(()=>{
  const [first,second]=['#first','#second'].map(id=>document.querySelector(id)),a=first.svg.querySelector('g').getBoundingClientRect(),b=second.svg.querySelector('g').getBoundingClientRect();
  return first.support.el===second.support.el&&first.y===second.y&&a.right<=b.left+.5;
 })).toBe(true);
 await drop(third,guest,'min');
 expect(await page.evaluate(()=>{
  const [first,second,third]=['#first','#second','#third'].map(id=>document.querySelector(id));
  return [first,second].every(cat=>cat.support.el===third.support.el&&cat.y===third.y);
 })).toBe(true);
 await second.evaluate(a=>a.setConfig({...a.config,shared_home_surfaces:false}));
 await expect.poll(()=>first.evaluate(a=>!a.layoutPaused&&!a.surfaces.some(s=>s.treeOwner?.config.cat_id==='browser-pip'))).toBe(true);
});

test('Natural behaviour stays idle and transparent dialogs leave cats visible',async({page})=>{
 await placed(page);
 await page.evaluate(()=>{
  const lab=document.createElement('pixel-cat-behaviour-lab');
  lab.id='natural-lab';
  document.querySelector('#world').append(lab);
  const other=document.createElement('ha-card');
  other.id='unrelated-dialog';
  other.innerHTML='<div role="dialog" aria-modal="true" style="opacity:0;width:200px;height:60px">Invisible dialog</div>';
  document.querySelector('#world').append(other);
  for(const cat of document.querySelectorAll('pixel-cat-home'))cat.invalidate();
 });
 const lab=page.locator('#natural-lab'),first=page.locator('#first');
 await expect(lab.getByRole('combobox')).toHaveValue('');
 await expect.poll(()=>lab.evaluate(a=>a.timer==null)).toBe(true);
 await expect.poll(()=>first.evaluate(a=>!a.needsMeasure&&!a.layoutPaused&&
  !a.surfaces.some(s=>s.el===document.querySelector('#natural-lab').shadowRoot.querySelector('ha-card'))&&
  !a.blocked()&&a.layer.style.visibility==='visible')).toBe(true);
 await page.locator('#unrelated-dialog').evaluate(a=>{a.firstElementChild.style.opacity='1';});
 await expect.poll(()=>first.evaluate(a=>a.suspended&&a.layer.style.visibility==='hidden')).toBe(true);
 await page.locator('#unrelated-dialog').evaluate(a=>a.remove());
 await placed(page);
});

test('edge scratch focus plants real paws and completes after Pause and Resume',async({page},info)=>{
 await scratchFocus(page);
 await page.screenshot({path:info.outputPath('edge-scratch.png'),fullPage:true});
 expect(await page.locator('#first').evaluate(a=>[a.config.climbing,a.config.card_climbing])).toEqual([false,false]);
 await page.locator('#first').getByRole('button',{name:'Pause',exact:true}).click();
 const clock=await page.locator('#first').evaluate(a=>a.social.clock);await page.waitForTimeout(250);
 expect(await page.locator('#first').evaluate(a=>a.social.clock)).toBe(clock);
 await page.locator('#first').getByRole('button',{name:'Resume',exact:true}).click();
 await expect(page.locator('#edge-lab')).toContainText('Completed: 1',{timeout:15000});
 await page.locator('#edge-lab').getByRole('combobox').selectOption('');
 await expect.poll(()=>page.locator('#first').evaluate(a=>!a.labScratch&&!a.social?.episode)).toBe(true);
});

test('removed scratch edge releases its claim and cancels the focused episode',async({page})=>{
 await scratchFocus(page);
 await page.locator('#first').evaluate(a=>{window.fixtureScratchProp=a.social.episode.prop;window.fixtureScratchProp.visualOwner.remove();a.invalidate();});
 await expect.poll(()=>page.locator('#first').evaluate(a=>!a.labScratch&&!a.social?.episode&&!window.fixtureScratchProp.claimedBy),{timeout:15000}).toBe(true);
 await expect(page.locator('#edge-lab')).toContainText('Interrupted: 1');
 await expect(page.locator('#edge-lab')).toContainText('Completed: 0');
});
