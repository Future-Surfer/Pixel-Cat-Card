import {test, expect} from '@playwright/test';

const knock = home => home.getByRole('button', {name: 'Invite a guest through the cat flap'});
const guests = home => home.locator('[data-flap-guest]');

test('the hallway admits independent guests and keeps resident controls on the resident', async ({page}) => {
  test.slow();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install();
  await page.goto('/prototype/cat-flap-lab.html');
  const miso = page.locator('#miso'), juno = page.locator('#juno'), pip = page.locator('#pip');
  await expect(knock(pip)).toHaveCount(0);
  await expect(miso).toHaveAttribute('data-cat-id', 'flap-lab-miso');
  await expect(juno).toHaveAttribute('data-cat-id', 'flap-lab-juno');
  await page.clock.runFor(250);
  await miso.getByRole('button', {name: 'Add toy'}).click();
  await knock(miso).evaluate(button => {
    const random = Math.random;
    Math.random = () => .5;
    button.click();
    button.click();
    button.click();
    setTimeout(() => { Math.random = random; }, 1500);
  });
  await knock(juno).click();
  await expect(guests(miso)).toHaveCount(3);
  await expect(guests(juno)).toHaveCount(1);
  await page.clock.runFor(4000);

  const state = await miso.evaluate(host => {
    const cats = [...document.querySelectorAll('pixel-cat-home')].flatMap(card => [...card.shadowRoot.querySelectorAll('[data-flap-guest]')]);
    const all = [host, ...cats];
    return {
      ids: all.map(cat => cat.ownerKey),
      phases: cats.map(cat => cat.flapGuest.phase),
      visitingFor: cats.map(cat => cat.flapGuest.expires - performance.now()),
      sharedBall: cats.every(cat => cat.propScene === host.propScene) && host.propScene.props.some(prop => prop.asset.id === 'ball'),
      independent: new Set(cats.map(cat => cat.social)).size === cats.length &&
        cats.every(cat => cat.social && cat.config.color && cat.social.traits.boldness === cat.config.temperament.boldness),
      visible: cats.every(cat => cat.layer.style.visibility === 'visible' && !cat.layer.style.clipPath),
    };
  });
  expect(new Set(state.ids).size).toBe(5);
  expect(state.phases).toEqual(Array(4).fill('visiting'));
  expect(state.visitingFor.every(ms => ms > 295000 && ms <= 600000)).toBe(true);
  expect(state.sharedBall).toBe(true);
  expect(state.independent).toBe(true);
  expect(state.visible).toBe(true);

  await miso.getByRole('button', {name: 'Pause', exact: true}).click();
  expect(await miso.evaluate(cat => cat.paused && [...cat.shadowRoot.querySelectorAll('[data-flap-guest]')].every(guest => !guest.paused))).toBe(true);
  await miso.getByRole('button', {name: 'Come home', exact: true}).evaluate(button => {
    const cat = button.getRootNode().host;
    button.click();
    if (cat.command !== 'home' || [...cat.shadowRoot.querySelectorAll('[data-flap-guest]')].some(guest => guest.command === 'home')) {
      throw new Error('Come home must address the resident only');
    }
  });

  async function expireFrom(surfaceId, index) {
    await guests(miso).nth(index).evaluate((guest, id) => {
      // Start each timed departure from a known support. Use the normal planner to get back.
      const surface = guest.surfaces.find(s => s.id === id);
      if (!surface) throw new Error('Missing departure support ' + id);
      guest.social.finish('lab setup');
      guest.cancelPlay();
      window.pixelCatMouthV1.cancel(guest);
      guest.previewPose = null;
      guest.motion = guest.idle = guest.command = guest.goal = null;
      guest.route = [];
      guest.support = surface;
      const door = guest.flapGuest.host.shadowRoot.querySelector('[data-cat-flap] button span').getBoundingClientRect();
      const threshold = Math.ceil((door.left + door.width / 2) / guest.scale) * guest.scale - guest.size;
      guest.x = id === 'home' ? Math.max(surface.min, Math.min(surface.max, threshold)) : surface.max;
      guest.y = surface.top;
      guest.flapGuest.expires = performance.now();
    }, surfaceId);
  }
  await expireFrom('home', 0);
  await page.clock.runFor(6500);
  await expect(guests(miso)).toHaveCount(2);
  await expect(guests(juno)).toHaveCount(1);
  expect(await page.evaluate(id => [...document.querySelectorAll('[data-pixel-cat-overlay]')].some(layer => layer.dataset.pixelCatOverlay === id),state.ids[1])).toBe(false);
  await expireFrom('home-toys:flap-lab-miso', 0);
  await page.clock.runFor(15000);
  await expect(guests(miso)).toHaveCount(1);
  const cleanup = await miso.evaluate(cat => {
    const guest = cat.shadowRoot.querySelector('[data-flap-guest]'), scene = guest.propScene;
    const oldButton = cat.shadowRoot.querySelector('[data-cat-flap] button');
    const removed = new Set();
    const remove = EventTarget.prototype.removeEventListener;
    const cancel = window.cancelAnimationFrame;
    const raf = guest.raf;
    let cancelledFrame = false;
    EventTarget.prototype.removeEventListener = function(type, listener, options) {
      if (listener === guest.onLayout || listener === guest.onCardClick) removed.add(type);
      return remove.call(this, type, listener, options);
    };
    window.cancelAnimationFrame = id => { if (id === raf) cancelledFrame = true; return cancel(id); };
    try {
      cat.setConfig({...cat.config, cat_flap:false});
      oldButton.click();
    } finally {
      EventTarget.prototype.removeEventListener = remove;
      window.cancelAnimationFrame = cancel;
    }
    return {
      removed: !guest.isConnected && !guest.active && !guest.layer.isConnected,
      leftScene: !scene.members.has(guest), releasedButton: oldButton.onclick === null,
      cancelledFrame, removedListeners: ['click','resize','scroll','visibilitychange','popstate'].every(type => removed.has(type)),
    };
  });
  expect(cleanup).toEqual({removed:true,leftScene:true,releasedButton:true,cancelledFrame:true,removedListeners:true});
  await juno.evaluate(host => host.remove());
  await page.clock.runFor(1000);
  await expect(page.locator('[data-flap-guest]')).toHaveCount(0);
  expect(await page.locator('[data-pixel-cat-overlay^=":flap-guest-"]').count()).toBe(0);
  expect(errors).toEqual([]);
});

