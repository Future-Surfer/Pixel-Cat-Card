(() => {
  const sessions = new WeakMap();
  const coats = ['#b76936', '#6b7285', '#8d6655', '#48454f', '#e5c596', '#a87584'];
  const traits = [
    {name:'bold', stride:0.94, enter:1050, leave:1150, stay:8900, frame:110},
    {name:'shy', stride:0.43, enter:1900, leave:1550, stay:7500, frame:210},
    {name:'playful', stride:0.75, enter:1320, leave:1180, stay:9600, frame:90},
  ];
  const choose = items => items[Math.floor(Math.random() * items.length)];
  const phaseProgress = (time, duration) => Math.min(1, time / duration);

  function paintFlap(canvas, asset) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    asset.pixels.forEach((row, y) => row.forEach((colour, x) => {
      if (!colour) return;
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, 1, 1);
    }));
  }

  function paintGuest(canvas, session, rows, facing) {
    const {guest} = session;
    if (guest.rows === rows && guest.facing === facing) return;
    guest.rows = rows;
    guest.facing = facing;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 24, 24);
    ctx.fillStyle = guest.coat;
    const bottom = rows.findLastIndex(row => /[^.]/.test(row));
    rows.forEach((row, y) => {
      for (let x=0; x<row.length; x++) {
        if (row[x] !== '.') ctx.fillRect(facing < 0 ? 23-x : x, y+23-bottom, 1, 1);
      }
    });
  }

  window.pixelCatFlapV1 = {
    mount(cat, art) {
      if (cat.config.cat_flap !== true || cat.config.show_home === false || sessions.has(cat)) return;
      const frames = window.pixelCatFlapArtV1;
      const dock = cat.shadowRoot.querySelector('.dock');
      if (!frames || !dock) return;
      const row = document.createElement('div');
      const lane = document.createElement('div');
      const flap = document.createElement('button');
      const flapSprite = document.createElement('canvas');
      const visitor = document.createElement('canvas');
      const status = document.createElement('span');
      const scale = Math.max(1, Math.min(2, cat.worldScale || cat.scale || 2));
      const visitorSize = 24 * scale;
      row.setAttribute('data-cat-flap', 'idle');
      row.style.cssText = 'margin-top:6px;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:7px';
      lane.style.cssText = 'position:relative;overflow:hidden;border-bottom:1px solid #bbb;min-height:'+(visitorSize+2)+'px';
      flap.type = 'button';
      flap.setAttribute('aria-label', 'Knock on the cat flap');
      flap.title = 'Knock on the cat flap';
      flap.style.cssText = 'position:absolute;right:3px;bottom:0;min-width:44px;min-height:44px;padding:0;border:0;background:none;display:grid;place-items:end center;cursor:pointer';
      flapSprite.width = frames.closed.width;
      flapSprite.height = frames.closed.height;
      flapSprite.style.cssText = 'image-rendering:pixelated;width:'+frames.closed.width*scale+'px;height:'+frames.closed.height*scale+'px';
      visitor.width = visitor.height = 24;
      visitor.setAttribute('aria-hidden', 'true');
      visitor.style.cssText = 'position:absolute;bottom:0;left:0;pointer-events:none;image-rendering:pixelated;width:'+visitorSize+'px;height:'+visitorSize+'px';
      visitor.hidden = true;
      status.setAttribute('role','status');
      status.style.cssText = 'font-size:11px;min-width:64px;max-width:84px;text-align:right;line-height:1.15;padding-bottom:3px';
      flap.append(flapSprite);
      lane.append(flap,visitor);
      row.append(lane,status);
      dock.after(row);
      paintFlap(flapSprite,frames.closed);
      const session = {row, phase:'idle', time:0};
      sessions.set(cat,session);
      session.resetClock = () => {session.last=performance.now();};
      document.addEventListener('visibilitychange',session.resetClock);

      const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const current = () => cat.active && cat.isConnected && cat.href === location.pathname && !document.hidden;
      const usable = t => current() && !cat.paused && (
        !cat.suspended || reduced() && !cat.root?.editMode && !cat.root?.lovelace?.editMode &&
        !window.pixelCatScrollV1?.hasBlockingDialog(t));
      const frame = key => {
        if (session.flapFrame === key) return;
        session.flapFrame = key;
        paintFlap(flapSprite,frames[key]);
      };
      const setPhase = (phase, message) => {
        session.phase = phase;
        row.setAttribute('data-cat-flap',phase);
        session.time = 0;
        status.textContent = message;
      };
      const scheduleWalkIn = () => {
        if (cat.config.cat_flap_walk_ins !== true) return;
        session.timer = setTimeout(() => {
          const rect=lane.getBoundingClientRect();
          if (usable(performance.now()) && rect.bottom>0 && rect.top<window.innerHeight) invite(false);
          if (session.phase==='idle') scheduleWalkIn();
        }, 90000+Math.random()*90000);
      };
      const start = t => {session.last=t;session.raf=requestAnimationFrame(tick);};
      function invite(knocked) {
        if (!current() || session.phase !== 'idle') return;
        clearTimeout(session.timer);
        session.wait = 700 + Math.random() * 1300;
        setPhase('waiting',knocked?'Knock knock…':'A rustle outside…');
        frame(reduced() ? 'closed' : 'ajar');
        start(performance.now());
      }
      function draw() {
        const {time,phase,guest}=session,{trait}=guest;
        const width=lane.clientWidth;
        const opening=Math.min(width,Math.max(0,flap.offsetLeft+flap.offsetWidth/2));
        const edge=opening+visitorSize*.37;
        const out=Math.max(-visitorSize*.18,opening-visitorSize*(.95+trait.stride));
        const entering=phase==='entering', leaving=phase==='leaving';
        let position=out, pose=art.sit, facing=-1;
        if (entering || leaving) {
          const pausedPeek=entering&&trait.name==='shy' ? 380 : 0;
          const progress=phaseProgress(Math.max(0,time-pausedPeek),(entering?trait.enter:trait.leave)-pausedPeek);
          position=leaving?out+(edge-out)*progress:edge+(out-edge)*progress;
          facing=leaving?1:-1;
          pose=art.walk[Math.floor(time/trait.frame)%art.walk.length];
          frame(time<130?'ajar':'open');
        } else {
          frame('closed');
          if (trait.name==='playful'&&time>850&&time<2500) {
            position=out-visitorSize*.22*Math.sin(phaseProgress(time-850,1650)*Math.PI);
            pose=art.walk[Math.floor(time/trait.frame)%art.walk.length];
            facing=time<1660?-1:1;
          } else if (trait.name==='bold'&&time<1150) pose=art.stand;
        }
        const calm=reduced();
        visitor.hidden = width < 60 || (calm && (entering || leaving));
        visitor.style.transform='translateX('+Math.round(calm?out:position)+'px)';
        visitor.style.clipPath=entering||leaving?'inset(0 '+Math.max(0,position+visitorSize-opening)+'px 0 0)':'';
        paintGuest(visitor,session,calm?art.sit:pose,facing);
      }
      function tick(t) {
        const delta=Math.max(0,t-session.last);
        session.last=t;
        if (usable(t)) {
          session.time+=delta;
          if (session.phase==='waiting'&&session.time>=session.wait) {
            const trait=choose(traits);
            const available=coats.filter(coat=>coat!==cat.config.color?.toLowerCase());
            const coat=choose(available);
            session.guest={trait,coat};
            visitor.setAttribute('data-flap-visitor',trait.name);
            visitor.setAttribute('data-coat',coat);
            setPhase('entering','A '+trait.name+' visitor');
          }
          const guest=session.guest;
          if (guest) {
            const {trait}=guest;
            const calm=reduced();
            if (session.phase==='entering'&&session.time>=(calm?0:trait.enter)) {
              setPhase('visiting','A '+trait.name+' visitor');
            } else if (session.phase==='visiting'&&session.time>=trait.stay) {
              setPhase('leaving','Visitor heading home');
            } else if (session.phase==='leaving'&&session.time>=(calm?0:trait.leave)) {
              visitor.hidden=true;
              visitor.removeAttribute('data-flap-visitor');
              visitor.removeAttribute('data-coat');
              delete session.guest;
              frame('closed');
              setPhase('idle','');
              scheduleWalkIn();
              return;
            }
            draw();
          }
        }
        session.raf=requestAnimationFrame(tick);
      }
      flap.addEventListener('click',event=>{event.stopPropagation();invite(true);});
      scheduleWalkIn();
    },
    unmount(cat) {
      const session=sessions.get(cat);
      if (!session) return;
      clearTimeout(session.timer);
      cancelAnimationFrame(session.raf);
      document.removeEventListener('visibilitychange',session.resetClock);
      session.row.remove();
      sessions.delete(cat);
    },
  };
})();
