import {test, expect} from '@playwright/test';

const knock = home => home.getByRole('button', {name: 'Knock on the cat flap'});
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
  await knock(miso).evaluate(button => { button.click(); button.click(); button.click(); });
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
      guest.motion = guest.idle = guest.command = guest.goal = null;
      guest.route = [];
      guest.support = surface;
      guest.x = surface.max;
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
  await knock(miso).click();
  await page.clock.runFor(3000);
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