test('a flap stays closed with reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/prototype/cat-flap-lab.html');
  const miso = page.locator('#miso');
  await knock(miso).click();
  await expect(guests(miso)).toHaveCount(0);
  await expect(miso.locator('[data-cat-flap]')).toHaveAttribute('data-cat-flap', 'closed');
});

test('an invited guest can bat the same ball placed by the resident', async ({page}) => {
  await page.clock.install();
  await page.goto('/prototype/cat-flap-lab.html');
  const miso = page.locator('#miso');
  await knock(miso).evaluate(button => {
    const random = Math.random;
    Math.random = () => .5;
    button.click();
    setTimeout(() => { Math.random = random; }, 1500);
  });
  await page.clock.runFor(3800);
  await miso.getByRole('button', {name:'Add toy'}).click();
  await page.clock.runFor(2100);

  const guest = guests(miso).first();
  // Hold the lab residents while the guest makes its normal toy decision.
  await guest.evaluate(cat => {
    for (const actor of cat.propScene.members) if (actor !== cat) actor.paused = true;
    cat.motion = null;
    cat.goal = cat.command = cat.play = null;
    cat.route = [];
    cat.social.finish('lab setup');
    cat.ensureMood().random = () => 0.1;

    cat.deadline = performance.now() + 15000;
    cat.idle = {contactX:cat.x+12*cat.scale, pose:'sit', support:cat.support.id, start:performance.now(), poseUntil:performance.now()+15000};
  });
  const id = await guest.evaluate(cat => {
    const ball = cat.propScene.props.find(prop => prop.asset.id === 'ball');
    // Exercise the same diagnostic action an ordinary cat exposes.
    [...cat.shadowRoot.querySelectorAll('button')].find(button => button.textContent === 'Bat a ball').click();
    return ball.id;
  });
  await expect(guest).toHaveAttribute('data-toy-target', id, {timeout:2500});
  await page.clock.runFor(22000);
  await expect(guest).toHaveAttribute('data-last-ball-bat', id, {timeout:2500});
});

