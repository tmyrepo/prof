/*
 * 隠し演出「とみやま FEVER」
 * ページ上部の「と」アイコンを素早く5回タップで発動。
 * フリーズ → ステップアップ予告 → リーチ → 図柄揃い → ヒットストップ → 大当たり
 */
(() => {
  const avatar = document.querySelector('.avatar');
  if (!avatar) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, reduced ? Math.min(ms, 200) : ms));
  const buzz = p => navigator.vibrate && navigator.vibrate(p);

  /* =========================================================
   * 見た目
   * ======================================================= */
  const css = `
  #fever { position: fixed; inset: 0; z-index: 1000; display: none; overflow: hidden;
    background: #000; color: #fff; font-family: "Zen Kaku Gothic New", system-ui, sans-serif;
    -webkit-user-select: none; user-select: none; touch-action: manipulation; }
  #fever.on { display: block; }
  #fever canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  #fever canvas.back { z-index: 1; } #fever canvas.front { z-index: 15; }
  #fever .bg { position: absolute; inset: 0; opacity: 0; transition: opacity .5s; }
  #fever .bg::before, #fever .bg::after { content: ""; position: absolute; inset: 0; transition: opacity .6s; }
  #fever .bg::before { background: radial-gradient(ellipse at 50% 42%, #3a1f6e 0%, #120828 50%, #000 100%); }
  #fever .bg::after { opacity: 0; background: radial-gradient(ellipse at 50% 42%, #ffb43a 0%, #7a3a00 35%, #1a0700 75%, #000 100%); }
  #fever.lit .bg { opacity: 1; }
  #fever.reach .bg::before { background: radial-gradient(ellipse at 50% 46%, #6e0a24 0%, #24030c 55%, #000 100%); }
  #fever.win .bg::after { opacity: 1; }

  #fever .cam { position: absolute; inset: 0; z-index: 5; display: grid; place-items: center;
    transition: transform 3.4s cubic-bezier(.3,0,.2,1); }
  #fever.reach .cam { transform: scale(1.14); }
  #fever.win .cam { transition: none; transform: none; }
  #fever .cam.punch { animation: fv-punch .55s cubic-bezier(.2,.8,.3,1); }
  @keyframes fv-punch { 0% { transform: scale(1.32) } 100% { transform: scale(1) } }
  #fever .cam.punch.shake { animation: fv-shake .5s linear, fv-punch .55s cubic-bezier(.2,.8,.3,1); }
  @keyframes fv-shake {
    10% { translate: -12px 5px } 20% { translate: 10px -8px } 30% { translate: -9px -4px } 40% { translate: 8px 6px }
    50% { translate: -5px 3px } 65% { translate: 4px -2px } 80% { translate: -2px 1px } 100% { translate: 0 0 } }

  #fever .flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 30; }
  #fever .flash.go { animation: fv-flash .55s ease-out; }
  #fever .flash.hold { opacity: 1; animation: none; }
  @keyframes fv-flash { 0% { opacity: 1 } 100% { opacity: 0 } }

  /* 立体文字：本体はグラデーション、::before に太い縁取りと厚み */
  #fever .t3d { position: relative; display: inline-block; font-weight: 900; font-style: italic; line-height: 1; }
  #fever .t3d .face { position: relative; z-index: 1; display: inline-block;
    background: var(--face); -webkit-background-clip: text; background-clip: text; color: transparent; }
  #fever .t3d::before { content: attr(data-text); position: absolute; left: 0; top: 0; z-index: 0;
    color: var(--edge); -webkit-text-stroke: var(--sw, 10px) var(--edge);
    text-shadow: 0 1px 0 var(--side), 0 2px 0 var(--side), 0 3px 0 var(--side), 0 4px 0 var(--side), 0 5px 0 var(--side),
      0 6px 0 var(--side), 0 7px 0 var(--edge), 0 8px 0 var(--edge), 0 14px 24px rgba(0,0,0,.7), 0 0 40px var(--glow, transparent); }
  #fever .gold { --face: linear-gradient(180deg, #fffbe6 0%, #ffe680 28%, #ffbf1f 48%, #a86a00 52%, #ffd84d 70%, #fff3b0 100%);
    --edge: #2a1300; --side: #7a4a00; --glow: rgba(255,180,40,.8); }
  #fever .chrome { --face: linear-gradient(180deg, #ffffff 0%, #dfe6f0 40%, #6f7c92 50%, #c9d3e2 66%, #ffffff 100%);
    --edge: #0a0f1c; --side: #3a4458; }
  #fever .red { --face: linear-gradient(180deg, #fff0f0 0%, #ff8a95 30%, #ff1a3a 48%, #8a0016 52%, #ff4d63 75%, #ffd0d6 100%);
    --edge: #2a0008; --side: #6a0012; --glow: rgba(255,40,70,.8); }
  #fever .blue { --face: linear-gradient(180deg, #f0f8ff 0%, #8fd0ff 30%, #1e8bff 48%, #003a8a 52%, #4fb0ff 75%, #e0f2ff 100%);
    --edge: #000c24; --side: #002a66; --glow: rgba(60,160,255,.8); }
  #fever .rainbow { --face: linear-gradient(90deg, #ff3b5c, #ff9f1c, #ffe14d, #3ddc84, #2bb3ff, #8c5cff, #ff3b5c);
    --edge: #14002a; --side: #3a0a5e; --glow: rgba(255,255,255,.9); }
  #fever .rainbow .face { background-size: 200% 100%; animation: fv-rbtext .8s linear infinite; }
  @keyframes fv-rbtext { to { background-position: 200% 0 } }

  /* ステップアップ予告のカットイン */
  #fever .cutin { position: absolute; left: -15%; right: -15%; top: 50%; height: 132px; margin-top: -66px; z-index: 12;
    display: grid; place-items: center; transform: skewY(-9deg); visibility: hidden; }
  #fever .cutin.go { visibility: visible; }
  #fever .cutin .band { position: absolute; inset: 0; overflow: hidden;
    background: repeating-linear-gradient(115deg, rgba(255,255,255,.16) 0 10px, transparent 10px 28px), var(--band);
    box-shadow: 0 0 0 3px #fff, 0 0 0 7px rgba(0,0,0,.6), 0 0 60px var(--glow); transform: translateX(110%); }
  #fever .cutin.go .band { animation: fv-band .95s cubic-bezier(.15,.9,.25,1) forwards; }
  @keyframes fv-band { 0% { transform: translateX(110%); filter: blur(6px) } 18% { transform: translateX(0); filter: none }
    82% { transform: translateX(0) } 100% { transform: translateX(-110%); filter: blur(6px) } }
  #fever .cutin .band::after { content: ""; position: absolute; top: 0; bottom: 0; width: 30%; left: -40%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,.85), transparent); }
  #fever .cutin.go .band::after { animation: fv-sweep .5s .2s ease-in-out; }
  @keyframes fv-sweep { to { left: 120% } }
  #fever .cutin .label { position: relative; }
  #fever .cutin .t3d { font-size: clamp(50px, 15vw, 88px); letter-spacing: .03em; opacity: 0; }
  #fever .cutin.go .t3d { animation: fv-slam .95s cubic-bezier(.2,1.4,.35,1) forwards; }
  @keyframes fv-slam { 0%, 12% { opacity: 0; transform: scale(2.6) } 26% { opacity: 1; transform: scale(1) }
    82% { opacity: 1; transform: scale(1.04) } 100% { opacity: 0; transform: scale(1.2) translateX(-60%) } }
  #fever .cutin.blue { --band: linear-gradient(90deg,#020c3a,#0e4fd6 50%,#020c3a); --glow: #3d8bff; }
  #fever .cutin.red { --band: linear-gradient(90deg,#3a0008,#e0102e 50%,#3a0008); --glow: #ff2a4a; }
  #fever .cutin.gold { --band: linear-gradient(90deg,#3a2200,#d99a00 35%,#fff0a8 50%,#d99a00 65%,#3a2200); --glow: #ffcc33; }
  #fever .cutin.rainbow { --band: linear-gradient(90deg,#ff3b5c,#ff9f1c,#ffe14d,#3ddc84,#2bb3ff,#8c5cff,#ff3b5c); --glow: #fff; }
  #fever .cutin.rainbow .band { background-size: auto, 200% 100%; }
  #fever .cutin.rainbow.go .band { animation: fv-band 1.3s cubic-bezier(.15,.9,.25,1) forwards, fv-rbband .5s linear infinite; }
  #fever .cutin.rainbow.go .t3d { animation-duration: 1.3s; }
  @keyframes fv-rbband { to { background-position: 0 0, 200% 0 } }

  /* リール */
  #fever .machine { position: relative; display: none; }
  #fever.reels .machine, #fever.win .machine { display: block; }
  #fever.win .machine { animation: fv-up .7s cubic-bezier(.3,0,.2,1) forwards; }
  @keyframes fv-up { to { transform: translateY(-33vh) scale(.6) } }
  #fever .reelbox { display: flex; gap: 8px; padding: 12px; border-radius: 20px; position: relative;
    background: linear-gradient(#4a4a58, #15151d 40%, #0a0a10);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.3), 0 0 0 2px #2a2a2a, 0 0 0 5px #c9a63a, 0 0 0 7px #5a4410, 0 24px 60px rgba(0,0,0,.7); }
  #fever .reel { position: relative; width: min(26vw, 108px); height: calc(min(26vw, 108px) * 2.4); overflow: hidden; border-radius: 10px;
    background: linear-gradient(#050508, #1c1c2a 25%, #2c2c40 50%, #1c1c2a 75%, #050508); }
  #fever .reel::after { content: ""; position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(rgba(0,0,0,.92), rgba(0,0,0,.2) 28%, transparent 40%, transparent 60%, rgba(0,0,0,.2) 72%, rgba(0,0,0,.92)),
      linear-gradient(90deg, rgba(0,0,0,.5), transparent 20%, transparent 80%, rgba(0,0,0,.5)); }
  #fever .strip { position: absolute; left: 0; right: 0; top: 0; will-change: transform; }
  #fever .sym { height: calc(min(26vw, 108px) * .8); display: grid; place-items: center; }
  #fever .sym .t3d { font-size: calc(min(26vw, 108px) * .64); --sw: 7px; }
  #fever .reel.blur .strip { filter: blur(4px) brightness(1.2); }
  #fever .reel.stop { animation: fv-bounce .24s ease-out; }
  @keyframes fv-bounce { 35% { transform: translateY(9px) } 70% { transform: translateY(-2px) } }
  #fever .payline { position: absolute; left: 4px; right: 4px; top: 50%; height: 3px; margin-top: -1.5px; z-index: 3; opacity: 0;
    background: linear-gradient(90deg, transparent, #ff3c5a 10%, #fff 50%, #ff3c5a 90%, transparent); box-shadow: 0 0 14px #ff3c5a; }
  #fever.reach .payline { opacity: 1; animation: fv-blink .3s steps(2) infinite; }
  #fever.reach .reelbox { animation: fv-reachframe .3s steps(2) infinite; }
  @keyframes fv-reachframe { 0% { box-shadow: inset 0 1px 0 rgba(255,255,255,.3), 0 0 0 2px #2a2a2a, 0 0 0 5px #ff2a4a, 0 0 0 7px #fff, 0 0 60px #ff2a4a } }
  #fever .reachtext { position: absolute; left: 50%; top: -18px; transform: translate(-50%, -100%); white-space: nowrap; opacity: 0; z-index: 4; }
  #fever .reachtext .t3d { font-size: clamp(46px, 14vw, 76px); }
  #fever.reach .reachtext { animation: fv-pop .45s cubic-bezier(.2,1.8,.4,1) forwards; }
  @keyframes fv-pop { from { opacity: 0; transform: translate(-50%, -100%) scale(3) } to { opacity: 1; transform: translate(-50%, -100%) scale(1) } }
  @keyframes fv-blink { 50% { opacity: .35 } }
  #fever.align .reel .sym.hit .t3d { animation: fv-symflash .18s steps(2) infinite; }
  @keyframes fv-symflash { 0% { filter: brightness(2.2) drop-shadow(0 0 18px #fff) } }
  #fever.align .payline { opacity: 1; animation: fv-blink .12s steps(2) infinite; }

  /* 大当たり */
  #fever .title { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-36%); text-align: center; display: none; z-index: 8; }
  #fever.win .title { display: block; }
  #fever .plate { display: inline-block; padding: 4px 22px 5px; border-radius: 6px; font-weight: 900; font-size: clamp(16px, 4.6vw, 22px);
    letter-spacing: .45em; text-indent: .45em; color: #2a1300;
    background: linear-gradient(180deg, #fff6c8, #ffcf3a 50%, #b07800 52%, #ffe27a); box-shadow: 0 0 0 2px #2a1300, 0 0 20px rgba(255,190,40,.7);
    animation: fv-in .45s .25s cubic-bezier(.2,1.6,.4,1) both; }
  #fever .bigwrap { position: relative; margin: 14px 0 8px; }
  #fever .big { font-size: clamp(70px, 22vw, 136px); letter-spacing: .01em; --sw: 14px;
    animation: fv-bigslam .6s cubic-bezier(.2,1.5,.35,1) both; }
  #fever .big::after { z-index: 2; content: ""; position: absolute; inset: -10% -20%; pointer-events: none;
    background: linear-gradient(105deg, transparent 40%, rgba(255,255,255,.9) 50%, transparent 60%); background-size: 300% 100%;
    mix-blend-mode: overlay; animation: fv-shine 1.8s .7s ease-in-out infinite; }
  @keyframes fv-bigslam { from { transform: scale(5); opacity: 0 } 55% { opacity: 1 } to { transform: scale(1) } }
  @keyframes fv-shine { from { background-position: 150% 0 } to { background-position: -50% 0 } }
  #fever .flare { position: absolute; left: 50%; top: 50%; width: 160vw; height: 6px; margin: -3px 0 0 -80vw; pointer-events: none;
    background: radial-gradient(ellipse at center, #fff 0%, rgba(255,230,150,.9) 10%, rgba(255,180,60,.4) 30%, transparent 60%);
    filter: blur(1px); opacity: 0; animation: fv-flare 1.1s .15s ease-out both; }
  @keyframes fv-flare { 0% { opacity: 0; transform: scaleX(.2) } 20% { opacity: 1; transform: scaleX(1.2) } 100% { opacity: .35; transform: scaleX(1) } }
  #fever .badge { display: inline-block; margin-top: 12px; padding: 7px 20px; border-radius: 999px; font-weight: 900; font-size: 15px; letter-spacing: .05em;
    background: linear-gradient(90deg,#ff3b5c,#ff9f1c,#ffe14d,#3ddc84,#2bb3ff,#8c5cff,#ff3b5c); background-size: 200% 100%;
    color: #fff; text-shadow: 0 1px 0 #000, 0 0 6px rgba(0,0,0,.6); box-shadow: 0 0 0 2px #fff, 0 0 24px rgba(255,255,255,.5);
    animation: fv-in .45s 1.1s cubic-bezier(.2,1.6,.4,1) both, fv-rbtext 1.2s linear infinite; }
  #fever .msg { margin-top: 22px; font-size: 15px; line-height: 1.8; color: #fff; text-shadow: 0 1px 4px #000, 0 0 12px #000; animation: fv-fade .5s 1.6s both; }
  #fever .close { margin-top: 16px; font-size: 12px; opacity: .65; animation: fv-fade .5s 2.4s both; }
  @keyframes fv-in { from { opacity: 0; transform: scale(2) } }
  @keyframes fv-fade { from { opacity: 0; transform: translateY(10px) } }
  #fever .mute { position: absolute; right: 12px; top: 12px; z-index: 40; width: 40px; height: 40px; border-radius: 50%;
    border: 1px solid rgba(255,255,255,.3); background: rgba(0,0,0,.35); color: #fff; font-size: 18px; cursor: pointer; }

  /* 保留玉 */
  #fever .holds { position: absolute; left: 50%; bottom: max(5vh, 28px); transform: translateX(-50%); display: none; align-items: center; gap: 12px; z-index: 6;
    padding: 10px 18px; border-radius: 999px; background: rgba(0,0,0,.45); box-shadow: inset 0 0 0 1px rgba(255,255,255,.15); }
  #fever.reels .holds, #fever.lose .holds { display: flex; }
  #fever .hold { width: 20px; height: 20px; border-radius: 50%; position: relative;
    background: radial-gradient(circle at 35% 30%, #fff 0%, var(--c) 40%, var(--d) 100%); box-shadow: 0 0 10px var(--c), inset 0 -2px 4px rgba(0,0,0,.4); }
  #fever .hold.cur { width: 40px; height: 40px; margin-right: 10px; }
  #fever .hold.cur::after { content: ""; position: absolute; inset: -7px; border-radius: 50%; border: 2px solid rgba(255,255,255,.35); }
  #fever .hold.w { --c: #dfe6ef; --d: #6f7a8a; }
  #fever .hold.b { --c: #3d8bff; --d: #06205e; }
  #fever .hold.r { --c: #ff2a4a; --d: #5a0010; }
  #fever .hold.g { --c: #ffd54a; --d: #7a4a00; }
  #fever .hold.rb { --c: #fff; --d: #fff; background: conic-gradient(#ff3b5c, #ff9f1c, #ffe14d, #3ddc84, #2bb3ff, #8c5cff, #ff3b5c);
    animation: fv-spin 1s linear infinite; box-shadow: 0 0 18px #fff, 0 0 30px #ff9fff; }
  @keyframes fv-spin { to { transform: rotate(360deg) } }
  #fever .hold.change { animation: fv-hchange .7s ease-out; }
  #fever .hold.rb.change { animation: fv-hchange .7s ease-out, fv-spin 1s linear infinite; }
  @keyframes fv-hchange { 0%, 45% { transform: translateX(0) } 10% { transform: translateX(-3px) } 20% { transform: translateX(3px) } 30% { transform: translateX(-3px) } 40% { transform: translateX(3px) }
    55% { transform: scale(1.8); filter: brightness(3) } 100% { transform: scale(1); filter: none } }

  /* 図柄の背景モチーフ（梨・砂丘・温泉・カニ） */
  #fever .sym { position: relative; }
  #fever .sym .motif { position: absolute; left: 50%; top: 50%; width: 82%; height: 82%; transform: translate(-50%, -50%); opacity: .5; }
  #fever .sym .t3d { position: relative; z-index: 1; }

  /* キャラ（カニ） */
  #fever .crab { display: block; width: 100%; height: auto; overflow: visible; filter: drop-shadow(0 8px 16px rgba(0,0,0,.5)); }
  #fever .crabcut { position: absolute; left: -10%; right: -10%; top: 50%; height: min(52vw, 250px); margin-top: calc(min(52vw, 250px) / -2);
    transform: skewY(-7deg); z-index: 13; visibility: hidden; }
  #fever .crabcut.go { visibility: visible; }
  #fever .crabcut .band { position: absolute; inset: 0; transform: translateX(-110%);
    background: repeating-linear-gradient(90deg, rgba(255,255,255,.18) 0 4px, transparent 4px 22px), var(--band);
    box-shadow: 0 0 0 4px #fff, 0 0 0 8px rgba(0,0,0,.6), 0 0 60px var(--glow); }
  #fever .crabcut.go .band { animation: fv-bandL 1.5s cubic-bezier(.15,.9,.25,1) forwards; }
  @keyframes fv-bandL { 0% { transform: translateX(-110%) } 14% { transform: translateX(0) } 86% { transform: translateX(0) } 100% { transform: translateX(110%) } }
  #fever .crabcut .who { position: absolute; left: 12%; bottom: -14%; width: min(46vw, 230px); transform: skewY(7deg) translateX(-160%); }
  #fever .crabcut.go .who { animation: fv-crabin 1.5s cubic-bezier(.2,1.3,.35,1) forwards; }
  @keyframes fv-crabin { 0% { transform: skewY(7deg) translateX(-160%) rotate(-10deg) } 20% { transform: skewY(7deg) translateX(0) rotate(4deg) }
    30% { transform: skewY(7deg) translateX(0) rotate(0) } 86% { transform: skewY(7deg) translateX(4%) } 100% { transform: skewY(7deg) translateX(260%) } }
  #fever .crabcut .say { position: absolute; right: 13%; top: 50%; transform: translateY(-50%) skewY(7deg); opacity: 0; text-align: center; }
  #fever .crabcut .say .t3d { font-size: clamp(34px, 10.5vw, 62px); }
  #fever .crabcut.go .say { animation: fv-say 1.5s ease forwards; }
  @keyframes fv-say { 0%, 18% { opacity: 0; transform: translateY(-50%) skewY(7deg) scale(2.4) } 28% { opacity: 1; transform: translateY(-50%) skewY(7deg) scale(1) }
    86% { opacity: 1 } 100% { opacity: 0 } }
  #fever .crabcut.red { --band: linear-gradient(90deg, #3a0008, #e0102e 50%, #3a0008); --glow: #ff2a4a; }
  #fever .crabcut.gold { --band: linear-gradient(90deg, #3a2200, #d99a00 35%, #fff0a8 50%, #d99a00 65%, #3a2200); --glow: #ffcc33; }
  #fever .crabcut.rainbow { --band: linear-gradient(90deg,#ff3b5c,#ff9f1c,#ffe14d,#3ddc84,#2bb3ff,#8c5cff,#ff3b5c); --glow: #fff; }
  #fever .crabcut.rainbow .band { background-size: auto, 200% 100%; }
  #fever .crabcut.rainbow.go .band { animation: fv-bandL 1.5s cubic-bezier(.15,.9,.25,1) forwards, fv-rbband .5s linear infinite; }

  #fever .crabwin { position: absolute; right: 3%; bottom: 2vh; width: min(36vw, 170px); z-index: 9; display: none; }
  #fever.win .crabwin { display: block; animation: fv-crabpop .6s 1s cubic-bezier(.2,1.6,.4,1) both; }
  #fever.win .crabwin .crab { animation: fv-bob .5s 1.6s ease-in-out infinite alternate; transform-origin: 50% 100%; }
  @keyframes fv-crabpop { from { transform: translateY(120%) } }
  @keyframes fv-bob { from { transform: translateY(0) rotate(-5deg) } to { transform: translateY(-10px) rotate(5deg) } }

  /* プレミアム */
  #fever.premium .bg::after { background: radial-gradient(ellipse at 50% 42%, #fff 0%, #ff9fe0 18%, #7a3aff 45%, #120030 80%, #000 100%); }
  #fever .plate.pm { background: linear-gradient(90deg,#ff3b5c,#ff9f1c,#ffe14d,#3ddc84,#2bb3ff,#8c5cff); color: #fff; text-shadow: 0 1px 0 #000, 0 0 6px #000; box-shadow: 0 0 0 2px #fff, 0 0 24px #fff; }

  /* ハズレ */
  #fever.lose .machine { display: block; filter: saturate(.25) brightness(.55); transition: filter .8s; }
  #fever .losebox { position: absolute; left: 0; right: 0; bottom: calc(max(5vh, 28px) + 70px); text-align: center; z-index: 9; display: none; }
  #fever.lose .losebox { display: block; animation: fv-fade .6s .5s both; }
  #fever .losebox .t3d { font-size: clamp(36px, 11vw, 58px); }
  #fever .losebox .crab { width: min(30vw, 130px); margin: 0 auto 6px; transform: rotate(-6deg); }
  #fever .losebox p { margin-top: 12px; font-size: 14px; line-height: 1.8; color: #fff; text-shadow: 0 1px 4px #000; }
  #fever .losebox small { display: block; margin-top: 6px; font-size: 12px; opacity: .6; }

  @media (prefers-reduced-motion: reduce) {
    #fever *, #fever *::before, #fever *::after { animation-duration: .01s !important; animation-iteration-count: 1 !important; transition: none !important; }
  }`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const t3d = (text, cls) => `<span class="t3d ${cls}" data-text="${text}"><span class="face">${text}</span></span>`;


  /* オリジナルキャラ「カニ」（SVG） */
  let crabId = 0;
  function crabSVG(mood = 'happy') {
    const id = 'fvcrab' + (++crabId), O = '#3a0a03';
    const limb = d => `<path d="${d}" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${d}" fill="none" stroke="#e8432a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    const up = mood === 'happy';
    const armL = up ? 'M60 104 Q34 98 30 70' : 'M60 112 Q36 120 28 134';
    const armR = up ? 'M140 104 Q166 98 170 70' : 'M140 112 Q164 120 172 134';
    const claw = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
      <ellipse cx="0" cy="-13" rx="21" ry="14" transform="rotate(-22)" fill="url(#${id})" stroke="${O}" stroke-width="5"/>
      <ellipse cx="5" cy="7" rx="15" ry="9" transform="rotate(16)" fill="url(#${id})" stroke="${O}" stroke-width="5"/></g>`;
    const mouth = up
      ? `<path d="M86 118 Q100 140 114 118 Z" fill="#7a1208" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><path d="M93 126 Q100 133 107 126" fill="#ff7a8a"/>`
      : `<path d="M88 130 Q100 118 112 130" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/>`;
    const pupilDy = up ? 0 : 4;
    return `<svg class="crab" viewBox="0 0 200 175" aria-hidden="true">
      <defs><radialGradient id="${id}" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#ffb08a"/><stop offset=".5" stop-color="#f0462a"/><stop offset="1" stop-color="#a81e0b"/></radialGradient></defs>
      ${limb('M54 122 L26 130 L16 150')}${limb('M58 134 L36 150 L30 168')}${limb('M146 122 L174 130 L184 150')}${limb('M142 134 L164 150 L170 168')}
      ${limb(armL)}${limb(armR)}
      ${up ? claw(28, 58, -18) + claw(172, 58, 18) : claw(26, 142, 160) + claw(174, 142, -160)}
      ${limb('M84 80 L80 56')}${limb('M116 80 L120 56')}
      <ellipse cx="100" cy="114" rx="66" ry="46" fill="url(#${id})" stroke="${O}" stroke-width="5"/>
      <ellipse cx="80" cy="96" rx="24" ry="10" fill="#fff" opacity=".35"/>
      <path d="M40 104 Q100 70 160 104" fill="none" stroke="${O}" stroke-width="15" stroke-linecap="round"/>
      <path d="M40 104 Q100 70 160 104" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
      <path d="M156 100 l16 -10 M156 100 l18 4" stroke="${O}" stroke-width="10" stroke-linecap="round"/>
      <path d="M156 100 l16 -10 M156 100 l18 4" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      <circle cx="100" cy="86" r="7" fill="#e0102e"/>
      <circle cx="78" cy="44" r="18" fill="#fff" stroke="${O}" stroke-width="5"/><circle cx="122" cy="44" r="18" fill="#fff" stroke="${O}" stroke-width="5"/>
      <circle cx="82" cy="${47 + pupilDy}" r="8.5" fill="#1a0805"/><circle cx="118" cy="${47 + pupilDy}" r="8.5" fill="#1a0805"/>
      <circle cx="85" cy="${43 + pupilDy}" r="3" fill="#fff"/><circle cx="121" cy="${43 + pupilDy}" r="3" fill="#fff"/>
      ${up ? '' : `<path d="M60 30 l10 -4 M140 30 l-10 -4" stroke="${O}" stroke-width="4" stroke-linecap="round"/>
        <path d="M150 58 q6 10 0 14 q-6 -4 0 -14z" fill="#8fd0ff" stroke="#1a4a8a" stroke-width="2"/>`}
      <ellipse cx="66" cy="122" rx="10" ry="6" fill="#ff8fa3" opacity=".85"/><ellipse cx="134" cy="122" rx="10" ry="6" fill="#ff8fa3" opacity=".85"/>
      ${mouth}
    </svg>`;
  }
  const motifs = {
    1: '<svg class="motif" viewBox="0 0 40 40"><path d="M20 9c-7 2-12 8-12 15 0 7 5 12 12 12s12-5 12-12c0-7-5-13-12-15z" fill="#b9c94a"/><path d="M20 10V4" stroke="#6a4a1a" stroke-width="2.5" stroke-linecap="round"/><path d="M21 7c4-4 8-3 10-2-3 3-6 4-10 2z" fill="#5a8a2a"/></svg>',
    3: '<svg class="motif" viewBox="0 0 40 40"><path d="M0 32 Q10 14 20 24 T40 18 V40 H0Z" fill="#e8c27a"/><path d="M0 36 Q14 26 26 32 T40 30 V40 H0Z" fill="#c99a4a"/><circle cx="31" cy="9" r="5" fill="#ffd54a"/></svg>',
    5: '<svg class="motif" viewBox="0 0 40 40"><path d="M6 26 a14 8 0 0 0 28 0" fill="none" stroke="#ff6a8a" stroke-width="3.5" stroke-linecap="round"/><path d="M13 22c-3-4 3-6 0-11M20 22c-3-4 3-6 0-12M27 22c-3-4 3-6 0-11" fill="none" stroke="#ff6a8a" stroke-width="3" stroke-linecap="round"/></svg>',
    7: '<svg class="motif" viewBox="0 0 40 40"><ellipse cx="20" cy="25" rx="13" ry="9" fill="#ff5a3a"/><circle cx="8" cy="12" r="5" fill="#ff5a3a"/><circle cx="32" cy="12" r="5" fill="#ff5a3a"/><circle cx="16" cy="17" r="2.5" fill="#fff"/><circle cx="24" cy="17" r="2.5" fill="#fff"/></svg>',
    9: '<svg class="motif" viewBox="0 0 40 40"><path d="M20 9c-7 2-12 8-12 15 0 7 5 12 12 12s12-5 12-12c0-7-5-13-12-15z" fill="#b9c94a"/><path d="M20 10V4" stroke="#6a4a1a" stroke-width="2.5" stroke-linecap="round"/><path d="M21 7c4-4 8-3 10-2-3 3-6 4-10 2z" fill="#5a8a2a"/></svg>',
  };

  /* =========================================================
   * 画面の部品
   * ======================================================= */
  const root = document.createElement('div');
  root.id = 'fever';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div class="bg"></div>
    <canvas class="back"></canvas>
    <div class="cam">
      <div class="machine">
        <div class="reachtext">${t3d('リーチ!!', 'red')}</div>
        <div class="reelbox">
          <div class="reel"><div class="strip"></div></div>
          <div class="reel"><div class="strip"></div></div>
          <div class="reel"><div class="strip"></div></div>
        </div>
        <div class="payline"></div>
      </div>
      <div class="holds"><div class="hold cur w"></div><div class="hold w"></div><div class="hold w"></div><div class="hold w"></div></div>
      <div class="losebox">${crabSVG('sad')}${t3d('ざんねん…', 'chrome')}<p>もう一度「と」を5回タップで再挑戦！</p><small>タップで閉じる</small></div>
      <div class="crabwin">${crabSVG('happy')}</div>
      <div class="title">
        <div class="plate">とみやま</div>
        <div class="bigwrap"><div class="flare"></div>${t3d('FEVER', 'gold big')}</div>
        <div class="badge">継続率 100%</div>
        <p class="msg">大当たりおめでとうございます！<br>ご相談も、お気軽にどうぞ。</p>
        <p class="close">タップで閉じる</p>
      </div>
      <div class="cutin"><div class="band"></div><span class="label"></span></div>
      <div class="crabcut"><div class="band"></div><div class="who">${crabSVG('happy')}</div><div class="say"></div></div>
    </div>
    <canvas class="front"></canvas>
    <div class="flash"></div>
    <button class="mute" type="button" aria-label="音のオン・オフ">🔊</button>`;
  document.body.appendChild(root);

  const $ = s => root.querySelector(s);
  const cam = $('.cam'), flashEl = $('.flash'), cutin = $('.cutin'), muteBtn = $('.mute');
  const crabcut = $('.crabcut'), plate = $('.plate'), bigEl = $('.big');
  const holdEls = [...root.querySelectorAll('.hold')];
  const back = $('canvas.back'), front = $('canvas.front');
  const bctx = back.getContext('2d'), fctx = front.getContext('2d');

  const restart = (el, ...cls) => { el.classList.remove(...cls); void el.offsetWidth; el.classList.add(...cls); };
  const flash = () => restart(flashEl, 'go');
  const punch = () => { cam.classList.remove('shake'); restart(cam, 'punch'); };
  const shake = () => restart(cam, 'punch', 'shake');

  /* =========================================================
   * 音（Web Audio で合成：リバーブ＋コンプで厚みを出す）
   * iPhone はマナーモードでは鳴らない
   * ======================================================= */
  let ac = null, dry, wet, muted = false, noiseBuf;
  function initAudio() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -16; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .25;
        const out = ac.createGain(); out.gain.value = .85;
        comp.connect(out).connect(ac.destination);
        dry = ac.createGain(); dry.connect(comp);
        const rev = ac.createConvolver();
        const len = ac.sampleRate * 2.6, ir = ac.createBuffer(2, len, ac.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
        rev.buffer = ir;
        wet = ac.createGain(); wet.gain.value = .32; wet.connect(rev).connect(comp);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      }
      ac.resume();
    } catch (e) { ac = null; }
  }
  const T = (at = 0) => ac.currentTime + at;
  function route(node, rev = 1) { node.connect(dry); if (rev) { const g = ac.createGain(); g.gain.value = rev; node.connect(g).connect(wet); } }
  function env(g, t, vol, atk, dur) {
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atk);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  }
  function osc({ f, to, dur = .3, vol = .3, type = 'sine', at = 0, atk = .005, detune = 0, lp, lpTo, q = 1, rev = 1, curve = 'exp' }) {
    if (!ac || muted) return;
    const t = T(at), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(f, t);
    if (to) curve === 'exp' ? o.frequency.exponentialRampToValueAtTime(to, t + dur) : o.frequency.linearRampToValueAtTime(to, t + dur);
    let node = o;
    if (lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = q; fl.frequency.setValueAtTime(lp, t);
      if (lpTo) fl.frequency.exponentialRampToValueAtTime(lpTo, t + dur); node = o.connect(fl); }
    node.connect(g); env(g, t, vol, atk, dur); route(g, rev);
    o.start(t); o.stop(t + dur + .05);
  }
  function noise({ dur = .3, vol = .3, at = 0, type = 'lowpass', f = 8000, to, q = .7, atk = .002, rev = .6 }) {
    if (!ac || muted) return;
    const t = T(at), s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
    s.connect(fl).connect(g); env(g, t, vol, atk, dur); route(g, rev);
    s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  // 金管っぽい音：ノコギリ波3本をずらして重ね、フィルタを開く
  function brass(f, at, dur, vol = .12) {
    [-9, 0, 9].forEach(d => osc({ f, dur, vol, type: 'sawtooth', at, atk: .04, detune: d, lp: 900, lpTo: 3800, q: 2, rev: .8 }));
    osc({ f: f / 2, dur, vol: vol * .7, type: 'sawtooth', at, atk: .04, lp: 600, lpTo: 1500 });
  }
  const sfx = {
    impact(size = 1, at = 0) {
      osc({ f: 120 * size, to: 32, dur: .9 * size, vol: .9, at });
      noise({ dur: .5 * size, vol: .55, at, f: 4000, to: 150 });
      noise({ dur: .05, vol: .5, at, type: 'highpass', f: 3000, rev: 0 });
    },
    whoosh(at = 0, dur = .35) { noise({ dur, vol: .35, at, type: 'bandpass', f: 300, to: 5000, q: 1.2, atk: dur * .7, rev: .3 }); },
    kyuin(at = 0) { // キュイン
      osc({ f: 900, to: 2800, dur: .14, vol: .22, type: 'square', at, lp: 6000, rev: .6 });
      osc({ f: 2800, to: 2600, dur: .5, vol: .16, type: 'square', at: at + .13, lp: 5000, rev: 1 });
      osc({ f: 1400, to: 4200, dur: .14, vol: .12, type: 'sine', at });
    },
    freeze() {
      sfx.impact(1.6);
      [0, 7, -7].forEach(d => osc({ f: 2400, to: 50, dur: 1.5, vol: .14, type: 'sawtooth', detune: d, lp: 5000, lpTo: 120, q: 9, at: .05 }));
      osc({ f: 48, dur: 2.2, vol: .35, type: 'triangle', atk: .3 });
    },
    cut(step) {
      sfx.whoosh(0, .18);
      sfx.impact(.7, .16);
      const base = [261.6, 293.7, 329.6][step];
      [1, 1.26, 1.5].forEach(m => brass(base * m * 2, .16, .5, .07));
    },
    rainbow() {
      sfx.whoosh(0, .2); sfx.impact(1.3, .18); sfx.kyuin(.18); sfx.kyuin(.55);
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => osc({ f, dur: .9, vol: .07, type: 'triangle', at: .2 + i * .045 }));
      [1, 1.26, 1.5, 2].forEach(m => brass(349 * m, .2, 1.2, .07));
    },
    stop() { osc({ f: 180, to: 45, dur: .2, vol: .7, rev: .3 }); noise({ dur: .07, vol: .45, type: 'highpass', f: 2000, rev: .2 }); },
    reach() {
      sfx.impact(1, 0);
      for (let i = 0; i < 6; i++) [-12, 12].forEach(d => osc({ f: 440, to: 880, dur: .28, vol: .08, type: 'sawtooth', detune: d, at: .1 + i * .28, lp: 2500, q: 4, curve: 'lin' }));
      osc({ f: 55, dur: 3.5, vol: .25, type: 'sawtooth', at: .1, atk: .5, lp: 200 });
    },
    beat() { osc({ f: 70, to: 40, dur: .25, vol: .8, rev: .2 }); osc({ f: 70, to: 40, dur: .2, vol: .5, at: .13, rev: .2 }); },
    align() { for (let i = 0; i < 3; i++) sfx.kyuin(i * .3); },
    holdChange(level) { // 保留変化：色が上がるほど派手に
      noise({ dur: .3, vol: .3, type: 'bandpass', f: 800, to: 6000, q: 2, atk: .25, rev: .3 });
      sfx.impact(.6, .3);
      [1, 1.26, 1.5, 2].slice(0, 2 + level).forEach((m, i) => osc({ f: 660 * m, dur: .5, vol: .1, type: 'triangle', at: .3 + i * .05 }));
      if (level >= 2) sfx.kyuin(.32);
    },
    crab() { sfx.whoosh(0, .2); sfx.impact(.9, .2); [1, 1.26, 1.5].forEach(m => brass(392 * m, .22, .7, .07)); sfx.kyuin(.25); },
    lose() {
      osc({ f: 200, to: 60, dur: .6, vol: .4, rev: .4 });
      [392, 349, 311, 262].forEach((f, i) => osc({ f, dur: .45, vol: .1, type: 'triangle', at: .3 + i * .28 }));
    },
    premium() {
      sfx.impact(2); for (let i = 0; i < 6; i++) sfx.kyuin(i * .2);
      [523, 659, 784, 1047, 1319, 1568, 2093, 2637].forEach((f, i) => osc({ f, dur: 1.4, vol: .06, type: 'triangle', at: .1 + i * .04 }));
    },
    fever() {
      sfx.impact(2.2);
      noise({ dur: 2.5, vol: .12, type: 'highpass', f: 6000, atk: .02, rev: 1 }); // きらきら
      const C = 523.25;
      const mel = [[1, 0, .14], [1.26, .15, .14], [1.5, .3, .14], [2, .45, .5], [1.5, .98, .14], [2, 1.13, 1.6]];
      mel.forEach(([m, at, d]) => brass(C * m, at + .25, d, .1));
      [1, 1.26, 1.5].forEach(m => brass(C * m / 2, 1.38, 1.6, .06));
      [2093, 2637, 3136, 4186].forEach((f, i) => osc({ f, dur: 1.2, vol: .05, type: 'sine', at: 1.38 + i * .06 }));
    },
  };
  muteBtn.addEventListener('click', e => { e.stopPropagation(); muted = !muted; muteBtn.textContent = muted ? '🔇' : '🔊'; });

  /* =========================================================
   * キャンバス演出（後光・集中線・衝撃波・火花・紙吹雪・玉ボケ）
   * ======================================================= */
  let W = 0, H = 0, raf = 0;
  const fx = { rays: 0, rainbowRays: false, lines: 0, bokeh: 0, sparks: [], rings: [], papers: [], dots: [] };
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    for (const [c, x] of [[back, bctx], [front, fctx]]) { c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
  }
  const CX = () => W / 2, CY = () => H * .46;
  const golds = ['#fff6d0', '#ffd54a', '#ffb300', '#ffffff'];
  const rainbow = ['#ff3b5c', '#ff9f1c', '#ffe14d', '#3ddc84', '#2bb3ff', '#8c5cff'];
  function burst(n, x = CX(), y = CY(), pal = golds, power = 1) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (3 + Math.random() * 14) * power;
      fx.sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, d: .01 + Math.random() * .02, c: pal[i % pal.length], w: 1.5 + Math.random() * 2.5 });
    }
  }
  function ring(color = '#fff', x = CX(), y = CY(), speed = 18, width = 14) { if (!reduced) fx.rings.push({ x, y, r: 10, v: speed, w: width, life: 1, c: color }); }
  function confetti(n) {
    if (reduced) return;
    for (let i = 0; i < n; i++) fx.papers.push({ x: Math.random() * W, y: -20 - Math.random() * H * .6, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3,
      r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: i % 3 ? golds[i % 4] : rainbow[i % 6], s: 6 + Math.random() * 6 });
  }
  function seedBokeh() {
    fx.dots = Array.from({ length: 26 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 10 + Math.random() * 40, v: .2 + Math.random() * .6, a: Math.random() }));
  }
  function frame() {
    const t = performance.now() / 1000, cx = CX(), cy = CY(), R = Math.hypot(W, H);
    bctx.clearRect(0, 0, W, H); fctx.clearRect(0, 0, W, H);

    // 玉ボケ（背景）
    if (fx.bokeh > 0) {
      bctx.globalCompositeOperation = 'lighter';
      for (const d of fx.dots) {
        d.y -= d.v; if (d.y < -50) { d.y = H + 50; d.x = Math.random() * W; }
        const g = bctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
        const a = fx.bokeh * (.08 + .06 * Math.sin(t * 2 + d.a * 6));
        g.addColorStop(0, `rgba(255,220,160,${a})`); g.addColorStop(1, 'rgba(255,220,160,0)');
        bctx.fillStyle = g; bctx.beginPath(); bctx.arc(d.x, d.y, d.r, 0, 7); bctx.fill();
      }
      bctx.globalCompositeOperation = 'source-over';
    }
    // 後光（2層を逆回転）
    if (fx.rays > 0) {
      for (const [n, spd, w, alpha] of [[16, .35, .085, .55], [10, -.22, .05, .35]]) {
        bctx.save(); bctx.translate(cx, cy); bctx.rotate(t * spd);
        for (let i = 0; i < n; i++) {
          bctx.rotate(Math.PI * 2 / n);
          const g = bctx.createLinearGradient(0, 0, R, 0);
          if (fx.rainbowRays) { const h = (i * 360 / n + t * 120) % 360; g.addColorStop(0, `hsla(${h},100%,75%,${alpha * fx.rays})`); g.addColorStop(1, `hsla(${h},100%,60%,0)`); }
          else { g.addColorStop(0, `rgba(255,236,170,${alpha * fx.rays})`); g.addColorStop(.6, `rgba(255,190,60,${alpha * .4 * fx.rays})`); g.addColorStop(1, 'rgba(255,170,40,0)'); }
          bctx.fillStyle = g; bctx.beginPath(); bctx.moveTo(0, 0); bctx.lineTo(R, -R * w); bctx.lineTo(R, R * w); bctx.closePath(); bctx.fill();
        }
        bctx.restore();
      }
      const core = bctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W, H) * .5);
      core.addColorStop(0, `rgba(255,255,230,${.55 * fx.rays})`); core.addColorStop(1, 'rgba(255,200,80,0)');
      bctx.fillStyle = core; bctx.fillRect(0, 0, W, H);
    }
    // 集中線（毎フレーム描き直してチラつかせる）
    if (fx.lines > 0) {
      fctx.save(); fctx.translate(cx, cy);
      const r0 = Math.min(W, H) * .42;
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * Math.PI * 2, w = .004 + Math.random() * .012;
        fctx.fillStyle = `rgba(255,255,255,${(.25 + Math.random() * .5) * fx.lines})`;
        const r1 = r0 + Math.random() * r0 * .5;
        fctx.beginPath(); fctx.moveTo(Math.cos(a - w) * R, Math.sin(a - w) * R); fctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        fctx.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); fctx.fill();
      }
      fctx.restore();
    }
    // 衝撃波
    fctx.globalCompositeOperation = 'lighter';
    fx.rings = fx.rings.filter(r => r.life > 0);
    for (const r of fx.rings) {
      r.r += r.v; r.v *= .97; r.life -= .025;
      fctx.strokeStyle = r.c; fctx.globalAlpha = Math.max(r.life, 0); fctx.lineWidth = r.w * Math.max(r.life, 0);
      fctx.beginPath(); fctx.arc(r.x, r.y, r.r, 0, 7); fctx.stroke();
    }
    // 火花（尾を引く）
    fx.sparks = fx.sparks.filter(p => p.life > 0);
    for (const p of fx.sparks) {
      p.px = p.x; p.py = p.y; p.x += p.vx; p.y += p.vy; p.vx *= .955; p.vy = p.vy * .955 + .2; p.life -= p.d;
      fctx.globalAlpha = Math.max(p.life, 0); fctx.strokeStyle = p.c; fctx.lineWidth = p.w; fctx.lineCap = 'round';
      fctx.beginPath(); fctx.moveTo(p.px - p.vx * 1.5, p.py - p.vy * 1.5); fctx.lineTo(p.x, p.y); fctx.stroke();
    }
    fctx.globalCompositeOperation = 'source-over'; fctx.globalAlpha = 1;
    // 紙吹雪
    fx.papers = fx.papers.filter(p => p.y < H + 30);
    for (const p of fx.papers) {
      p.x += p.vx + Math.sin(p.y / 40) * .6; p.y += p.vy; p.r += p.vr;
      fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.r); fctx.scale(1, Math.abs(Math.cos(p.r * 2)) + .15);
      fctx.fillStyle = p.c; fctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); fctx.restore();
    }
    raf = requestAnimationFrame(frame);
  }
  const fade = (key, to, ms) => new Promise(done => {
    const from = fx[key], t0 = performance.now();
    const step = () => { const k = Math.min((performance.now() - t0) / ms, 1); fx[key] = from + (to - from) * k; k < 1 ? requestAnimationFrame(step) : done(); };
    step();
  });

  /* =========================================================
   * リール（円筒っぽく見せるため、中央から離れた図柄をつぶす）
   * ======================================================= */
  const N = 9, REPEAT = 4, colorOf = n => (n === 7 ? 'red' : n % 2 ? 'blue' : 'chrome');
  const reels = [...root.querySelectorAll('.reel')].map(el => {
    const strip = el.querySelector('.strip'), syms = [];
    for (let r = 0; r < REPEAT; r++) for (let n = 1; n <= N; n++) {
      const d = document.createElement('div');
      d.className = 'sym'; d.dataset.n = n; d.innerHTML = (motifs[n] || '') + t3d(String(n), colorOf(n)); strip.appendChild(d); syms.push(d);
    }
    return { el, strip, syms, pos: Math.random() * N, v: 0, anim: null, onTick: null, lastInt: 0 };
  });
  const symH = () => reels[0].syms[0].offsetHeight; // transform の縮小に影響されない高さ
  function draw(r) {
    const h = symH(), c = N + ((r.pos % N) + N) % N;
    r.strip.style.transform = `translateY(${-(c - 1) * h}px)`;
    for (let i = Math.floor(c) - 2; i <= Math.ceil(c) + 2; i++) {
      const s = r.syms[i]; if (!s) continue;
      const d = i - c; // 中央からのずれ（図柄何個分か）
      s.style.transform = `scaleY(${Math.max(Math.cos(d * .62), .15)})`;
    }
  }
  let reelRaf = 0, last = 0;
  function reelLoop(t) {
    const dt = Math.min((t - (last || t)) / 1000, .05); last = t;
    for (const r of reels) {
      if (r.anim) {
        const a = r.anim, k = Math.min((t - a.t0) / a.dur, 1);
        r.pos = a.from - a.dist * (1 - Math.pow(1 - k, 3));
        const speed = 3 * a.dist / a.dur * 1000 * Math.pow(1 - k, 2);
        r.el.classList.toggle('blur', speed > 10);
        const n = Math.floor(r.pos);
        if (r.onTick && n !== r.lastInt && speed < 9) r.onTick();
        r.lastInt = n;
        if (k >= 1) { r.anim = null; r.v = 0; r.pos = a.to; r.el.classList.remove('blur'); restart(r.el, 'stop'); a.done(); }
      } else if (r.v) {
        r.pos -= r.v * dt; r.el.classList.toggle('blur', r.v > 10);
      }
      draw(r);
    }
    reelRaf = requestAnimationFrame(reelLoop);
  }
  // 今の速度を保ったまま、指定時間で図柄 target に止める（三次の減速）
  function stopReel(r, dur, target = 7) {
    return new Promise(done => {
      const from = r.pos;
      let to = Math.floor(from - r.v * dur / 1000 / 3);
      while (((to % N) + N) % N !== target - 1) to--; // 並びの (target-1) 番目 = 図柄 target
      const dist = from - to;
      r.lastInt = Math.floor(from);
      r.anim = { from, to, dist, dur: reduced ? 1 : 3 * dist / r.v * 1000, t0: performance.now(), done };
    });
  }

  /* =========================================================
   * 抽選
   *   その日の1回目は必ず当たり（名刺から一度だけ試す人のため）。
   *   2回目以降：プレミアム 8% / 当たり 42% / ハズレ 50%
   * ======================================================= */
  const pick = (arr, w) => { let x = Math.random() * w.reduce((a, b) => a + b); for (let i = 0; i < arr.length; i++) if ((x -= w[i]) < 0) return arr[i]; return arr[0]; };
  let plays = 0;
  function lottery() {
    const first = plays++ === 0, x = Math.random();
    const forced = new URLSearchParams(location.search).get('fever'); // 確認用：?fever=win / lose / premium
    const kind = ['win', 'lose', 'premium'].includes(forced) ? forced
      : first ? (x < .15 ? 'premium' : 'win') : (x < .08 ? 'premium' : x < .5 ? 'win' : 'lose');
    if (kind === 'premium') return { kind, freeze: true };
    if (kind === 'win') {
      const step = pick([1, 2, 3], [4, 4, 2]);
      return { kind, step, freeze: Math.random() < .5, reach: true, crab: Math.random() < .7,
        hold: step === 3 ? 'rb' : pick(['r', 'g'], [5, 5]), say: step === 3 ? '確定やで！' : 'アツいで！' };
    }
    const reach = Math.random() < .6;
    return { kind, step: pick([-1, 0, 1], [3, 4, 3]), freeze: false, reach, crab: reach && Math.random() < .3,
      hold: reach ? pick(['b', 'r'], [7, 3]) : 'w', say: 'いけるか…？' };
  }
  const holdLevel = { w: 0, b: 1, r: 2, g: 3, rb: 4 };
  function setHold(el, c) { el.className = 'hold' + (el === holdEls[0] ? ' cur ' : ' ') + c; }

  /* =========================================================
   * 演出の流れ
   * ======================================================= */
  let taps = 0, tapTimer, running = false, closable = false, session = 0;
  avatar.addEventListener('click', () => {
    if (running) return;
    restart(avatar, 'poke');
    taps++; clearTimeout(tapTimer);
    tapTimer = setTimeout(() => (taps = 0), 700);
    if (taps >= 5) { taps = 0; initAudio(); start(); }
  });

  async function start() {
    const id = ++session;
    const alive = () => id === session;
    const o = lottery();
    running = true; closable = false;
    document.body.style.overflow = 'hidden';
    resize(); addEventListener('resize', resize); seedBokeh();
    Object.assign(fx, { rays: 0, rainbowRays: false, lines: 0, bokeh: 0, sparks: [], rings: [], papers: [] });
    root.className = 'on';
    raf = requestAnimationFrame(frame);
    holdEls.forEach((el, i) => setHold(el, i === 0 ? 'w' : pick(['w', 'b'], [8, 2])));

    // 1. フリーズ（当たりの半分とプレミアムだけ）
    if (o.freeze) {
      shake(); sfx.freeze(); buzz([600]);
      await sleep(o.kind === 'premium' ? 2800 : 2300); if (!alive()) return;
    } else {
      await sleep(250); if (!alive()) return;
    }
    flash(); root.classList.add('lit'); fade('bokeh', 1, 600);

    if (o.kind === 'premium') return premium(alive);

    // 2. ステップアップ予告（抽選結果に応じて途中で止まる）
    const steps = [['blue', 'チャンス'], ['red', '激アツ'], ['gold', '超激アツ'], ['rainbow', '確定']];
    for (let i = 0; i <= o.step; i++) {
      await cutIn(...steps[i], i); if (!alive()) return;
    }
    cutin.className = 'cutin';

    // 3. リール
    root.classList.add('reels'); punch();
    reels.forEach(r => { r.v = 30 + Math.random() * 4; r.anim = null; r.onTick = null; });
    last = 0; reelRaf = requestAnimationFrame(reelLoop);
    await sleep(1100); if (!alive()) return;

    if (!o.reach) { // リーチなしでハズレ
      const L = 1 + (Math.random() * 9 | 0); let R = 1 + (Math.random() * 9 | 0); if (R === L) R = (R % 9) + 1;
      await stopReel(reels[0], 450, L); sfx.stop();
      await sleep(250); if (!alive()) return;
      await stopReel(reels[2], 450, R); sfx.stop();
      await sleep(200); if (!alive()) return;
      await stopReel(reels[1], 450, 1 + (Math.random() * 9 | 0)); sfx.stop();
      return lose(alive);
    }

    await stopReel(reels[0], 450); sfx.stop(); buzz(30);
    await sleep(380); if (!alive()) return;
    await stopReel(reels[2], 450); sfx.stop(); buzz(30);
    root.classList.add('reach'); sfx.reach(); buzz([60, 60, 60]);
    flash(); ring('#ff3c5a', CX(), CY(), 20, 12); fade('lines', 1, 300);
    await sleep(700); if (!alive()) return;

    // 保留変化
    setHold(holdEls[0], o.hold); restart(holdEls[0], 'change');
    sfx.holdChange(holdLevel[o.hold]); buzz(40);
    if (holdLevel[o.hold] >= 3) setTimeout(() => { const b = holdEls[0].getBoundingClientRect(); burst(40, b.left + b.width / 2, b.top + b.height / 2, o.hold === 'rb' ? rainbow : golds, .6); }, 380);
    await sleep(800); if (!alive()) return;

    // キャラのカットイン
    if (o.crab) {
      await crabIn(o.say, o.step >= 3 ? 'rainbow' : o.kind === 'win' && o.step >= 2 ? 'gold' : 'red'); if (!alive()) return;
    }

    reels[1].onTick = () => { sfx.beat(); buzz(25); };
    await stopReel(reels[1], 3800, o.kind === 'win' ? 7 : 8); if (!alive()) return;
    reels[1].onTick = null;
    fx.lines = 0;
    if (o.kind === 'lose') return lose(alive);
    await align(alive); if (!alive()) return;
    fever(alive, false);
  }

  async function cutIn(cls, text, i) {
    cutin.className = 'cutin ' + cls;
    cutin.querySelector('.label').innerHTML = t3d(text, cls);
    restart(cutin, 'go');
    if (cls !== 'rainbow') {
      sfx.cut(Math.min(i, 2)); buzz(40);
      setTimeout(() => { punch(); ring({ blue: '#4da3ff', red: '#ff4d6d', gold: '#ffd54a' }[cls], CX(), CY(), 16, 10); }, 160);
      await sleep(880);
    } else {
      sfx.rainbow(); buzz([80, 40, 80, 40, 160]);
      setTimeout(() => { flash(); shake(); ring('#fff', CX(), CY(), 22, 18); burst(120, CX(), CY(), rainbow, 1.2); }, 180);
      await sleep(1450);
    }
  }

  async function crabIn(text, cls) {
    crabcut.className = 'crabcut ' + cls;
    crabcut.querySelector('.say').innerHTML = t3d(text, cls === 'red' ? 'red' : cls === 'gold' ? 'gold' : 'rainbow');
    restart(crabcut, 'go');
    sfx.crab(); buzz([50, 40, 80]);
    setTimeout(() => { punch(); ring(cls === 'red' ? '#ff4d6d' : '#ffd54a', CX(), CY(), 18, 12); }, 220);
    await sleep(1550);
    crabcut.className = 'crabcut';
  }

  // 図柄揃い → ヒットストップ
  async function align(alive) {
    root.classList.remove('reach'); root.classList.add('align');
    reels.forEach(r => r.syms.forEach(s => s.classList.toggle('hit', s.dataset.n === '7')));
    sfx.align(); ring('#fff', CX(), CY(), 14, 8);
    await sleep(1150); if (!alive()) return;
    flashEl.classList.add('hold');
    await sleep(160);
    flashEl.classList.remove('hold');
  }

  // プレミアム：虹カットイン → キャラ → 7が揃ったまま回る「全回転」
  async function premium(alive) {
    sfx.premium(); fx.rainbowRays = true;
    await cutIn('rainbow', 'プレミアム', 3); if (!alive()) return;
    cutin.className = 'cutin';
    await crabIn('来たで！！', 'rainbow'); if (!alive()) return;
    root.classList.add('reels', 'reach'); flash(); shake();
    holdEls.forEach(el => setHold(el, 'rb'));
    const base = N * 2 + 6; // 中央に「7」
    reels.forEach(r => { r.pos = base; r.v = 7; r.anim = null; r.onTick = null; });
    last = 0; reelRaf = requestAnimationFrame(reelLoop);
    fade('lines', 1, 300); fx.rays = 0; fade('rays', .5, 800);
    for (let i = 0; i < 5; i++) setTimeout(() => alive() && sfx.kyuin(), i * 500);
    await sleep(2600); if (!alive()) return;
    await Promise.all(reels.map(r => stopReel(r, 1400)));
    sfx.stop(); fx.lines = 0; fx.rays = 0;
    await align(alive); if (!alive()) return;
    fever(alive, true);
  }

  async function lose(alive) {
    root.classList.remove('reach', 'reels'); root.classList.add('lose');
    fade('bokeh', .2, 600);
    sfx.lose();
    await sleep(900);
    if (alive()) closable = true;
  }

  // 大当たり
  async function fever(alive, isPremium) {
    root.classList.remove('align', 'reels', 'reach'); root.classList.add('win');
    if (isPremium) root.classList.add('premium');
    plate.textContent = isPremium ? 'PREMIUM' : 'とみやま';
    plate.classList.toggle('pm', isPremium);
    bigEl.className = 't3d big ' + (isPremium ? 'rainbow' : 'gold');
    flash(); shake(); sfx.fever(); buzz([250, 80, 250, 80, 500]);
    fx.rainbowRays = isPremium; fx.rays = .2; fade('rays', 1, 700);
    const pal = isPremium ? rainbow : golds;
    ring('#fff', CX(), CY(), 26, 22); setTimeout(() => ring(pal[1], CX(), CY(), 20, 14), 120); setTimeout(() => ring(pal[2], CX(), CY(), 15, 10), 260);
    burst(180, CX(), CY(), pal, 1.3);
    setTimeout(() => burst(110, W * .2, H * .38, rainbow), 260);
    setTimeout(() => burst(110, W * .8, H * .38, rainbow), 420);
    setTimeout(() => { if (alive()) { confetti(isPremium ? 220 : 150); shake(); ring('#fff6d0', CX(), CY(), 18, 10); } }, 1400);
    await sleep(1300);
    if (alive()) closable = true;
  }

  function close() {
    if (!closable) return;
    session++; closable = false;
    cancelAnimationFrame(raf); cancelAnimationFrame(reelRaf);
    removeEventListener('resize', resize);
    root.className = ''; flashEl.className = 'flash'; cutin.className = 'cutin'; crabcut.className = 'crabcut'; cam.className = 'cam';
    reels.forEach(r => r.syms.forEach(s => s.classList.remove('hit')));
    document.body.style.overflow = '';
    running = false;
  }
  root.addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();
