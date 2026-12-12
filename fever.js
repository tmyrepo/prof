/*
 * 隠し演出「とみやま FEVER」
 * ページ上部の「と」アイコンを素早く5回タップで発動。
 * フリーズ → ステップアップ予告 → リーチ → 大当たり の順に進む。
 */
(() => {
  const avatar = document.querySelector('.avatar');
  if (!avatar) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, reduced ? Math.min(ms, 200) : ms));
  const buzz = p => navigator.vibrate && navigator.vibrate(p);

  /* ---------- 見た目 ---------- */
  const css = `
  #fever { position: fixed; inset: 0; z-index: 1000; display: none; overflow: hidden;
    background: #000; color: #fff; font-family: "Zen Kaku Gothic New", system-ui, sans-serif;
    -webkit-user-select: none; user-select: none; touch-action: manipulation; }
  #fever.on { display: block; }
  #fever canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
  #fever .bg { position: absolute; inset: 0; opacity: 0; transition: opacity .4s;
    background: radial-gradient(ellipse at 50% 45%, #2a1a4a 0%, #0b0618 55%, #000 100%); }
  #fever.lit .bg { opacity: 1; }
  #fever.win .bg { background: radial-gradient(ellipse at 50% 45%, #7a4a00 0%, #2b1200 50%, #000 100%); }
  #fever .stage { position: absolute; inset: 0; display: grid; place-items: center; }
  #fever .shake { animation: fv-shake .45s linear; }
  @keyframes fv-shake {
    10% { transform: translate(-9px, 4px) } 20% { transform: translate(8px, -6px) }
    30% { transform: translate(-7px, -3px) } 40% { transform: translate(6px, 5px) }
    50% { transform: translate(-4px, 2px) } 70% { transform: translate(3px, -2px) } 100% { transform: none } }
  #fever .flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 20; }
  #fever .flash.go { animation: fv-flash .5s ease-out; }
  @keyframes fv-flash { 0% { opacity: 1 } 100% { opacity: 0 } }

  /* ステップアップ予告のカットイン */
  #fever .cutin { position: absolute; left: -10%; right: -10%; top: 50%; height: 120px; margin-top: -60px;
    display: grid; place-items: center; transform: skewY(-8deg) translateX(120%); z-index: 10; }
  #fever .cutin.go { animation: fv-cut .75s cubic-bezier(.2,.9,.3,1) forwards; }
  @keyframes fv-cut { 0% { transform: skewY(-8deg) translateX(120%) }
    25%, 75% { transform: skewY(-8deg) translateX(0) } 100% { transform: skewY(-8deg) translateX(-120%) } }
  #fever .cutin::before { content: ""; position: absolute; inset: 0;
    background: repeating-linear-gradient(115deg, rgba(255,255,255,.14) 0 14px, transparent 14px 34px), var(--band);
    box-shadow: 0 0 0 4px rgba(255,255,255,.85), 0 0 40px var(--glow); }
  #fever .cutin span { position: relative; font-size: clamp(44px, 14vw, 80px); font-weight: 900; font-style: italic;
    letter-spacing: .04em; color: #fff; -webkit-text-stroke: 2px rgba(0,0,0,.55);
    text-shadow: 0 4px 0 rgba(0,0,0,.45), 0 0 24px var(--glow); }
  #fever .cutin.blue { --band: linear-gradient(90deg,#0a2a8a,#1e6bff,#0a2a8a); --glow: #4da3ff; }
  #fever .cutin.red { --band: linear-gradient(90deg,#7a0010,#ff1f3d,#7a0010); --glow: #ff4d6d; }
  #fever .cutin.gold { --band: linear-gradient(90deg,#6b4400,#ffcc33,#fff2b0,#ffcc33,#6b4400); --glow: #ffd54a; }
  #fever .cutin.gold span { color: #fff8d6; }
  #fever .cutin.rainbow { --band: linear-gradient(90deg,#ff3b5c,#ff9f1c,#ffe14d,#3ddc84,#2bb3ff,#8c5cff,#ff3b5c); --glow: #fff;
    background-size: 200% 100%; }
  #fever .cutin.rainbow::before { animation: fv-rb .6s linear infinite; background-size: auto, 200% 100%; }
  @keyframes fv-rb { to { background-position: 0 0, 200% 0 } }

  /* リール */
  #fever .machine { position: relative; display: none; z-index: 5; }
  #fever.reels .machine, #fever.win .machine { display: block; }
  #fever.win .machine { animation: fv-up .6s ease forwards; }
  @keyframes fv-up { to { transform: translateY(-34vh) scale(.62) } }
  #fever .reelbox { display: flex; gap: 8px; padding: 12px; border-radius: 18px;
    background: linear-gradient(#3a3a46, #111118); box-shadow: 0 0 0 2px #8a7a3a, 0 0 0 5px #1a1a1a, 0 0 0 7px #c9a63a, 0 20px 50px rgba(0,0,0,.6); }
  #fever .reel { position: relative; width: min(26vw, 108px); height: calc(min(26vw, 108px) * 2.4); overflow: hidden; border-radius: 10px;
    background: linear-gradient(#0d0d14, #1e1e2c 30%, #2a2a3c 50%, #1e1e2c 70%, #0d0d14); }
  #fever .reel::after { content: ""; position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(rgba(0,0,0,.85), transparent 30%, transparent 70%, rgba(0,0,0,.85)); }
  #fever .strip { position: absolute; left: 0; right: 0; top: 0; will-change: transform; }
  #fever .sym { height: calc(min(26vw, 108px) * .8); display: grid; place-items: center;
    font-size: calc(min(26vw, 108px) * .62); font-weight: 900; font-style: italic; line-height: 1;
    background: linear-gradient(#fff, #cfd6e0 45%, #8892a6 55%, #eef2f7); -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 3px 0 #000); }
  #fever .sym.s7 { background-image: linear-gradient(#ffe2e2, #ff3b4f 45%, #a3001a 55%, #ff8a95); filter: drop-shadow(0 3px 0 #000) drop-shadow(0 0 10px rgba(255,40,70,.6)); }
  #fever .sym.s3, #fever .sym.s5 { background-image: linear-gradient(#e0f0ff, #3aa0ff 45%, #003f8a 55%, #8fd0ff); }
  #fever .reel.blur .strip { filter: blur(3px); }
  #fever .reel.stop { animation: fv-bounce .22s ease-out; }
  @keyframes fv-bounce { 40% { transform: translateY(7px) } }
  #fever .payline { position: absolute; left: 6px; right: 6px; top: 50%; height: 2px; margin-top: -1px; z-index: 2;
    background: rgba(255,80,100,.0); transition: background .2s; }
  #fever.reach .payline { background: rgba(255,60,90,.9); box-shadow: 0 0 12px #ff3c5a; }
  #fever.reach .reelbox { animation: fv-reachframe .35s steps(2) infinite; }
  @keyframes fv-reachframe { 0% { box-shadow: 0 0 0 2px #8a7a3a, 0 0 0 5px #1a1a1a, 0 0 0 7px #ff2a4a, 0 0 40px #ff2a4a } }
  #fever .reachtext { position: absolute; left: 50%; top: -26px; transform: translate(-50%, -100%); white-space: nowrap;
    font-size: clamp(40px, 12vw, 64px); font-weight: 900; font-style: italic; opacity: 0;
    color: #fff; -webkit-text-stroke: 2px #a3001a; text-shadow: 0 0 20px #ff2a4a, 0 4px 0 #5a0010; }
  #fever.reach .reachtext { animation: fv-pop .4s cubic-bezier(.2,1.8,.4,1) forwards, fv-blink .5s .4s steps(2) infinite; }
  @keyframes fv-pop { from { opacity: 0; transform: translate(-50%, -100%) scale(2.4) } to { opacity: 1; transform: translate(-50%, -100%) scale(1) } }
  @keyframes fv-blink { 50% { opacity: .55 } }

  /* 大当たり */
  #fever .title { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-38%); text-align: center; display: none; z-index: 8; }
  #fever.win .title { display: block; }
  #fever .title .who { font-size: clamp(18px, 5vw, 24px); font-weight: 900; letter-spacing: .5em; padding-left: .5em;
    color: #fff3c4; text-shadow: 0 0 12px #ffb300; animation: fv-fade .5s .2s both; }
  #fever .title .big { display: block; margin: 4px 0 6px; font-size: clamp(64px, 21vw, 128px); font-weight: 900; font-style: italic;
    line-height: 1; letter-spacing: .01em;
    background: linear-gradient(100deg, #8a5a00 0%, #ffd54a 18%, #fff7cf 26%, #ffd54a 34%, #b07800 50%, #ffe27a 66%, #fffbe6 74%, #ffd54a 82%, #8a5a00 100%);
    background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 4px 0 #4a2a00) drop-shadow(0 0 22px rgba(255,190,40,.75));
    animation: fv-slam .55s cubic-bezier(.2,1.5,.35,1) both, fv-shine 1.6s .6s linear infinite; }
  @keyframes fv-slam { from { transform: scale(4); opacity: 0 } 60% { opacity: 1 } to { transform: scale(1) } }
  @keyframes fv-shine { from { background-position: 100% 0 } to { background-position: -150% 0 } }
  #fever .badge { display: inline-block; margin-top: 10px; padding: 6px 18px; border-radius: 999px; font-weight: 900; font-size: 15px;
    background: linear-gradient(90deg,#ff3b5c,#ff9f1c,#ffe14d,#3ddc84,#2bb3ff,#8c5cff); background-size: 200% 100%;
    color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.6); box-shadow: 0 0 18px rgba(255,255,255,.4);
    animation: fv-fade .4s 1.1s both, fv-rb2 1.2s linear infinite; }
  @keyframes fv-rb2 { to { background-position: 200% 0 } }
  #fever .msg { margin-top: 22px; font-size: 15px; line-height: 1.8; color: #fff; text-shadow: 0 1px 4px #000; animation: fv-fade .5s 1.5s both; }
  #fever .close { margin-top: 18px; font-size: 12px; opacity: .6; animation: fv-fade .5s 2.2s both; }
  @keyframes fv-fade { from { opacity: 0; transform: translateY(8px) } }
  #fever .mute { position: absolute; right: 12px; top: 12px; z-index: 30; width: 40px; height: 40px; border-radius: 50%;
    border: 1px solid rgba(255,255,255,.3); background: rgba(0,0,0,.35); color: #fff; font-size: 18px; cursor: pointer; }

  @media (prefers-reduced-motion: reduce) {
    #fever *, #fever *::before { animation-duration: .01s !important; animation-iteration-count: 1 !important; }
  }`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------- 画面の部品 ---------- */
  const root = document.createElement('div');
  root.id = 'fever';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div class="bg"></div>
    <canvas></canvas>
    <div class="stage">
      <div class="machine">
        <div class="reachtext">リーチ!!</div>
        <div class="reelbox">
          <div class="reel"><div class="strip"></div></div>
          <div class="reel"><div class="strip"></div></div>
          <div class="reel"><div class="strip"></div></div>
        </div>
        <div class="payline"></div>
      </div>
      <div class="title">
        <div class="who">とみやま</div>
        <span class="big">FEVER</span>
        <div class="badge">継続率 100%</div>
        <p class="msg">大当たりおめでとうございます！<br>ご相談も、お気軽にどうぞ。</p>
        <p class="close">タップで閉じる</p>
      </div>
      <div class="cutin"><span></span></div>
    </div>
    <div class="flash"></div>
    <button class="mute" type="button" aria-label="音のオン・オフ">🔊</button>`;
  document.body.appendChild(root);

  const stage = root.querySelector('.stage');
  const flashEl = root.querySelector('.flash');
  const cutin = root.querySelector('.cutin');
  const muteBtn = root.querySelector('.mute');
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');

  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const flash = () => restart(flashEl, 'go');
  const shake = () => restart(stage, 'shake');

  /* ---------- 音（Web Audio で合成。iPhoneはマナーモードで鳴らない） ---------- */
  let ac = null, master = null, muted = false;
  function initAudio() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (!master) { master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination); }
      ac.resume();
    } catch (e) { ac = null; }
  }
  function tone(freq, dur, { type = 'sine', vol = .3, to = null, at = 0 } = {}) {
    if (!ac || muted) return;
    const t = ac.currentTime + at;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol = .3, at = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + at;
    const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf; g.gain.value = vol; s.connect(g).connect(master); s.start(t);
  }
  const sfx = {
    freeze() { tone(90, 1.4, { vol: .7, to: 30 }); tone(45, 1.6, { type: 'triangle', vol: .5 }); noise(.35, .4); },
    cut(step) { const f = [440, 554, 659, 880][step]; tone(f, .18, { type: 'square', vol: .15 }); tone(f * 1.5, .25, { type: 'square', vol: .1, at: .07 }); noise(.12, .15); },
    rainbow() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .5, { type: 'triangle', vol: .2, at: i * .05 })); },
    stop() { tone(160, .09, { type: 'square', vol: .25, to: 60 }); noise(.06, .2); },
    reach() { for (let i = 0; i < 4; i++) tone(330, .22, { type: 'sawtooth', vol: .12, to: 990, at: i * .25 }); },
    hit() { noise(.5, .5); tone(60, .8, { vol: .7, to: 30 }); },
    fanfare() {
      const n = [523, 659, 784, 1047];
      n.forEach((f, i) => tone(f, .16, { type: 'square', vol: .14, at: i * .11 }));
      [1047, 1319, 1568].forEach(f => tone(f, 1.3, { type: 'triangle', vol: .16, at: .5 }));
      [523, 784].forEach(f => tone(f, 1.3, { type: 'sawtooth', vol: .06, at: .5 }));
    },
  };
  muteBtn.addEventListener('click', e => { e.stopPropagation(); muted = !muted; muteBtn.textContent = muted ? '🔇' : '🔊'; });

  /* ---------- パーティクル（火花・紙吹雪・後光） ---------- */
  let parts = [], rays = 0, raf = 0, W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const golds = ['#fff4c2', '#ffd54a', '#ffb300', '#fff'];
  const rainbow = ['#ff3b5c', '#ff9f1c', '#ffe14d', '#3ddc84', '#2bb3ff', '#8c5cff'];
  function burst(n, x = W / 2, y = H * .45, palette = golds) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 12;
      parts.push({ k: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: .012 + Math.random() * .02,
        c: palette[i % palette.length], s: 1.5 + Math.random() * 2.5 });
    }
  }
  function confetti(n) {
    for (let i = 0; i < n; i++) {
      parts.push({ k: 'paper', x: Math.random() * W, y: -20 - Math.random() * H * .5, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3,
        r: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 1, decay: 0, c: (Math.random() < .5 ? golds : rainbow)[i % 4], s: 5 + Math.random() * 5 });
    }
  }
  function loop() {
    ctx.clearRect(0, 0, W, H);
    if (rays > 0) {
      const cx = W / 2, cy = H * .45, R = Math.hypot(W, H);
      const t = performance.now() / 1000;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * .5);
      for (let i = 0; i < 18; i++) {
        ctx.rotate(Math.PI * 2 / 18);
        const g = ctx.createLinearGradient(0, 0, R, 0);
        g.addColorStop(0, `rgba(255,220,120,${.5 * rays})`); g.addColorStop(1, 'rgba(255,200,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, -R * .09); ctx.lineTo(R, R * .09); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    parts = parts.filter(p => p.life > 0 && p.y < H + 40);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy;
      if (p.k === 'spark') {
        p.vx *= .96; p.vy = p.vy * .96 + .18; p.life -= p.decay;
        ctx.globalAlpha = Math.max(p.life, 0); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.globalCompositeOperation = 'source-over';
        p.r += p.vr; p.vx += Math.sin(p.y / 30) * .05;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.abs(Math.cos(p.r * 2)) + .2);
        ctx.globalAlpha = 1; ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(loop);
  }

  /* ---------- リール ---------- */
  const N = 9, REPEAT = 4;
  const reels = [...root.querySelectorAll('.reel')].map(el => {
    const strip = el.querySelector('.strip');
    for (let r = 0; r < REPEAT; r++) for (let n = 1; n <= N; n++) {
      const d = document.createElement('div');
      d.className = `sym s${n}`; d.textContent = n; strip.appendChild(d);
    }
    return { el, strip, pos: Math.random() * N, v: 0, anim: null };
  });
  const symH = () => reels[0].strip.firstChild.offsetHeight; // transform の縮小に影響されない高さ
  function draw(r) {
    // pos が減ると図柄が上から下へ流れる。中央の段に pos の図柄が来るよう配置
    const c = N + ((r.pos % N) + N) % N;
    r.strip.style.transform = `translateY(${-(c - 1) * symH()}px)`;
  }
  let reelRaf = 0, last = 0;
  function reelLoop(t) {
    const dt = Math.min((t - (last || t)) / 1000, .05); last = t;
    for (const r of reels) {
      if (r.anim) {
        const a = r.anim, k = Math.min((t - a.t0) / a.dur, 1);
        r.pos = a.from - a.dist * (1 - Math.pow(1 - k, 3));
        r.el.classList.toggle('blur', 3 * a.dist / a.dur * 1000 * Math.pow(1 - k, 2) > 9);
        if (k >= 1) { r.anim = null; r.v = 0; r.pos = a.to; r.el.classList.remove('blur'); restart(r.el, 'stop'); a.done(); }
      } else if (r.v) {
        r.pos -= r.v * dt;
      }
      draw(r);
    }
    reelRaf = requestAnimationFrame(reelLoop);
  }
  // 速度を保ったまま、指定時間で 7 に止める（三次の減速）
  function stopReel(r, dur) {
    return new Promise(done => {
      const from = r.pos, minDist = r.v * dur / 1000 / 3;
      let to = Math.floor(from - minDist);
      while (((to % N) + N) % N !== 6) to--;      // index 6 = 図柄「7」
      const dist = from - to;
      r.anim = { from, to, dist, dur: reduced ? 1 : 3 * dist / r.v * 1000, t0: performance.now(), done };
    });
  }

  /* ---------- 演出の流れ ---------- */
  let taps = 0, tapTimer, running = false, closable = false;
  avatar.addEventListener('click', () => {
    if (running) return;
    restart(avatar, 'poke');
    taps++; clearTimeout(tapTimer);
    tapTimer = setTimeout(() => (taps = 0), 700);
    if (taps >= 5) { taps = 0; initAudio(); start(); }
  });

  async function start() {
    running = true; closable = false;
    document.body.style.overflow = 'hidden';
    resize(); addEventListener('resize', resize);
    root.className = 'on'; parts = []; rays = 0;
    raf = requestAnimationFrame(loop);

    // 1. フリーズ：画面が揺れて暗転、無音の間
    shake(); sfx.freeze(); buzz([500]);
    await sleep(2000);
    flash(); noise(.2, .3);

    // 2. ステップアップ予告
    root.classList.add('lit');
    const steps = [['blue', 'チャンス'], ['red', '激アツ'], ['gold', '超激アツ'], ['rainbow', '確定']];
    for (let i = 0; i < steps.length; i++) {
      const [cls, text] = steps[i];
      cutin.className = 'cutin ' + cls;
      cutin.querySelector('span').textContent = text;
      restart(cutin, 'go');
      i === 3 ? (sfx.rainbow(), flash(), shake(), burst(80, W / 2, H / 2, rainbow), buzz([80, 40, 80])) : (sfx.cut(i), buzz(40));
      await sleep(i === 3 ? 1100 : 650);
    }

    // 3. リール回転 → 左・右が 7 でリーチ → 中がじわじわ止まる
    root.classList.add('reels');
    reels.forEach(r => { r.v = 28 + Math.random() * 4; r.anim = null; });
    last = 0; reelRaf = requestAnimationFrame(reelLoop);
    await sleep(1100);
    await stopReel(reels[0], 500); sfx.stop(); buzz(30);
    await sleep(350);
    await stopReel(reels[2], 500); sfx.stop(); buzz(30);
    root.classList.add('reach'); sfx.reach(); buzz([60, 60, 60]);
    await sleep(900);
    await stopReel(reels[1], 3200);

    // 4. 大当たり
    root.classList.remove('reach', 'reels');
    root.classList.add('win');
    flash(); shake(); sfx.hit(); buzz([200, 80, 200, 80, 400]);
    burst(160); setTimeout(() => burst(100, W * .25, H * .4), 250); setTimeout(() => burst(100, W * .75, H * .4), 450);
    const fadeRays = setInterval(() => { rays = Math.min(rays + .08, 1); if (rays >= 1) clearInterval(fadeRays); }, 30);
    setTimeout(sfx.fanfare, 200);
    confetti(reduced ? 0 : 120);
    await sleep(1200);
    closable = true;
  }

  function close() {
    if (!closable) return;
    cancelAnimationFrame(raf); cancelAnimationFrame(reelRaf);
    removeEventListener('resize', resize);
    root.className = ''; parts = []; rays = 0;
    document.body.style.overflow = '';
    running = false;
  }
  root.addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