test('the flap shares the primary floor and follows the card theme', async ({page}) => {
  await page.clock.install();
  await page.goto('/prototype/cat-flap-lab.html');
  const home = page.locator('#miso');
  await home.evaluate(cat => cat.setConfig({...cat.config, post_type:'tree', show_controls:false, show_scratching_post:true}));
  await page.clock.runFor(1000);
  await expect(home.getByRole('button', {name:'Sway the hanging ball'})).toBeVisible();
  const button = knock(home);
  const layout = await button.evaluate(node => {
    const host = node.getRootNode().host;
    host.style.setProperty('--primary-text-color', '#252525');
    const dock = host.shadowRoot.querySelector('.dock'), outline = node.querySelector('.flap-outline');
    const light = getComputedStyle(outline).backgroundColor;
    host.style.setProperty('--primary-text-color', '#e4e4e4');
    const dark = getComputedStyle(outline).backgroundColor;
    const rect = node.getBoundingClientRect();
    const tree = dock.querySelector('[aria-label="Cat tree with hanging ball"]');
    return {treeClear:rect.right < tree.getBoundingClientRect().left, light, dark, width:rect.width, height:rect.height,
      inDock:node.closest('.dock') === dock, sameBaseline:Math.abs(rect.bottom - dock.getBoundingClientRect().bottom) <= 1,
      hasMask:getComputedStyle(outline).maskImage.startsWith('url(')};
  });
  expect(layout).toMatchObject({light:'rgb(37, 37, 37)', dark:'rgb(228, 228, 228)',
    inDock:true, sameBaseline:true, hasMask:true, treeClear:true});
  expect(layout.width).toBeGreaterThanOrEqual(44);
  expect(layout.height).toBeGreaterThanOrEqual(44);
  await home.getByRole('button', {name:'Sway the hanging ball'}).click();
  await button.click();
  const guest = guests(home).first();
  await guest.evaluate(cat => { cat.layer.style.right = '100px'; });
  await expect.poll(() => guest.evaluate(cat => cat.flapGuest.phase)).toBe('entering');
  await page.clock.runFor(120);
  expect(await guest.evaluate(cat => {
    const frame=cat.flapGuest.host.shadowRoot.querySelector('.flap-art').getBoundingClientRect();
    return cat.svg.style.clipPath.startsWith('path(') &&
      Math.abs(cat.flapGuest.shadow.edge-(frame.left+frame.width*(cat.flapGuest.shadow.rightward?11:3)/14))<.01;
  })).toBe(true);
  await guest.evaluate(cat => { cat.layer.style.right = '0'; });
  await page.clock.runFor(3800);
  expect(await guest.evaluate(cat => {
    const host = cat.flapGuest.host;
    return cat.home.rectNode === host.home.rectNode && cat.home.top === host.home.top &&
      cat.home.el === host.home.el && cat.support?.top === host.home.top;
  })).toBe(true);
  await expect.poll(() => guest.evaluate(cat => cat.flapGuest.phase)).toBe('visiting');
  await guest.evaluate(cat => { cat.paused = true; });
  const pickup = await guest.evaluate(cat => {
    const floor = cat.home;
    const landingXs = [.42,.58,.28,.68].map(fraction => floor.left + (floor.right - floor.left) * fraction);
    const boxes = [...cat.svg.querySelectorAll('rect')].map(rect => rect.getBoundingClientRect());
    const pixel = boxes.find(rect => rect.width && rect.height &&
      document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('svg') === cat.svg);
    if (!pixel) throw new Error('Guest has no visible pickup pixel');
    const [, gripY] = window.pixelCatDragV1.grip(cat.dragBinding.art.lifted, cat.facing);
    return {fromX:pixel.x + pixel.width / 2, fromY:pixel.y + pixel.height / 2,
      landingXs, y:floor.top - (24 - gripY) * cat.scale - 8};
  });
  await page.mouse.move(pickup.fromX, pickup.fromY);
  await page.mouse.down();
  await expect(guest).toHaveAttribute('data-drag-state', 'held');
  let aimedAtFloor = false;
  for (const x of pickup.landingXs) {
    await page.mouse.move(x, pickup.y, {steps:5});
    await page.clock.runFor(70);
    aimedAtFloor = await guest.evaluate(cat => {
      const floor = cat.flapGuest.host.home;
      const target = cat.dragState?.target?.surface;
      return target?.rectNode === floor.rectNode && target.top === floor.top;
    });
    if (aimedAtFloor) break;
  }
  expect(aimedAtFloor).toBe(true);
  await page.mouse.up();
  await page.clock.runFor(2200);
  await expect(guest).toHaveAttribute('data-drag-state', 'released');
  expect(await guest.evaluate(cat => cat.support?.rectNode === cat.flapGuest.host.home.rectNode &&
    cat.support.top === cat.flapGuest.host.home.top)).toBe(true);

});

test('an arriving guest carries and leaves a normal temporary mouse', async ({page}) => {
  await page.clock.install();
  await page.goto('/prototype/cat-flap-lab.html');
  const home = page.locator('#miso');
  await page.clock.runFor(250);
  await knock(home).evaluate(button => {
    const random = Math.random;
    Math.random = () => .05;
    button.click();
    setTimeout(() => { Math.random = random; }, 1500);
  });
  await page.clock.runFor(3800);
  const guest = guests(home).first();
  const id = await guest.evaluate(cat => cat.carriedToy);
  expect(id).toMatch(/^prop-/);
  await guest.evaluate(cat => {
    // Advance the ordinary drop decision from a clear, known support.
    cat.cancelPlay();
    cat.social.finish('lab setup');
    cat.motion = cat.command = cat.goal = cat.idle = null;
    cat.route = [];
    cat.support = cat.home;
    cat.x = cat.home.max - 4 * cat.scale;
    cat.y = cat.home.top;
    cat.mouthState.dropAt = cat.mouthState.next = 0;
  });
  await page.clock.runFor(7000);
  await expect(guest).not.toHaveAttribute('data-carried-toy', id);
  await guest.evaluate(cat => {
    cat.remove();
  });
  expect(await home.evaluate((cat, id) => {
    const toy = cat.propScene.props.find(prop => prop.id === id);
    return toy?.asset.id === 'toy_mouse' && toy.householdUntil > performance.now() &&
      !toy.carrier && toy.surfaceEl === cat.home.el;
  }, id)).toBe(true);
});

test('unprompted visits count visible time and wait while a guest is present', async ({page}) => {
  await page.clock.install();
  await page.goto('/prototype/cat-flap-lab.html');
  await page.clock.runFor(800);
  const result = await page.locator('#miso').evaluate(host => {
    let t = performance.now();
    const advance = seconds => {
      for (let n = 0; n < seconds; n++) {
        t += 1000;
        window.pixelCatFlapV1.visit(host, t, 16);
      }
      return host.shadowRoot.querySelectorAll('[data-flap-guest]').length;
    };
    host.style.transform = 'translateY(-2000px)';
    const hidden = advance(1801);
    host.style.transform = '';
    const early = advance(898);
    const later = advance(902);
    const busy = advance(1801);
    return {hidden, early, later, busy};
  });
  expect(result).toEqual({hidden:0, early:0, later:1, busy:1});
});

test('the frosted panel shows the actual guest before opening and settles after the crossing', async ({page}) => {
  await page.clock.install();
  await page.goto('/prototype/cat-flap-lab.html');
  await page.clock.runFor(800);
  const home = page.locator('#miso'), flap = home.locator('[data-cat-flap]');
  await knock(home).click();
  const guest = guests(home).first();
  await expect(flap).toHaveAttribute('data-cat-flap', 'ajar');
  expect(await guest.evaluate(cat => {
    const projection = cat.layer.querySelector('[data-flap-pane-projection]');
    const figure = projection.querySelector('svg');
    return {
      sameSprite:figure.querySelector('use').getAttribute('href') === '#'+cat.svg.firstElementChild.id,
      sameCoat:figure.style.color === cat.svg.style.color,
      hiddenActor:cat.svg.style.clipPath.replace(/\s/g,'').includes('M00Z'),
      blurred:getComputedStyle(figure).filter.startsWith('blur('),
      confined:getComputedStyle(projection).overflow === 'hidden' && projection.style.clipPath.startsWith('path('),
    };
  })).toEqual({sameSprite:true, sameCoat:true, hiddenActor:true, blurred:true, confined:true});

  await page.clock.runFor(600);
  await expect(flap).toHaveAttribute('data-cat-flap', 'open');
  await expect.poll(() => flap.locator('.flap-panel').evaluate(panel => getComputedStyle(panel).transform)).toContain('matrix3d');
  expect(await guest.evaluate(cat => {
    const mask = [...document.querySelectorAll('[data-cat-floor-shadow][clip-path]')].find(group =>
      group.getAttribute('clip-path').includes('shadow-door'));
    const id = mask?.getAttribute('clip-path').slice(5,-1);
    const rect = id && document.getElementById(id)?.firstElementChild;
    const patch = [...mask?.children || []].find(node => node.style.display!=='none');
    return {
      walk:cat.motion?.kind==='walk',
      spriteMask:cat.svg.style.clipPath.startsWith('path('),
      shadowMask:cat.flapGuest.shadow.rightward
        ? Number(rect?.getAttribute('x'))===cat.flapGuest.shadow.edge
        : Number(rect?.getAttribute('width'))===cat.flapGuest.shadow.edge,
      shadowGround:Number(patch?.getAttribute('y'))===cat.home.top,
    };
  })).toEqual({walk:true,spriteMask:true,shadowMask:true,shadowGround:true});
  await page.clock.runFor(3600);
  await expect(flap).toHaveAttribute('data-cat-flap', 'closed');
  expect(await guest.evaluate(cat => cat.flapGuest.phase === 'visiting' &&
    !cat.svg.style.clipPath && cat.flapGuest.cover.style.visibility==='hidden')).toBe(true);
});

test('a later guest can push the falling hinge and a settled hinge peeks again', async ({page}) => {
  await page.goto('/prototype/cat-flap-lab.html');
  const home = page.locator('#miso'), flap = home.locator('[data-cat-flap]');
  await knock(home).click();
  await expect(flap).toHaveAttribute('data-cat-flap','open');
  const phases = await flap.evaluate(async row => {
    const button = row.querySelector('button');
    return new Promise((resolve,reject) => {
      const phases = [], panel = row.querySelector('.flap-panel');
      const limit = setTimeout(() => { observer.disconnect(); reject(Error(phases.join(','))); },8000);
      const observer = new MutationObserver(() => {
        if (!phases.length && row.dataset.catFlap==='closed') {
          phases.push(row.dataset.catFlap);
          // A real tap while the existing CSS hinge is falling. No phase reset.
          button.click();
        } else if (phases.length && row.dataset.catFlap==='open') {
          phases.push(row.dataset.catFlap,getComputedStyle(panel).transform.startsWith('matrix3d'));
          clearTimeout(limit);observer.disconnect();resolve(phases);
        } else if(phases.length) phases.push(row.dataset.catFlap);
      });
      observer.observe(row,{attributes:true,attributeFilter:['data-cat-flap']});
    });
  });
  expect(phases).toEqual(['closed','open',true]);
  await expect(flap).toHaveAttribute('data-cat-flap','closed',{timeout:6500});
  await expect.poll(()=>flap.locator('.flap-panel').evaluate(panel=>getComputedStyle(panel).transform)).toBe('none');
  await knock(home).click();
  await expect(flap).toHaveAttribute('data-cat-flap','ajar');
  await expect(guests(home)).toHaveCount(3);
});

for (const option of ['a','b']) {
  test('a tap burst varies guest direction in entrance '+option.toUpperCase(), async ({page}) => {
    await page.clock.install();
    await page.goto('/prototype/cat-flap-raised-lab.html?option='+option);
    const home=page.locator('#miso'), button=knock(home);
    await button.waitFor();
    await page.clock.runFor(900);
    await button.evaluate(button=>{
      Math.random=()=>0;
      for(let i=0;i<3;i++) button.click();
    });
    await page.clock.runFor(1400);
    if(option==='a'){
      const right=home.locator('[data-flap-guest][data-flap-direction="right"]');
      expect(await right.evaluate(cat=>{
        const travelled=cat.motion;
        return cat.flapGuest.phase==='entering' && travelled?.direction===1 &&
          travelled.x>travelled.fromX && cat.flapGuest.shadow?.rightward &&
          cat.svg.style.clipPath.startsWith('path(');
      })).toBe(true);
    }
    await page.clock.runFor(3100);
    const arrivals=await guests(home).evaluateAll(cats=>cats.map(cat=>({
      choice:cat.dataset.flapDirection, facing:cat.facing,
      phase:cat.flapGuest.phase, sameFloor:cat.home.rectNode===cat.flapGuest.host.home.rectNode,
      clear:!cat.svg.style.clipPath, contact:cat.dataset.hopContact,
    })));
    expect(arrivals.map(cat=>cat.choice).sort()).toEqual(['left','left','right']);
    expect(arrivals.every(cat=>cat.phase==='visiting'&&cat.sameFloor&&cat.clear)).toBe(true);
    expect(arrivals.find(cat=>cat.choice==='right')?.facing).toBe(1);
    if(option==='b')expect(arrivals.map(cat=>cat.contact)).toEqual(Array(3).fill('side-on'));
  });
}

test('a narrow right edge falls back to the only viable side', async ({page}) => {
  await page.clock.install();
  await page.goto('/prototype/cat-flap-raised-lab.html?option=b');
  const home=page.locator('#miso');
  await knock(home).waitFor();
  await home.evaluate(host=>{
    host.setConfig({...host.config,post_type:'post',show_scratching_post:false});
    host.style.width='174px';
  });
  await page.clock.runFor(900);
  await knock(home).evaluate(button=>{
    Math.random=()=>.99;
    for(let i=0;i<3;i++)button.click();
  });
  await page.clock.runFor(4300);
  expect(await guests(home).evaluateAll(cats=>cats.map(cat=>({
    direction:cat.dataset.flapDirection, phase:cat.flapGuest.phase
  })))).toEqual(Array(3).fill({direction:'left',phase:'visiting'}));
});

test('a walk-in burst admits real kittens and adults through both jambs', async ({page}) => {
  await page.clock.install();
  await page.goto('/prototype/cat-flap-raised-lab.html?option=a');
  const home=page.locator('#miso'), button=knock(home);
  await button.waitFor();
  await page.clock.runFor(900);
  await button.evaluate(button=>{
    for(const roll of [.9,.2,.9,.2]) {
      Math.random=()=>roll;
      button.click();
    }
    Math.random=()=>0;
  });
  await page.clock.runFor(4700);
  const cats=await guests(home).evaluateAll(cats=>cats.map(cat=>({
    id:cat.ownerKey,age:cat.lifeStage,scale:cat.scale,direction:cat.flapGuest.arrivalRoute?.direction,
    floor:cat.home.rectNode===cat.flapGuest.host.home.rectNode,
    visiting:cat.flapGuest.phase==='visiting',clear:!cat.svg.style.clipPath,
  })));
  expect(new Set(cats.map(cat=>cat.id)).size).toBe(4);
  expect(cats.map(cat=>cat.age)).toEqual(['kitten','adult','kitten','adult']);
  expect(cats.map(cat=>cat.scale)).toEqual([1,2,1,2]);
  expect(cats.map(cat=>cat.direction)).toContain(1);
  expect(cats.map(cat=>cat.direction)).toContain(-1);
  expect(cats.every(cat=>cat.floor&&cat.visiting&&cat.clear)).toBe(true);
});

test('a narrow walk-in keeps a kitten on its viable side and the raised trial admits an adult', async ({page}) => {
  await page.clock.install();
  for(const option of ['a','b']){
    await page.goto('/prototype/cat-flap-raised-lab.html?option='+option);
    const home=page.locator('#miso');
    await knock(home).waitFor();
    await home.evaluate(host=>{
      host.setConfig({...host.config,post_type:'post',show_scratching_post:false});
      host.style.width='146px';
    });
    await page.clock.runFor(800);
    await knock(home).evaluate(button=>{Math.random=()=>.99;button.click();});
    await page.clock.runFor(3700);
    expect(await guests(home).first().evaluate(cat=>({
      age:cat.lifeStage,direction:cat.dataset.flapDirection,phase:cat.flapGuest.phase,
      floor:cat.home.rectNode===cat.flapGuest.host.home.rectNode
    }))).toEqual({age:option==='a'?'kitten':'adult',direction:'left',phase:'visiting',floor:true});
  }
});


test('flap-only starts one visible group and admits keyboard guests without a resident', async ({page}) => {
  await page.clock.install();
  await page.goto('/prototype/cat-flap-lab.html');
  const card = page.locator('#pip');
  await card.evaluate(host => host.setConfig({...host.config, layout:'flap-only', show_home:false,
    show_controls:true, flap_open_visitors:2, flap_visit_minutes:2}));
  await expect(knock(card)).toBeEnabled();
  await expect(card).not.toHaveAttribute('data-cat-id', /./);
  await expect(card.getByRole('button', {name:'Add toy'})).toHaveCount(0);
  await page.clock.runFor(3500);
  await expect(guests(card)).toHaveCount(2);
  expect(await card.evaluate(host => !host.active && !host.svg)).toBe(true);
  await page.setViewportSize({width:380,height:850});
  await card.evaluate(host => host.setConfig({...host.config,flap_auto_interval:0}));
  await page.clock.runFor(2500);
  await expect(guests(card)).toHaveCount(0);
  await knock(card).focus();
  await page.keyboard.press('Enter');
  await page.clock.runFor(4500);
  await expect(guests(card)).toHaveCount(1);
  expect(await guests(card).evaluate(cat => cat.flapGuest.expires-performance.now())).toBeGreaterThan(110000);
});

test('the editor round-trips resident settings through a guest-free flap preview', async ({page}) => {
  await page.goto('/prototype/cat-flap-lab.html');
  const config={type:'custom:pixel-cat-home',name:'Saved cat',life_stage:'kitten',show_home:false,unknown_key:{keep:true}};
  await page.evaluate(config => {
    const editor=document.createElement('pixel-cat-home-editor');
    editor.id='layout-editor';
    editor.changes=[];
    editor.addEventListener('config-changed', event => editor.changes.push(event.detail.config));
    editor.setConfig(config);
    document.body.append(editor);
  },config);
  const editor=page.locator('#layout-editor');
  const layout=editor.getByLabel('Layout',{exact:true});
  await expect(layout).toHaveValue('resident');
  expect(await editor.evaluate(el => el.changes)).toEqual([]);
  await layout.selectOption('flap-only');
  await expect(knock(editor)).toBeDisabled();
  await expect(guests(editor)).toHaveCount(0);
  await expect(editor.getByLabel('Visitors on open')).toHaveValue('0');
  await layout.selectOption('resident');
  expect(await editor.evaluate(el => el.changes)).toEqual([{...config,layout:'flap-only'},config]);
});
