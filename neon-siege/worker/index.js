const page = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
  <meta name="theme-color" content="#090a18">
  <title>Neon Siege — 2D Arena Shooter</title>
  <style>
    :root {
      color-scheme: dark;
      font-family: "Courier New", ui-monospace, monospace;
      --ink: #edf3ff;
      --muted: #9b93bd;
      --lime: #ff4fb8;
      --cyan: #38bdf8;
      --purple: #9b5cff;
      --red: #ff4057;
      --panel: rgba(10, 10, 27, .94);
    }
    * { box-sizing: border-box; }
    html, body { width: 100%; height: 100%; margin: 0; overflow: hidden; background: #090a18; }
    body { color: var(--ink); }
    canvas { position: fixed; inset: 0; width: 100%; height: 100%; cursor: crosshair; touch-action: none; }
    .grain {
      position: fixed; inset: 0; pointer-events: none; z-index: 2; opacity: .12;
      background-image: repeating-linear-gradient(0deg, transparent 0 4px, rgba(126,95,255,.07) 4px 5px);
      contain: strict;
    }
    .hud { position: fixed; inset: 0; z-index: 3; pointer-events: none; padding: clamp(16px, 3vw, 38px); }
    .topbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 18px; }
    .brand { display: flex; align-items: center; gap: 12px; letter-spacing: .16em; font-weight: 700; font-size: clamp(12px, 1.3vw, 15px); }
    .brand-mark { width: 18px; height: 7px; background: var(--lime); box-shadow: 0 0 14px rgba(255,79,184,.7); }
    .stats { display: flex; gap: 4px; text-align: right; }
    .stat { min-width: 74px; padding: 7px 9px 6px; border-top: 2px solid #5b438d; background: rgba(10,9,28,.72); }
    .stat.weapon { border-color: var(--lime); }
    .stat span { display: block; color: var(--muted); font-size: 9px; letter-spacing: .18em; margin-bottom: 3px; }
    .stat strong { color: var(--ink); font-size: clamp(16px, 2vw, 24px); font-weight: 400; }
    .stat.weapon strong { color: var(--lime); font-size: clamp(12px, 1.5vw, 18px); }
    .bottom { position: absolute; left: clamp(16px, 3vw, 38px); right: clamp(16px, 3vw, 38px); bottom: clamp(16px, 3vw, 34px); display: flex; align-items: flex-end; justify-content: space-between; }
    .vitals { width: min(310px, 48vw); }
    .vitals-row { display: flex; justify-content: space-between; color: var(--muted); font-size: 10px; letter-spacing: .15em; margin-bottom: 7px; }
    .health-track { height: 8px; background: rgba(216,243,236,.12); border: 1px solid rgba(216,243,236,.18); }
    #healthBar { height: 100%; width: 100%; background: var(--lime); box-shadow: 0 0 14px rgba(255,79,184,.5); transition: width .12s, background .12s; }
    .dash-status { display: flex; justify-content: space-between; margin-top: 10px; color: var(--muted); font-size: 9px; letter-spacing: .14em; }
    .dash-track { height: 3px; margin-top: 5px; background: rgba(216,243,236,.1); }
    #dashBar { width: 100%; height: 100%; background: var(--cyan); box-shadow: 0 0 9px rgba(56,189,248,.55); }
    .hint { color: var(--muted); font-size: 10px; letter-spacing: .09em; text-align: right; line-height: 1.7; }
    kbd { border: 1px solid rgba(216,243,236,.3); border-radius: 2px; padding: 2px 5px; color: var(--ink); font: inherit; background: rgba(216,243,236,.06); }
    .overlay { position: fixed; inset: 0; z-index: 5; display: grid; place-items: center; overflow-y: auto; background: rgba(3,8,10,.55); backdrop-filter: blur(8px); padding: 20px; }
    .overlay[hidden] { display: none; }
    .card { width: min(560px, 100%); border: 1px solid rgba(216,243,236,.2); background: var(--panel); padding: clamp(28px, 6vw, 58px); box-shadow: 0 24px 90px rgba(0,0,0,.45); position: relative; }
    .card:before, .card:after { content: ""; position: absolute; width: 30px; height: 30px; border-color: var(--lime); }
    .card:before { left: -1px; top: -1px; border-left: 2px solid; border-top: 2px solid; }
    .card:after { right: -1px; bottom: -1px; border-right: 2px solid; border-bottom: 2px solid; }
    .eyebrow { margin: 0 0 15px; color: var(--lime); font-size: 11px; letter-spacing: .25em; }
    h1 { margin: 0; font-size: clamp(42px, 10vw, 82px); line-height: .8; letter-spacing: -.08em; font-weight: 900; color: #effffb; }
    h1 em { display: block; color: transparent; font-style: normal; -webkit-text-stroke: 1px var(--cyan); text-shadow: 0 0 25px rgba(56,189,248,.25); }
    .lede { color: #9db7b1; max-width: 42ch; margin: 28px 0; line-height: 1.65; font-family: system-ui, sans-serif; font-size: 14px; }
    .controls { display: flex; flex-wrap: wrap; gap: 12px 22px; color: var(--muted); font-size: 10px; letter-spacing: .09em; margin-bottom: 32px; }
    button { pointer-events: auto; border: 0; background: var(--lime); color: #16091b; padding: 14px 22px; font: 700 12px "Courier New", monospace; letter-spacing: .16em; cursor: pointer; box-shadow: 6px 6px 0 #552b7c; transition: transform .12s, box-shadow .12s; }
    button:hover { transform: translate(2px, 2px); box-shadow: 4px 4px 0 #552b7c; }
    button:active { transform: translate(6px, 6px); box-shadow: none; }
    .final-score { font-size: 34px; margin: 8px 0 25px; color: var(--cyan); }
    .mode-card { width: min(920px, 100%); }
    .mode-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 24px 0 28px; }
    .mode-option { display: grid; gap: 8px; min-height: 138px; padding: 20px; text-align: left; border: 1px solid rgba(255,255,255,.12); box-shadow: none; background: rgba(24,24,57,.82); color: var(--ink); }
    .mode-option:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(255,79,184,.16); border-color: var(--lime); }
    .mode-option b { color: var(--lime); font-size: 17px; letter-spacing: .16em; }
    .mode-option small { color: var(--muted); font: 12px/1.5 system-ui, sans-serif; letter-spacing: 0; }
    .mode-option i { align-self: end; color: var(--cyan); font-size: 9px; font-style: normal; letter-spacing: .18em; }
    .mode-option:disabled { cursor: not-allowed; opacity: .42; filter: saturate(.45); }
    .mode-option:disabled:hover { transform: none; box-shadow: none; border-color: rgba(255,255,255,.12); }
    .briefing-actions { display: flex; flex-wrap: wrap; gap: 12px; }
    .sandbox-bar { position: fixed; z-index: 6; left: 14px; right: 14px; top: 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 9px; padding: 11px; background: rgba(9,9,26,.95); border: 1px solid rgba(56,189,248,.38); box-shadow: 0 12px 36px rgba(0,0,0,.35); }
    .sandbox-bar[hidden] { display: none; }
    .sandbox-bar label { color: var(--cyan); font-size: 10px; letter-spacing: .14em; }
    .sandbox-bar select { min-width: 190px; padding: 10px; border: 1px solid #574b87; background: #17172e; color: var(--ink); font: 700 11px "Courier New", monospace; }
    .sandbox-bar button { padding: 10px 14px; box-shadow: 3px 3px 0 #552b7c; }
    .sandbox-bar .sandbox-help { margin-left: auto; color: var(--muted); font-size: 9px; letter-spacing: .08em; }
    .sandbox-bar .play-button { background: var(--cyan); }
    .duel-score { position: fixed; z-index: 4; top: 14px; left: 50%; transform: translateX(-50%); display: grid; grid-template-columns: minmax(90px, 1fr) auto minmax(90px, 1fr) auto; align-items: center; gap: 12px; min-width: min(500px, calc(100vw - 24px)); padding: 9px 14px; border: 1px solid rgba(56,189,248,.45); background: rgba(9,9,26,.92); text-align: center; pointer-events: none; }
    .duel-score[hidden] { display: none; }
    .duel-score span { overflow: hidden; color: var(--muted); font-size: 9px; letter-spacing: .1em; text-overflow: ellipsis; white-space: nowrap; }
    .duel-score b { display: block; color: var(--ink); font-size: 22px; }
    .duel-score i { color: var(--cyan); font-size: 10px; font-style: normal; letter-spacing: .16em; }
    .duel-score button { padding: 7px 9px; background: #282744; color: var(--ink); box-shadow: none; font-size: 8px; pointer-events: auto; }
    .lobby-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 22px 0; }
    .lobby-fields label { display: grid; gap: 7px; color: var(--muted); font-size: 9px; letter-spacing: .12em; }
    .lobby-fields input, .lobby-fields select { width: 100%; padding: 12px; border: 1px solid #574b87; background: #111126; color: var(--ink); font: 700 13px "Courier New", monospace; text-transform: uppercase; }
    .practice-box { margin: 18px 0 22px; padding: 15px; border: 1px solid rgba(99,255,114,.28); background: rgba(99,255,114,.035); }
    .practice-box p { margin: 0 0 12px; color: #8fb99a; font: 11px/1.5 system-ui, sans-serif; }
    .lobby-status { min-height: 20px; color: var(--cyan); font-size: 10px; letter-spacing: .1em; }
    .bomb-hud { position: fixed; z-index: 4; top: 14px; left: 50%; transform: translateX(-50%); min-width: min(560px, calc(100vw - 24px)); padding: 10px 14px; border: 1px solid rgba(255,64,87,.55); background: rgba(16,7,20,.94); text-align: center; pointer-events: none; }
    .bomb-hud[hidden] { display: none; }
    .bomb-hud strong { color: #ff4057; font-size: 25px; letter-spacing: .08em; }
    .bomb-hud span { display: block; margin-top: 4px; color: var(--muted); font-size: 9px; letter-spacing: .12em; }
    .bomb-hud button { position: absolute; right: 8px; top: 9px; padding: 7px 9px; background: #282744; color: var(--ink); box-shadow: none; font-size: 8px; pointer-events: auto; }
    .bomb-abilities { position: fixed; z-index: 4; left: clamp(14px, 3vw, 38px); bottom: clamp(18px, 3vw, 34px); width: min(270px, calc(100vw - 28px)); display: grid; gap: 8px; pointer-events: none; }
    .bomb-abilities[hidden] { display: none; }
    .bomb-ability { display: grid; grid-template-columns: 34px 1fr; gap: 10px; align-items: center; padding: 10px 12px; border-left: 3px solid var(--cyan); background: rgba(9,9,26,.92); box-shadow: 0 8px 22px rgba(0,0,0,.3); color: #b8b1cd; font-size: 8px; letter-spacing: .1em; }
    .bomb-ability.snowball { border-color: #dff8ff; }
    .ability-icon { display: grid; place-items: center; width: 32px; height: 32px; border: 1px solid rgba(56,189,248,.45); color: var(--cyan); font-size: 18px; }
    .snowball .ability-icon { border-color: rgba(223,248,255,.6); color: #dff8ff; }
    .ability-label { display: flex; justify-content: space-between; gap: 8px; }
    .bomb-ability em { color: var(--ink); font-style: normal; }
    .bomb-ability-track { height: 4px; margin-top: 7px; background: rgba(255,255,255,.1); }
    .bomb-ability-track i { display: block; width: 100%; height: 100%; background: var(--cyan); }
    #bombSnowballBar { background: #dff8ff; }
    .nightvision-hud { position: fixed; z-index: 4; left: 50%; bottom: 24px; transform: translateX(-50%); width: min(280px, calc(100vw - 32px)); padding: 10px 13px; border: 1px solid rgba(99,255,114,.55); background: rgba(5,18,11,.92); color: #63ff72; font-size: 9px; letter-spacing: .13em; pointer-events: none; }
    .nightvision-hud[hidden] { display: none; }
    .nightvision-hud b { float: right; color: #eaffed; }
    .nightvision-track { clear: both; height: 4px; margin-top: 8px; background: rgba(255,255,255,.1); }
    #nightvisionBar { display: block; height: 100%; width: 100%; background: #63ff72; box-shadow: 0 0 10px rgba(99,255,114,.65); }
    .multiplayer-chat { position: fixed; z-index: 7; right: 16px; bottom: 18px; width: min(330px, calc(100vw - 32px)); border: 1px solid rgba(56,189,248,.5); background: rgba(9,9,26,.95); box-shadow: 0 14px 38px rgba(0,0,0,.48); pointer-events: auto; }
    .multiplayer-chat[hidden] { display: none; }
    .chat-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 10px; border-bottom: 1px solid rgba(56,189,248,.25); color: var(--cyan); font-size: 9px; letter-spacing: .16em; }
    .chat-head button { padding: 4px 7px; background: #282744; color: var(--ink); box-shadow: none; font-size: 9px; }
    .chat-log { height: 138px; overflow-y: auto; overscroll-behavior: contain; padding: 9px 10px; font: 11px/1.45 system-ui, sans-serif; }
    .chat-message { margin: 0 0 5px; overflow-wrap: anywhere; color: #d9dcf5; }
    .chat-message b { color: var(--cyan); font: 700 10px "Courier New", monospace; letter-spacing: .07em; }
    .chat-form { display: grid; grid-template-columns: 1fr auto; gap: 7px; padding: 8px; border-top: 1px solid rgba(255,255,255,.08); }
    .chat-form input { min-width: 0; width: 100%; padding: 9px; border: 1px solid #454064; background: #111126; color: var(--ink); font: 11px "Courier New", monospace; }
    .chat-form button { padding: 9px 11px; box-shadow: none; font-size: 9px; }
    .multiplayer-chat.collapsed .chat-log, .multiplayer-chat.collapsed .chat-form { display: none; }
    .bomb-roster { margin: 14px 0; color: #b8b1cd; font-size: 10px; letter-spacing: .09em; line-height: 1.8; }
    .sandbox-settings { position: relative; }
    .sandbox-settings[hidden] { display: none; }
    .sandbox-settings summary { cursor: pointer; list-style: none; padding: 10px 13px; border: 1px solid #574b87; color: var(--ink); background: #17172e; font-size: 10px; font-weight: 700; letter-spacing: .12em; }
    .sandbox-settings summary::-webkit-details-marker { display: none; }
    .sandbox-settings summary:after { content: ' ▾'; color: var(--cyan); }
    .sandbox-settings[open] summary:after { content: ' ▴'; }
    .settings-panel { position: fixed; z-index: 8; top: clamp(72px, 12vh, 108px); right: max(12px, env(safe-area-inset-right)); bottom: max(12px, env(safe-area-inset-bottom)); left: max(12px, env(safe-area-inset-left)); width: auto; max-width: 680px; max-height: none; margin-inline: auto; overflow: auto; overscroll-behavior: contain; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 13px; padding: 18px; border: 1px solid rgba(56,189,248,.45); background: rgba(9,9,26,.98); box-shadow: 0 20px 55px rgba(0,0,0,.55); }
    .settings-panel h3 { grid-column: 1 / -1; margin: 3px 0 -3px; color: var(--cyan); font-size: 10px; letter-spacing: .2em; }
    .setting { display: grid; gap: 6px; color: var(--muted); font-size: 9px; letter-spacing: .09em; }
    .setting input, .setting select { min-width: 0; width: 100%; padding: 9px; border: 1px solid #454064; background: #111126; color: var(--ink); font: 11px "Courier New", monospace; }
    .setting.check { display: flex; align-items: center; gap: 8px; min-height: 37px; padding: 7px 9px; border: 1px solid rgba(255,255,255,.08); }
    .setting.check input { width: auto; accent-color: var(--cyan); }
    .cheat-terminal { position: fixed; z-index: 9; inset: max(58px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)); width: min(680px, calc(100vw - 24px)); height: max-content; max-height: calc(100dvh - 72px); margin: auto; overflow: auto; padding: 18px; border: 1px solid #63ff72; background: rgba(4,13,12,.98); box-shadow: 0 0 40px rgba(99,255,114,.14), 0 24px 70px rgba(0,0,0,.65); }
    .cheat-terminal[hidden] { display: none; }
    .cheat-head { display: flex; align-items: start; justify-content: space-between; gap: 15px; margin-bottom: 16px; }
    .cheat-head h2 { margin: 3px 0 5px; color: #63ff72; font-size: 18px; letter-spacing: .16em; }
    .cheat-head p { margin: 0; color: #7cae87; font-size: 9px; letter-spacing: .12em; }
    .cheat-head button { padding: 8px 11px; background: #26382d; color: var(--ink); box-shadow: none; }
    .cheat-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .cheat-grid .setting input, .cheat-grid .setting select { border-color: #315d3a; background: #07120c; }
    .cheat-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
    .cheat-actions button { background: #63ff72; box-shadow: 4px 4px 0 #214a2b; }
    .secondary-button { background: #282744; color: var(--ink); box-shadow: 6px 6px 0 #111126; }
    .briefing-card { width: min(860px, 100%); margin: auto; padding: clamp(24px, 4vw, 46px); }
    .briefing-card h1 { font-size: clamp(34px, 6vw, 60px); }
    .briefing-card .lede { margin: 18px 0 22px; }
    .enemy-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 26px; }
    .enemy-card { display: grid; grid-template-columns: 38px 1fr; gap: 12px; min-height: 104px; padding: 16px; border: 1px solid rgba(216,243,236,.14); background: rgba(216,243,236,.035); }
    .enemy-icon { width: 26px; height: 26px; margin-top: 3px; transform: rotate(45deg); border: 2px solid var(--enemy-color); background: color-mix(in srgb, var(--enemy-color) 18%, transparent); box-shadow: 0 0 14px color-mix(in srgb, var(--enemy-color) 55%, transparent); }
    .enemy-card h2 { margin: 0 0 6px; color: var(--enemy-color); font-size: 12px; letter-spacing: .13em; }
    .enemy-card p { margin: 0; color: #aaa9a2; font: 12px/1.5 system-ui, sans-serif; }
    .enemy-card small { display: block; margin-top: 7px; color: var(--muted); font-size: 9px; letter-spacing: .11em; }
    .mobile-controls { display: none; position: fixed; z-index: 4; inset: auto 18px 24px; pointer-events: none; justify-content: space-between; align-items: end; }
    .stick { width: 104px; height: 104px; border-radius: 50%; border: 1px solid rgba(216,243,236,.22); background: rgba(7,16,20,.25); position: relative; pointer-events: auto; touch-action: none; }
    .nub { position: absolute; left: 33px; top: 33px; width: 38px; height: 38px; border-radius: 50%; background: rgba(255,79,184,.32); border: 1px solid var(--lime); }
    .fire { width: 78px; height: 78px; border-radius: 50%; padding: 0; box-shadow: 0 0 28px rgba(255,79,109,.2); background: rgba(255,79,109,.25); color: #fff; border: 1px solid var(--red); }
    .fire:hover, .fire:active { transform: none; box-shadow: 0 0 28px rgba(255,79,109,.2); }
    @media (hover: none), (pointer: coarse) {
      .mobile-controls { display: flex; }
      .hint { display: none; }
      .bottom { bottom: 145px; }
      canvas { cursor: default; }
      .multiplayer-chat { bottom: 138px; }
    }
    @media (max-width: 620px) {
      .hud { padding: 14px; }
      .brand { font-size: 0; gap: 0; }
      .stats { gap: 2px; }
      .stat { min-width: 52px; padding: 5px; }
      .stat span { font-size: 7px; }
      .stat strong, .stat.weapon strong { font-size: 12px; }
      .enemy-grid { grid-template-columns: 1fr; }
      .enemy-card { min-height: 0; }
      .mode-grid { grid-template-columns: 1fr; }
      .mode-option { min-height: 112px; }
      .lobby-fields { grid-template-columns: 1fr; }
      .duel-score { grid-template-columns: minmax(58px, 1fr) auto minmax(58px, 1fr) auto; gap: 5px; padding: 6px; }
      .duel-score i { font-size: 7px; }
      .bomb-abilities { bottom: 140px; width: 190px; }
      .bomb-ability { grid-template-columns: 27px 1fr; padding: 7px 9px; }
      .ability-icon { width: 26px; height: 26px; font-size: 14px; }
      .settings-panel { top: clamp(96px, 18vh, 138px); grid-template-columns: 1fr; padding: 14px; }
      .cheat-grid { grid-template-columns: 1fr; }
      .multiplayer-chat { right: 10px; width: min(290px, calc(100vw - 20px)); }
      .chat-log { height: 110px; }
    }
  </style>
</head>
<body>
  <canvas id="game" aria-label="Neon Siege game arena"></canvas>
  <div class="grain"></div>
  <div class="duel-score" id="duelScore" hidden><span id="duelP1">PLAYER 1<b>0</b></span><i>FIRST TO 5</i><span id="duelP2">PLAYER 2<b>0</b></span><button id="duelQuit" type="button">LEAVE</button></div>
  <div class="bomb-hud" id="bombHud" hidden><strong id="bombTimer">BOMB // 30.0</strong><span id="bombStatus">WAITING FOR BOMB…</span><button id="bombQuit" type="button">LEAVE</button></div>
  <div class="bomb-abilities" id="bombAbilities" hidden><div class="bomb-ability dash"><b class="ability-icon">↯</b><div><div class="ability-label"><span>DASH [E]</span><em id="bombDashText">READY</em></div><div class="bomb-ability-track"><i id="bombDashBar"></i></div></div></div><div class="bomb-ability snowball"><b class="ability-icon">●</b><div><div class="ability-label"><span>SNOWBALL [CLICK]</span><em id="bombSnowballText">READY</em></div><div class="bomb-ability-track"><i id="bombSnowballBar"></i></div></div></div></div>
  <div class="hud" id="hud" aria-live="polite">
    <div class="topbar">
      <div class="brand"><i class="brand-mark"></i> <span id="sector">NEON SIEGE / 01</span></div>
      <div class="stats">
        <div class="stat weapon"><span>WEAPON</span><strong id="weapon">PULSE</strong></div>
        <div class="stat"><span>AMMO</span><strong id="ammo">∞</strong></div>
        <div class="stat"><span>SCORE</span><strong id="score">000000</strong></div>
        <div class="stat"><span>WAVE</span><strong id="wave">01</strong></div>
      </div>
    </div>
    <div class="bottom">
      <div class="vitals">
        <div class="vitals-row"><span>HULL INTEGRITY</span><span id="healthText">100%</span></div>
        <div class="health-track"><div id="healthBar"></div></div>
        <div class="dash-status"><span>DASH [E]</span><span id="dashText">READY</span></div>
        <div class="dash-track"><div id="dashBar"></div></div>
      </div>
      <div class="hint"><kbd>WASD</kbd> MOVE &nbsp; <kbd>MOUSE</kbd> AIM + FIRE<br><kbd>E</kbd> DASH &nbsp; <kbd>P</kbd> PAUSE</div>
    </div>
  </div>

  <div class="mobile-controls" id="mobileControls">
    <div class="stick" id="stick"><div class="nub" id="nub"></div></div>
    <button class="fire" id="fire" type="button" aria-label="Fire weapon">FIRE</button>
  </div>

  <section class="overlay" id="startScreen">
    <div class="card mode-card">
      <p class="eyebrow">// SELECT PROTOCOL</p>
      <h1>NEON <em>SIEGE</em></h1>
      <p class="lede">Choose how you want to enter the facility.</p>
      <div class="mode-grid">
        <button class="mode-option" id="startBtn" type="button"><b>SURVIVOR</b><small>The current wave-survival run. Collect weapons, clear sectors, and outlast escalating machine forces.</small><i>AVAILABLE // SELECT →</i></button>
        <button class="mode-option" id="sandboxBtn" type="button"><b>SANDBOX</b><small>Build a custom arena with walls, glass, crates, supplies, weapons, enemies, and an exit.</small><i>AVAILABLE // BUILD →</i></button>
        <button class="mode-option" id="multiplayerBtn" type="button"><b>MULTIPLAYER</b><small>Enter online rooms for 1v1, Pass the Bomb, or a five-player Infection outbreak.</small><i>ONLINE MODES →</i></button>
      </div>
      <div class="controls"><span>[ WASD ] MOVE</span><span>[ MOUSE ] AIM</span><span>[ CLICK ] FIRE</span><span>[ E ] DASH</span></div>
    </div>
  </section>

  <section class="overlay" id="multiplayerMenu" hidden>
    <div class="card mode-card"><p class="eyebrow">// MULTIPLAYER PROTOCOLS</p><h1>NETWORK <em>COMBAT</em></h1><p class="lede">Choose a multiplayer ruleset.</p>
      <div class="mode-grid"><button class="mode-option" id="openDuel" type="button"><b>1V1 DUEL</b><small>Two players, generated weapons and cover, first to five eliminations.</small><i>SELECT →</i></button><button class="mode-option" id="openBomb" type="button"><b>PASS THE BOMB</b><small>Two to five unarmed players. Use snowballs and tactical powerups to survive.</small><i>SELECT →</i></button><button class="mode-option" id="openInfection" type="button"><b>INFECTION</b><small>Survive five minutes in a doubled forest while the infected spread.</small><i>SELECT →</i></button></div>
      <button class="secondary-button" id="multiplayerBack" type="button">← MODES</button>
    </div>
  </section>

  <section class="overlay" id="multiplayerLobby" hidden>
    <div class="card mode-card">
      <p class="eyebrow">// PEER COMBAT LINK</p><h1>1V1 <em>DUEL</em></h1>
      <p class="lede">Both players open this game, enter the same room code, and join. Share the code only with your opponent.</p>
      <div class="lobby-fields"><label>CALLSIGN<input id="duelName" maxlength="16" value="PLAYER"></label><label>ROOM CODE<input id="duelRoom" maxlength="8" placeholder="NEON5"></label></div>
      <div class="practice-box"><p>Train offline against a combat bot. Difficulty improves movement, reactions, aim, resource use, and tactics—never health.</p><div class="lobby-fields"><label>BOT DIFFICULTY<select id="practiceDifficulty"><option value="casual">CASUAL</option><option value="skilled" selected>SKILLED</option><option value="veteran">VETERAN</option><option value="nightmare">NIGHTMARE</option></select></label><button id="practiceStart" type="button">START OFFLINE PRACTICE →</button></div></div>
      <p class="lobby-status" id="duelStatus">CREATE A ROOM OR ENTER A SHARED CODE.</p>
      <div class="briefing-actions"><button id="duelCreate" type="button">CREATE ROOM →</button><button id="duelJoin" type="button">JOIN ROOM →</button><button class="secondary-button" id="duelBack" type="button">← MODES</button></div>
    </div>
  </section>

  <section class="overlay" id="bombLobby" hidden>
    <div class="card mode-card"><p class="eyebrow">// FIVE-PLAYER ELIMINATION</p><h1>PASS THE <em>BOMB</em></h1><p class="lede">Create or join a room. The host can start with 2–5 players; no new players can join after the match begins.</p>
      <div class="lobby-fields"><label>CALLSIGN<input id="bombName" maxlength="16" value="PLAYER"></label><label>ROOM CODE<input id="bombRoom" maxlength="8" placeholder="BOOM5"></label></div>
      <div class="bomb-roster" id="bombRoster">NO PLAYERS CONNECTED.</div><p class="lobby-status" id="bombLobbyStatus">CREATE A ROOM OR JOIN A SHARED CODE.</p>
      <div class="briefing-actions"><button id="bombCreate" type="button">CREATE ROOM →</button><button id="bombJoin" type="button">JOIN ROOM →</button><button id="bombStart" type="button" hidden>START MATCH →</button><button class="secondary-button" id="bombBack" type="button">← MULTIPLAYER</button></div>
    </div>
  </section>

  <section class="overlay" id="infectionLobby" hidden>
    <div class="card mode-card"><p class="eyebrow">// FOREST OUTBREAK</p><h1>INFECTION <em>PROTOCOL</em></h1><p class="lede">Create or join a 2–5 player room. One random player begins infected; survivors must last five minutes.</p>
      <div class="lobby-fields"><label>CALLSIGN<input id="infectionName" maxlength="16" value="PLAYER"></label><label>ROOM CODE<input id="infectionRoom" maxlength="8" placeholder="WOOD5"></label></div>
      <div class="bomb-roster" id="infectionRoster">NO PLAYERS CONNECTED.</div><p class="lobby-status" id="infectionLobbyStatus">CREATE A ROOM OR JOIN A SHARED CODE.</p>
      <div class="briefing-actions"><button id="infectionCreate" type="button">CREATE ROOM →</button><button id="infectionJoin" type="button">JOIN ROOM →</button><button id="infectionStart" type="button" hidden>START MATCH →</button><button class="secondary-button" id="infectionBack" type="button">← MULTIPLAYER</button></div>
    </div>
  </section>

  <div class="bomb-hud" id="infectionHud" hidden><strong id="infectionTimer">05:00</strong><span id="infectionStatus">SURVIVORS HOLD THE FOREST</span><button id="infectionQuit" type="button">QUIT</button></div>
  <div class="nightvision-hud" id="nightvisionHud" hidden>NIGHT VISION <b id="nightvisionText">30.0s</b><div class="nightvision-track"><i id="nightvisionBar"></i></div></div>
  <aside class="multiplayer-chat" id="multiplayerChat" aria-label="Room chat" hidden><div class="chat-head"><span>ROOM CHAT [T]</span><button id="chatToggle" type="button" aria-label="Minimize room chat">−</button></div><div class="chat-log" id="chatLog" role="log" aria-live="polite"></div><form class="chat-form" id="chatForm"><input id="chatInput" maxlength="160" autocomplete="off" placeholder="MESSAGE YOUR ROOM…" aria-label="Chat message"><button type="submit">SEND</button></form></aside>

  <section class="overlay" id="duelResult" hidden>
    <div class="card"><p class="eyebrow">// MATCH COMPLETE</p><h1 id="duelResultTitle">VICTORY</h1><p class="lede" id="duelResultText">FIRST TO FIVE.</p><button id="duelResultBack" type="button">RETURN TO MODES →</button></div>
  </section>

  <aside class="sandbox-bar" id="sandboxBar" hidden aria-label="Sandbox map editor">
    <label for="sandboxTool">BUILD TOOL</label>
    <select id="sandboxTool">
      <option value="wall">WALL — DRAG</option><option value="window">WINDOW — DRAG</option><option value="erase">ERASER</option>
      <option value="crate">CRATE</option><option value="heal">HEAL</option><option value="player">PLAYER SPAWN</option><option value="exit">EXIT DOOR</option>
      <optgroup label="WEAPONS"><option value="weapon-smg">NEEDLER</option><option value="weapon-shotgun">SCATTER</option><option value="weapon-rail">RAIL LANCE</option><option value="weapon-burst">TRIDENT</option><option value="weapon-plasma">NOVA</option></optgroup>
      <optgroup label="ENEMIES"><option value="enemy-normal">PURSUER</option><option value="enemy-ranged">MARKSMAN</option><option value="enemy-brute">BRUTE</option><option value="enemy-bomber">VOLATILE RUNNER</option></optgroup>
    </select>
    <details class="sandbox-settings" id="sandboxSettings">
      <summary>SIMULATION SETTINGS</summary>
      <div class="settings-panel">
        <h3>PLAYER VARIABLES</h3>
        <label class="setting">STARTING WEAPON<select id="setPlayerWeapon"><option value="none">UNARMED</option><option value="pulse" selected>PULSE</option><option value="smg">NEEDLER</option><option value="shotgun">SCATTER</option><option value="rail">RAIL LANCE</option><option value="burst">TRIDENT</option><option value="plasma">NOVA</option></select></label>
        <label class="setting">STARTING / MAX HEALTH<input id="setPlayerHealth" type="number" min="1" max="1000" step="1" value="100"></label>
        <label class="setting">DAMAGE MULTIPLIER<input id="setPlayerDamage" type="number" min="0" max="20" step="0.25" value="1"></label>
        <label class="setting">FIRE-RATE MULTIPLIER<input id="setFireRate" type="number" min="0.1" max="10" step="0.25" value="1"></label>
        <label class="setting">PROJECTILE SPEED MULTIPLIER<input id="setProjectileSpeed" type="number" min="0.1" max="10" step="0.25" value="1"></label>
        <label class="setting">MOVEMENT SPEED<input id="setPlayerSpeed" type="number" min="50" max="1000" step="10" value="280"></label>
        <label class="setting">DASH COOLDOWN (SECONDS)<input id="setDashCooldown" type="number" min="0" max="60" step="0.5" value="15"></label>
        <label class="setting check"><input id="setNoClip" type="checkbox"> WALK THROUGH WALLS / OBJECTS</label>
        <label class="setting check"><input id="setInvincible" type="checkbox"> INVINCIBLE PLAYER</label>
        <label class="setting check"><input id="setInfiniteAmmo" type="checkbox"> INFINITE AMMO</label>
        <label class="setting check"><input id="setDashEnabled" type="checkbox" checked> DASH ENABLED</label>
        <h3>ENEMY VARIABLES</h3>
        <label class="setting">HEALTH MULTIPLIER<input id="setEnemyHealth" type="number" min="0.1" max="20" step="0.25" value="1"></label>
        <label class="setting">DAMAGE MULTIPLIER<input id="setEnemyDamage" type="number" min="0" max="20" step="0.25" value="1"></label>
        <label class="setting">SPEED MULTIPLIER<input id="setEnemySpeed" type="number" min="0" max="10" step="0.25" value="1"></label>
        <label class="setting">PROJECTILE SPEED MULTIPLIER<input id="setEnemyProjectileSpeed" type="number" min="0.1" max="10" step="0.25" value="1"></label>
        <label class="setting check"><input id="setEnemyProjectiles" type="checkbox" checked> MARKSMAN PROJECTILES</label>
        <label class="setting check"><input id="setAutoSpawn" type="checkbox"> AUTOMATIC ENEMY WAVES</label>
        <label class="setting check"><input id="setHealthScaling" type="checkbox"> +HEALTH EVERY 60 SECONDS</label>
        <h3>WORLD VARIABLES</h3>
        <label class="setting check"><input id="setExitEnabled" type="checkbox" checked> EXIT RETURNS TO EDITOR</label>
      </div>
    </details>
    <button class="play-button" id="sandboxPlay" type="button">TEST MAP →</button><button id="sandboxEdit" type="button" hidden>← EDIT MAP</button>
    <button class="secondary-button" id="sandboxClear" type="button">CLEAR</button><button class="secondary-button" id="sandboxBack" type="button">← MODES</button>
    <span class="sandbox-help" id="sandboxHelp">SNAPS TO GRID // CLICK OR DRAG TO BUILD</span>
  </aside>

  <aside class="cheat-terminal" id="cheatTerminal" hidden aria-label="Player variable terminal">
    <div class="cheat-head"><div><h2>PLAYER OVERRIDE TERMINAL</h2><p>LOCAL OPERATOR VARIABLES // SURVIVOR + 1V1</p></div><button id="cheatClose" type="button">✕</button></div>
    <div class="cheat-grid">
      <label class="setting">WEAPON<select id="cheatWeapon"><option value="none">UNARMED</option><option value="pulse" selected>PULSE</option><option value="smg">NEEDLER</option><option value="shotgun">SCATTER</option><option value="rail">RAIL LANCE</option><option value="burst">TRIDENT</option><option value="plasma">NOVA</option></select></label>
      <label class="setting">CURRENT HEALTH<input id="cheatHealth" type="number" min="1" max="1000" value="100"></label>
      <label class="setting">MAX HEALTH<input id="cheatMaxHealth" type="number" min="1" max="1000" value="100"></label>
      <label class="setting">MOVEMENT SPEED<input id="cheatSpeed" type="number" min="50" max="1200" step="10" value="280"></label>
      <label class="setting">DAMAGE MULTIPLIER<input id="cheatDamage" type="number" min="0.1" max="10" step="0.25" value="1"></label>
      <label class="setting">FIRE-RATE MULTIPLIER<input id="cheatFireRate" type="number" min="0.1" max="10" step="0.25" value="1"></label>
      <label class="setting">PROJECTILE SPEED<input id="cheatProjectileSpeed" type="number" min="0.1" max="10" step="0.25" value="1"></label>
      <label class="setting">DASH COOLDOWN<input id="cheatDashCooldown" type="number" min="0" max="60" step="0.5" value="15"></label>
      <label class="setting check"><input id="cheatInvincible" type="checkbox"> INVINCIBLE</label>
      <label class="setting check"><input id="cheatNoClip" type="checkbox"> WALK THROUGH WALLS / OBJECTS</label>
      <label class="setting check"><input id="cheatInfiniteAmmo" type="checkbox"> INFINITE AMMO</label>
      <label class="setting check"><input id="cheatDashEnabled" type="checkbox" checked> DASH ENABLED</label>
    </div>
    <div class="cheat-actions"><button id="cheatApply" type="button">APPLY OVERRIDES →</button></div>
  </aside>

  <section class="overlay" id="briefingScreen" hidden>
    <div class="card briefing-card">
      <p class="eyebrow">// THREAT BRIEFING</p>
      <h1>KNOW YOUR <em>ENEMY</em></h1>
      <p class="lede">Every hostile currently detected in the facility. Learn their behavior before entering the arena.</p>
      <div class="enemy-grid" id="enemyGrid"></div>
      <div class="briefing-actions"><button id="deployBtn" type="button">DEPLOY →</button><button class="secondary-button" id="backModesBtn" type="button">← MODES</button></div>
    </div>
  </section>

  <section class="overlay" id="pauseScreen" hidden>
    <div class="card">
      <p class="eyebrow">// SYSTEM HOLD</p><h1>PAUSED</h1>
      <p class="lede">The arena is frozen. Take a breath, then get back into the noise.</p>
      <button id="resumeBtn" type="button">RESUME →</button>
    </div>
  </section>

  <section class="overlay" id="gameOverScreen" hidden>
    <div class="card">
      <p class="eyebrow">// SIGNAL LOST</p><h1>GAME <em>OVER</em></h1>
      <p class="lede">FINAL SCORE</p><div class="final-score" id="finalScore">000000</div>
      <button id="restartBtn" type="button">RUN IT BACK →</button>
    </div>
  </section>

  <script>
    (() => {
      const canvas = document.querySelector('#game');
      const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
      const gridCanvas = document.createElement('canvas');
      const gridCtx = gridCanvas.getContext('2d', { alpha: false });
      const scoreEl = document.querySelector('#score');
      const waveEl = document.querySelector('#wave');
      const healthEl = document.querySelector('#healthBar');
      const healthText = document.querySelector('#healthText');
      const weaponEl = document.querySelector('#weapon');
      const ammoEl = document.querySelector('#ammo');
      const dashText = document.querySelector('#dashText');
      const dashBar = document.querySelector('#dashBar');
      const sectorEl = document.querySelector('#sector');
      const startScreen = document.querySelector('#startScreen');
      const briefingScreen = document.querySelector('#briefingScreen');
      const pauseScreen = document.querySelector('#pauseScreen');
      const overScreen = document.querySelector('#gameOverScreen');
      const hud = document.querySelector('#hud'), mobileControls = document.querySelector('#mobileControls');
      const sandboxBar = document.querySelector('#sandboxBar'), sandboxToolEl = document.querySelector('#sandboxTool');
      const sandboxSettingsEl = document.querySelector('#sandboxSettings');
      const multiplayerLobby = document.querySelector('#multiplayerLobby'), duelResult = document.querySelector('#duelResult'), duelScore = document.querySelector('#duelScore');
      const multiplayerMenu = document.querySelector('#multiplayerMenu'), bombLobby = document.querySelector('#bombLobby'), bombHud = document.querySelector('#bombHud'), bombAbilities = document.querySelector('#bombAbilities');
      const infectionLobby = document.querySelector('#infectionLobby'), infectionHud = document.querySelector('#infectionHud');
      const nightvisionHud = document.querySelector('#nightvisionHud');
      const cheatTerminal = document.querySelector('#cheatTerminal');
      const multiplayerChat = document.querySelector('#multiplayerChat'), chatLog = document.querySelector('#chatLog'), chatInput = document.querySelector('#chatInput');
      let activeChatSocket = null;
      const ENEMY_GUIDE = [
        { name: 'PURSUER DRONE', color: '#54e6ff', detail: 'Tracks your position and rushes through rooms in a straight assault.', stats: 'STANDARD SPEED // CONTACT DAMAGE' },
        { name: 'MARKSMAN', color: '#ff4f9a', detail: 'Keeps its distance, retreats when pressured, and fires only with clear line of sight.', stats: 'RANGED // 11 PROJECTILE DAMAGE' },
        { name: 'BRUTE', color: '#ff4f6d', detail: 'A slower armored unit with extra health and punishing contact damage.', stats: 'ARMORED // 22 CONTACT DAMAGE' },
        { name: 'VOLATILE RUNNER', color: '#63ff72', detail: 'One shot to kill and 25% faster than you. Explodes on contact, damaging everything nearby.', stats: '1 HP // 34 BLAST DAMAGE' }
      ];
      document.querySelector('#enemyGrid').innerHTML = ENEMY_GUIDE.map(enemy =>
        '<article class="enemy-card" style="--enemy-color:' + enemy.color + '"><i class="enemy-icon"></i><div><h2>' + enemy.name + '</h2><p>' + enemy.detail + '</p><small>' + enemy.stats + '</small></div></article>'
      ).join('');
      const keys = Object.create(null);
      const mouse = { x: 0, y: 0, down: false };
      let W = innerWidth, H = innerHeight, dpr = 1, running = false, paused = false;
      let last = 0, rafId = 0, spawnTimer = 0, pickupTimer = 0, elapsed = 0, shake = 0, score = 0, wave = 1;
      let aiTimer = 0, frameSampleTime = 0, frameSampleCount = 0, measuredFps = 60, resizeRaf = 0;
      let bullets = [], enemyBullets = [], enemies = [], particles = [], rings = [], pickups = [], heals = [], crates = [], windows = [];
      let pendingNovaBlasts = [], novaBlastsThisFrame = 0;
      let walls = [], doors = [], spawnCells = [], navCols = 0, navRows = 0, flowTarget = -1, navTimer = 0, healthTier = 0;
      let gameMode = 'survivor', sandboxSnapshot = null, sandboxDrag = null;
      let multiplayer = { socket: null, id: -1, room: '', names: ['PLAYER 1', 'PLAYER 2'], scores: [0, 0], remote: null, syncTimer: 0, seed: 0, round: 0, connected: false };
      let bomb = { socket: null, id: -1, host: false, players: [], holder: -1, endAt: 0, cooldownEnd: 0, alive: true, seed: 0, syncTimer: 0, snowballReadyAt: 0, snowballs: [], powerups: [] };
      let infection = { socket: null, id: -1, host: false, players: [], seed: 0, endAt: 0, releaseAt: 0, syncTimer: 0, worldW: W * 2, worldH: H * 2, cameraX: 0, cameraY: 0, powerups: [] };
      let practice = { difficulty: 'skilled', decisionTimer: 0, decisionCount: 0, coverTimer: 0, glassRetry: 0, peeking: false, target: null, goal: null, goalKind: '', canSee: false, windowTarget: null, pendingKill: -1 };
      let cheatBuffer = '', cheats = { active: false, weapon: 'pulse', health: 100, maxHealth: 100, speed: 280, damage: 1, fireRate: 1, projectileSpeed: 1, dashCooldown: 15, invincible: false, noClip: false, infiniteAmmo: false, dashEnabled: true };
      let sandboxSettings = { playerWeapon: 'pulse', playerHealth: 100, playerDamage: 1, fireRate: 1, projectileSpeed: 1, playerSpeed: 280, noClip: false, invincible: false, infiniteAmmo: false, dashEnabled: true, dashCooldown: 15, enemyHealth: 1, enemyDamage: 1, enemySpeed: 1, enemyProjectileSpeed: 1, enemyProjectiles: true, autoSpawn: false, healthScaling: false, exitEnabled: true };
      let mapNumber = 1, mapSeed = Math.floor(Math.random() * 2147483646) + 1;
      let exitDoor = { x: 0, y: 0, w: 0, h: 0 }, transitionPhase = 0, transitionAlpha = 0;
      let walkable = new Uint8Array(0), flow = new Int32Array(0), navQueue = new Int32Array(0);
      let bucketHeads = new Int32Array(0), enemyNext = new Int32Array(0);
      let lastHudScore = -1, lastHudWave = -1, lastHudHealth = -1, lastHudWeapon = '', lastHudAmmo = -1, lastHudDash = -1;
      const player = { x: W / 2, y: H / 2, r: 15, speed: 280, health: 100, maxHealth: 100, armed: true, angle: 0, visualAngle: 0, fireTimer: 0, invuln: 0, weapon: 'pulse', ammo: Infinity, burstShots: 0, burstTimer: 0, burstWeapon: '', dashCooldown: 0, dashTime: 0, walkPhase: 0, moveBlend: 0, recoil: 0 };
      const touchMove = { x: 0, y: 0 };
      const coarsePointer = matchMedia('(hover: none), (pointer: coarse)').matches;
      const lowPower = coarsePointer || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
      const MAX_PARTICLES = lowPower ? 60 : 140;
      const MAX_ENEMIES = lowPower ? 48 : 80;
      const MAX_BULLETS = lowPower ? 56 : 76;
      const MAX_ENEMY_BULLETS = lowPower ? 36 : 56;
      const NAV = 32;
      const TARGET_FRAME_MS = 1000 / 60;
      const AI_INTERVAL = lowPower ? 1 / 20 : 1 / 30;
      const DASH_COOLDOWN = 15;
      const DASH_SPEED = 920;
      const WEAPONS = {
        pulse: { name: 'PULSE', ammo: Infinity, cooldown: .115, pellets: 1, spread: 0, speed: 650, damage: 1, color: '#c8ff45', radius: 3, life: .9 },
        smg: { name: 'NEEDLER', ammo: 120, cooldown: .062, pellets: 1, spread: .055, speed: 740, damage: 1, color: '#54e6ff', radius: 2.5, life: .78 },
        shotgun: { name: 'SCATTER', ammo: 30, cooldown: .48, pellets: 7, spread: .48, speed: 530, damage: 1, color: '#ffb84f', radius: 3, life: .52 },
        rail: { name: 'RAIL LANCE', ammo: 16, cooldown: .66, pellets: 1, spread: 0, speed: 980, damage: 4, color: '#ff4f9a', radius: 4, life: 1.05 },
        burst: { name: 'TRIDENT', ammo: 90, cooldown: .34, burst: 3, burstGap: .065, pellets: 1, spread: .025, speed: 820, damage: 1, color: '#8dffb3', radius: 3, life: .9 },
        plasma: { name: 'NOVA', ammo: 28, cooldown: .56, pellets: 1, spread: .015, speed: 410, damage: 1, splash: 66, color: '#b56cff', radius: 7, life: 1.45 }
      };
      const DUEL_MAX_HEALTH = 50, DUEL_HEAL_AMOUNT = 20;
      const DUEL_DAMAGE = { pulse: 4, smg: 2, shotgun: 4, rail: 20, burst: 4, plasma: 12 };
      const BOT_DIFFICULTY = {
        casual: { speed: 150, aimError: .28, reaction: .58, fireRate: .72, healAt: .22, pickupSense: 180, breakGlass: .08, cover: false },
        skilled: { speed: 200, aimError: .15, reaction: .34, fireRate: .88, healAt: .38, pickupSense: 300, breakGlass: .25, cover: false },
        veteran: { speed: 245, aimError: .07, reaction: .19, fireRate: 1, healAt: .55, pickupSense: 520, breakGlass: .55, cover: false },
        nightmare: { speed: 280, aimError: .025, reaction: .1, fireRate: 1.12, healAt: .68, pickupSense: 900, breakGlass: .9, cover: true }
      };
      const FLOOR_WEAPONS = ['smg', 'shotgun', 'rail', 'burst', 'plasma'];
      const dronePath = new Path2D('M 13 0 L 0 13 L -13 0 L 0 -13 Z');
      const brutePath = new Path2D('M 23 0 L 12 20 L -12 20 L -23 0 L -12 -20 L 12 -20 Z');
      const rangedPath = new Path2D('M 16 0 L 7 13 L -11 11 L -16 0 L -11 -11 L 7 -13 Z');
      const bomberPath = new Path2D('M 16 0 L 7 7 L 0 16 L -7 7 L -16 0 L -7 -7 L 0 -16 L 7 -7 Z');

      function isDuelMode() { return gameMode === 'multiplayer' || gameMode === 'practice'; }

      function addWall(x, y, w, h, border) {
        if (w > 1 && h > 1) walls.push({ x, y, w, h, border: !!border });
      }

      function addVerticalPartition(x, start, end, doorwayCenters, width, doorwaySize) {
        let cursor = start;
        for (const center of doorwayCenters) {
          const gapStart = Math.max(cursor, center - doorwaySize / 2);
          const gapEnd = Math.min(end, center + doorwaySize / 2);
          addWall(x, cursor, width, gapStart - cursor, false);
          doors.push({ x: x - 4, y: gapStart, w: width + 8, h: gapEnd - gapStart, vertical: true });
          cursor = gapEnd;
        }
        addWall(x, cursor, width, end - cursor, false);
      }

      function addHorizontalPartition(y, start, end, doorwayCenters, width, doorwaySize) {
        let cursor = start;
        for (const center of doorwayCenters) {
          const gapStart = Math.max(cursor, center - doorwaySize / 2);
          const gapEnd = Math.min(end, center + doorwaySize / 2);
          addWall(cursor, y, gapStart - cursor, width, false);
          doors.push({ x: gapStart, y: y - 4, w: gapEnd - gapStart, h: width + 8, vertical: false });
          cursor = gapEnd;
        }
        addWall(cursor, y, end - cursor, width, false);
      }

      function buildMap() {
        let seed = mapSeed >>> 0;
        const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        const t = 22, wallWidth = W < 620 || H < 440 ? 14 : 18;
        const doorwaySize = Math.max(96, Math.min(120, Math.min(W, H) * .15));
        const x1 = W * (.29 + (random() - .5) * .025), x2 = W * (.71 + (random() - .5) * .025);
        const y1 = H * (.32 + (random() - .5) * .025), y2 = H * (.68 + (random() - .5) * .025);
        const exitDoorSize = Math.max(88, Math.min(126, H * .18));
        const exitY = Math.max(t + exitDoorSize / 2, Math.min(H - t - exitDoorSize / 2, (y1 + y2) / 2));
        const rowDoors = [(t + y1) / 2, (y1 + y2) / 2, (y2 + H - t) / 2];
        const columnDoors = [(t + x1) / 2, (x1 + x2) / 2, (x2 + W - t) / 2];
        const layoutVariant = (mapNumber - 1) % 3;
        walls = []; doors = [];
        addWall(0, 0, W, t, true); addWall(0, H - t, W, t, true);
        addWall(0, t, t, H - t * 2, true);
        addWall(W - t, t, t, Math.max(0, exitY - exitDoorSize / 2 - t), true);
        addWall(W - t, exitY + exitDoorSize / 2, t, Math.max(0, H - t - exitY - exitDoorSize / 2), true);
        exitDoor = { x: W - t - 8, y: exitY - exitDoorSize / 2, w: t + 16, h: exitDoorSize };
        doors.push({ x: exitDoor.x - 4, y: exitDoor.y, w: exitDoor.w + 4, h: exitDoor.h, vertical: true, exit: true });

        if (W > 680 && H > 480) {
          if (layoutVariant === 0) {
            addVerticalPartition(x1, t, H - t, rowDoors, wallWidth, doorwaySize);
            addVerticalPartition(x2, t, H - t, rowDoors, wallWidth, doorwaySize);
            addHorizontalPartition(y1, t, W - t, columnDoors, wallWidth, doorwaySize);
            addHorizontalPartition(y2, t, W - t, columnDoors, wallWidth, doorwaySize);
          } else if (layoutVariant === 1) {
            const hubLeft = W * (.32 + (random() - .5) * .025), hubRight = W * (.68 + (random() - .5) * .025);
            const hubTop = H * (.28 + (random() - .5) * .025), hubBottom = H * (.72 + (random() - .5) * .025);
            addHorizontalPartition(hubTop, hubLeft, hubRight, [W / 2], wallWidth, doorwaySize);
            addHorizontalPartition(hubBottom, hubLeft, hubRight, [W / 2], wallWidth, doorwaySize);
            addVerticalPartition(hubLeft, hubTop, hubBottom, [H / 2], wallWidth, doorwaySize);
            addVerticalPartition(hubRight, hubTop, hubBottom, [H / 2], wallWidth, doorwaySize);
          } else {
            const splitY = H * (.5 + (random() - .5) * .04);
            addHorizontalPartition(splitY, t, W - t, columnDoors, wallWidth, doorwaySize);
            addVerticalPartition(x1, t, splitY, [(t + splitY) / 2], wallWidth, doorwaySize);
            addVerticalPartition(x2, splitY + wallWidth, H - t, [(splitY + wallWidth + H - t) / 2], wallWidth, doorwaySize);
          }

          if (layoutVariant === 0 && W > 900 && H > 620) {
            const coverWidth = Math.max(58, Math.min(118, (x2 - x1) * .28));
            addWall(W / 2 - coverWidth / 2, H * .43, coverWidth, 14, false);
            addWall(W / 2 - coverWidth / 2, H * .57, coverWidth, 14, false);
            addWall((t + x1) / 2 - 8, (y1 + y2) / 2 - 42, 16, 84, false);
            addWall((x2 + W - t) / 2 - 8, (t + y1) / 2 - 34, 16, 68, false);
          }
        } else if (layoutVariant % 2 === 0) {
          addVerticalPartition(W * .48, t, H - t, [H * .34, H * .72], wallWidth, doorwaySize);
          addHorizontalPartition(H * .5, t, W - t, [W * .24, W * .74], wallWidth, doorwaySize);
        } else {
          addHorizontalPartition(H * .42, t, W - t, [W * .25, W * .72], wallWidth, doorwaySize);
          addVerticalPartition(W * .62, t, H - t, [H * .25, H * .7], wallWidth, doorwaySize);
        }
        buildNavigation();
      }

      function circleHitsWall(x, y, r, wall) {
        const nx = Math.max(wall.x, Math.min(x, wall.x + wall.w));
        const ny = Math.max(wall.y, Math.min(y, wall.y + wall.h));
        const dx = x - nx, dy = y - ny;
        return dx * dx + dy * dy < r * r;
      }

      function blockedAt(x, y, r) {
        if (blockedByWall(x, y, r)) return true;
        for (let i = 0; i < crates.length; i++) if (circleHitsWall(x, y, r, crates[i])) return true;
        for (let i = 0; i < windows.length; i++) if (circleHitsWall(x, y, r, windows[i])) return true;
        return false;
      }

      function blockedByWall(x, y, r) {
        for (let i = 0; i < walls.length; i++) if (circleHitsWall(x, y, r, walls[i])) return true;
        return false;
      }

      function crateAt(x, y, r) {
        for (let i = 0; i < crates.length; i++) if (circleHitsWall(x, y, r, crates[i])) return i;
        return -1;
      }

      function windowAt(x, y, r) {
        for (let i = 0; i < windows.length; i++) if (circleHitsWall(x, y, r, windows[i])) return i;
        return -1;
      }

      function moveCircle(entity, dx, dy) {
        if (entity === player && ((gameMode === 'sandbox-play' && sandboxSettings.noClip) || (cheats.active && cheats.noClip && cheatModeAllowed()))) {
          entity.x = Math.max(entity.r, Math.min(W - entity.r, entity.x + dx));
          entity.y = Math.max(entity.r, Math.min(H - entity.r, entity.y + dy));
          return false;
        }
        const maxStep = Math.max(3, Math.min(7, entity.r * .3));
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / maxStep));
        const stepX = dx / steps, stepY = dy / steps;
        let blocked = false;
        for (let step = 0; step < steps; step++) {
          const oldX = entity.x; entity.x += stepX;
          if (blockedAt(entity.x, entity.y, entity.r)) { entity.x = oldX; blocked = true; }
          const oldY = entity.y; entity.y += stepY;
          if (blockedAt(entity.x, entity.y, entity.r)) { entity.y = oldY; blocked = true; }
        }
        return blocked;
      }

      function navIndex(x, y) {
        const col = Math.max(0, Math.min(navCols - 1, Math.floor(x / NAV)));
        const row = Math.max(0, Math.min(navRows - 1, Math.floor(y / NAV)));
        return row * navCols + col;
      }

      function buildNavigation() {
        navCols = Math.ceil(W / NAV); navRows = Math.ceil(H / NAV);
        const size = navCols * navRows;
        const clearance = 25;
        walkable = new Uint8Array(size); flow = new Int32Array(size); navQueue = new Int32Array(size);
        bucketHeads = new Int32Array(size); enemyNext = new Int32Array(MAX_ENEMIES); spawnCells = [];
        bucketHeads.fill(-1);
        for (let row = 0; row < navRows; row++) {
          for (let col = 0; col < navCols; col++) {
            const index = row * navCols + col;
            const x = Math.min(W - 1, (col + .5) * NAV), y = Math.min(H - 1, (row + .5) * NAV);
            if (x >= clearance && x <= W - clearance && y >= clearance && y <= H - clearance && !blockedAt(x, y, clearance)) {
              walkable[index] = 1;
              if (x < NAV * 2 || x > W - NAV * 2 || y < NAV * 2 || y > H - NAV * 2) spawnCells.push(index);
            }
          }
        }
        flowTarget = -1; rebuildFlow();
      }

      function nearestWalkable(index) {
        if (walkable[index]) return index;
        const baseCol = index % navCols, baseRow = Math.floor(index / navCols);
        for (let radius = 1; radius < 6; radius++) {
          for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) {
            const col = baseCol + x, row = baseRow + y;
            if (col >= 0 && row >= 0 && col < navCols && row < navRows) {
              const candidate = row * navCols + col; if (walkable[candidate]) return candidate;
            }
          }
        }
        return index;
      }

      function rebuildFlow() {
        if (!flow.length) return;
        const target = nearestWalkable(navIndex(player.x, player.y));
        if (target === flowTarget) return;
        flowTarget = target; flow.fill(-1);
        let head = 0, tail = 0; navQueue[tail++] = target; flow[target] = 0;
        while (head < tail) {
          const index = navQueue[head++], col = index % navCols, row = Math.floor(index / navCols), nextDistance = flow[index] + 1;
          if (col > 0) tail = visitNav(index - 1, nextDistance, tail);
          if (col + 1 < navCols) tail = visitNav(index + 1, nextDistance, tail);
          if (row > 0) tail = visitNav(index - navCols, nextDistance, tail);
          if (row + 1 < navRows) tail = visitNav(index + navCols, nextDistance, tail);
        }
      }

      function visitNav(index, distance, tail) {
        if (!walkable[index] || flow[index] !== -1) return tail;
        flow[index] = distance; navQueue[tail] = index;
        return tail + 1;
      }

      function rebuildEnemyBuckets() {
        bucketHeads.fill(-1);
        for (let i = 0; i < enemies.length; i++) {
          const bucket = navIndex(enemies[i].x, enemies[i].y);
          enemyNext[i] = bucketHeads[bucket]; bucketHeads[bucket] = i;
        }
      }

      function steerEnemy(enemy, retreat) {
        const index = nearestWalkable(navIndex(enemy.x, enemy.y));
        const col = index % navCols, row = Math.floor(index / navCols), current = flow[index];
        let best = index, bestDistance = current < 0 ? (retreat ? -1 : 2147483647) : current;
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (!ox && !oy) continue;
            const nextCol = col + ox, nextRow = row + oy;
            if (nextCol < 0 || nextRow < 0 || nextCol >= navCols || nextRow >= navRows) continue;
            const next = nextRow * navCols + nextCol;
            if (!walkable[next] || flow[next] < 0) continue;
            if (retreat ? flow[next] <= bestDistance : flow[next] >= bestDistance) continue;
            if (ox && oy && (!walkable[row * navCols + nextCol] || !walkable[nextRow * navCols + col])) continue;
            best = next; bestDistance = flow[next];
          }
        }
        let targetX = (best % navCols + .5) * NAV, targetY = (Math.floor(best / navCols) + .5) * NAV;
        if (!retreat && bestDistance <= 1) { targetX = player.x; targetY = player.y; }
        let dx = targetX - enemy.x, dy = targetY - enemy.y;

        const bucketCol = Math.floor(enemy.x / NAV), bucketRow = Math.floor(enemy.y / NAV);
        let separateX = 0, separateY = 0;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const nearCol = bucketCol + ox, nearRow = bucketRow + oy;
          if (nearCol < 0 || nearRow < 0 || nearCol >= navCols || nearRow >= navRows) continue;
          let otherIndex = bucketHeads[nearRow * navCols + nearCol];
          while (otherIndex >= 0) {
            const other = enemies[otherIndex]; otherIndex = enemyNext[otherIndex]; if (other === enemy) continue;
            const sx = enemy.x - other.x, sy = enemy.y - other.y, distanceSq = sx * sx + sy * sy;
            const minimum = enemy.r + other.r + 4;
            if (distanceSq <= .01) {
              separateX += enemy.spin > other.spin ? 1 : -1;
            } else if (distanceSq < minimum * minimum) {
              const distance = Math.sqrt(distanceSq), force = (minimum - distance) / minimum;
              separateX += sx / distance * force; separateY += sy / distance * force;
            }
          }
        }
        const pathLength = Math.sqrt(dx * dx + dy * dy) || 1;
        dx = dx / pathLength + separateX * 1.4; dy = dy / pathLength + separateY * 1.4;
        const finalLength = Math.sqrt(dx * dx + dy * dy) || 1;
        enemy.pathX = dx / finalLength; enemy.pathY = dy / finalLength;
      }

      function bulletEnemyHit(bullet) {
        const center = navIndex(bullet.x, bullet.y), centerCol = center % navCols, centerRow = Math.floor(center / navCols);
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const col = centerCol + ox, row = centerRow + oy;
          if (col < 0 || row < 0 || col >= navCols || row >= navRows) continue;
          let enemyIndex = bucketHeads[row * navCols + col];
          while (enemyIndex >= 0) {
            const enemy = enemies[enemyIndex], next = enemyNext[enemyIndex];
            const dx = bullet.x - enemy.x, dy = bullet.y - enemy.y, radius = bullet.r + enemy.r;
            if (dx * dx + dy * dy < radius * radius) return enemyIndex;
            enemyIndex = next;
          }
        }
        return -1;
      }

      function clearShot(x1, y1, x2, y2) {
        const dx = x2 - x1, dy = y2 - y1, distance = Math.sqrt(dx * dx + dy * dy);
        const steps = Math.ceil(distance / 18);
        for (let i = 1; i < steps; i++) {
          const amount = i / steps;
          if (blockedAt(x1 + dx * amount, y1 + dy * amount, 4)) return false;
        }
        return true;
      }

      function fireEnemyProjectile(enemy) {
        if (enemyBullets.length >= MAX_ENEMY_BULLETS) return;
        const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x) + (Math.random() - .5) * .055;
        const x = enemy.x + Math.cos(angle) * 21, y = enemy.y + Math.sin(angle) * 21;
        const speed = 330 * (gameMode === 'sandbox-play' ? sandboxSettings.enemyProjectileSpeed : 1);
        const damage = 11 * (gameMode === 'sandbox-play' ? sandboxSettings.enemyDamage : 1);
        enemyBullets.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 4, life: 2.3, damage });
        enemy.recoil = 1;
        for (let i = 0; i < 4; i++) particle(x, y, '#ff4f6d', 45 + Math.random() * 70, angle + Math.PI + (Math.random() - .5), 2);
      }

      function buildGrid() {
        gridCanvas.width = W; gridCanvas.height = H;
        gridCtx.fillStyle = '#0d1022'; gridCtx.fillRect(0, 0, W, H);
        const gap = 64, ox = (W / 2) % gap, oy = (H / 2) % gap;
        for (let row = 0, y = oy - gap; y < H; row++, y += gap) {
          for (let col = 0, x = ox - gap; x < W; col++, x += gap) {
            gridCtx.fillStyle = (row + col) % 2 ? 'rgba(89,82,176,.045)' : 'rgba(0,0,0,.09)';
            gridCtx.fillRect(x + 2, y + 2, gap - 4, gap - 4);
            gridCtx.fillStyle = 'rgba(155,92,255,.22)';
            gridCtx.fillRect(x + 6, y + 6, 2, 2); gridCtx.fillRect(x + gap - 8, y + gap - 8, 2, 2);
          }
        }
        gridCtx.strokeStyle = 'rgba(91,102,196,.13)'; gridCtx.lineWidth = 1; gridCtx.beginPath();
        for (let x = ox; x < W; x += gap) { gridCtx.moveTo(x, 0); gridCtx.lineTo(x, H); }
        for (let y = oy; y < H; y += gap) { gridCtx.moveTo(0, y); gridCtx.lineTo(W, y); }
        gridCtx.stroke();
        gridCtx.font = '10px Courier New'; gridCtx.fillStyle = 'rgba(158,131,220,.46)';
        gridCtx.fillText('STORAGE', 38, 56);
        gridCtx.fillText('SECURITY', Math.max(38, W - 105), 56);
        gridCtx.fillText('CENTRAL ATRIUM', Math.max(38, W / 2 - 55), H / 2 - 32);
        gridCtx.fillText('MAINTENANCE', 38, Math.max(56, H - 42));
        gridCtx.fillText('CONTROL', Math.max(38, W - 92), Math.max(56, H - 42));
        for (const wall of walls) {
          gridCtx.fillStyle = wall.border ? '#11142a' : '#242344';
          gridCtx.fillRect(wall.x, wall.y, wall.w, wall.h);
          gridCtx.strokeStyle = wall.border ? '#34335b' : '#705cb2'; gridCtx.lineWidth = 2;
          gridCtx.strokeRect(wall.x + 1, wall.y + 1, Math.max(0, wall.w - 2), Math.max(0, wall.h - 2));
          if (!wall.border) {
            gridCtx.strokeStyle = 'rgba(255,79,184,.62)'; gridCtx.lineWidth = 2;
            gridCtx.beginPath(); gridCtx.moveTo(wall.x + 4, wall.y + 4); gridCtx.lineTo(wall.x + wall.w - 4, wall.y + 4); gridCtx.stroke();
            gridCtx.fillStyle = '#38bdf8';
            for (let x = wall.x + 7; x < wall.x + wall.w - 5; x += 22) gridCtx.fillRect(x, wall.y + wall.h - 5, 2, 2);
          }
        }
        for (const door of doors) {
          gridCtx.fillStyle = door.exit ? 'rgba(56,189,248,.24)' : 'rgba(155,92,255,.1)';
          gridCtx.fillRect(door.x, door.y, door.w, door.h);
          gridCtx.strokeStyle = door.exit ? '#38bdf8' : 'rgba(255,79,184,.48)';
          gridCtx.lineWidth = 2; gridCtx.setLineDash([7, 6]);
          gridCtx.strokeRect(door.x + 1, door.y + 1, Math.max(0, door.w - 2), Math.max(0, door.h - 2));
        }
        gridCtx.setLineDash([]);
        gridCtx.fillStyle = 'rgba(56,189,248,.16)'; gridCtx.fillRect(exitDoor.x - 12, exitDoor.y, exitDoor.w + 12, exitDoor.h);
        gridCtx.fillStyle = '#67d7ff'; gridCtx.textAlign = 'right'; gridCtx.fillText('EXIT // NEXT SECTOR', W - 30, exitDoor.y - 9); gridCtx.textAlign = 'start';
      }

      function resize() {
        W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, lowPower ? 1 : 1.25);
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (gameMode === 'sandbox-edit' || gameMode === 'sandbox-play') { buildGrid(); draw(); return; }
        if (isDuelMode()) { buildDuelArena(multiplayer.seed); draw(); return; }
        if (gameMode === 'bomb') { buildBombArena(bomb.seed); draw(); return; }
        if (gameMode === 'infection') { buildInfectionArena(infection.seed); draw(); return; }
        crates = []; heals = []; windows = []; buildMap();
        placeMapWindows(); placeMapCrates(); buildNavigation(); placeMapHeals();
        buildGrid();
        player.x = Math.min(Math.max(player.r + 22, player.x), W - player.r - 22);
        player.y = Math.min(Math.max(player.r + 22, player.y), H - player.r - 22);
        if (blockedAt(player.x, player.y, player.r)) {
          const safe = nearestWalkable(navIndex(player.x, player.y));
          player.x = (safe % navCols + .5) * NAV; player.y = (Math.floor(safe / navCols) + .5) * NAV;
        }
        for (const enemy of enemies) if (blockedAt(enemy.x, enemy.y, enemy.r)) {
          const safe = nearestWalkable(navIndex(enemy.x, enemy.y));
          enemy.x = (safe % navCols + .5) * NAV; enemy.y = (Math.floor(safe / navCols) + .5) * NAV;
        }
        for (const pickup of pickups) if (blockedAt(pickup.x, pickup.y, pickup.r)) {
          const safe = nearestWalkable(navIndex(pickup.x, pickup.y));
          pickup.x = (safe % navCols + .5) * NAV; pickup.y = (Math.floor(safe / navCols) + .5) * NAV;
        }
        flowTarget = -1; rebuildFlow();
      }

      function reset() {
        bullets = []; enemyBullets = []; enemies = []; particles = []; rings = []; pickups = []; heals = []; crates = []; windows = []; pendingNovaBlasts = []; novaBlastsThisFrame = 0;
        score = 0; wave = 1; elapsed = 0; healthTier = 0; spawnTimer = .5; pickupTimer = 12; shake = 0; aiTimer = 0;
        frameSampleTime = 0; frameSampleCount = 0; measuredFps = 60;
        mapNumber = 1; mapSeed = Math.floor(Math.random() * 2147483646) + 1; transitionPhase = 0; transitionAlpha = 0;
        lastHudScore = lastHudWave = lastHudHealth = lastHudAmmo = lastHudDash = -1; lastHudWeapon = '';
        Object.assign(player, { x: W / 2, y: H / 2, speed: 280, health: 100, maxHealth: 100, armed: true, angle: 0, visualAngle: 0, fireTimer: 0, invuln: 0, weapon: 'pulse', ammo: Infinity, burstShots: 0, burstTimer: 0, burstWeapon: '', dashCooldown: 0, dashTime: 0, walkPhase: 0, moveBlend: 0, recoil: 0 });
        buildMap(); placeMapWindows(); placeMapCrates(); buildNavigation(); placeMapHeals(); buildGrid(); sectorEl.textContent = 'NEON SIEGE / ' + String(mapNumber).padStart(2, '0');
        flowTarget = -1; rebuildFlow();
        for (const type of FLOOR_WEAPONS) placeWeapon(type);
        updateHud();
      }

      function begin() {
        cancelAnimationFrame(rafId);
        clearCheats();
        gameMode = 'survivor'; sandboxBar.hidden = true; duelScore.hidden = bombHud.hidden = bombAbilities.hidden = infectionHud.hidden = nightvisionHud.hidden = true; multiplayerMenu.hidden = bombLobby.hidden = infectionLobby.hidden = multiplayerLobby.hidden = duelResult.hidden = true; hud.hidden = false; hud.style.paddingTop = ''; mobileControls.hidden = false;
        reset(); running = true; paused = false;
        startScreen.hidden = true; briefingScreen.hidden = true; overScreen.hidden = true; pauseScreen.hidden = true;
        last = performance.now(); rafId = requestAnimationFrame(loop);
      }

      function updateHud() {
        const hp = Math.max(0, Math.ceil(player.health));
        if (score !== lastHudScore) { scoreEl.textContent = String(score).padStart(6, '0'); lastHudScore = score; }
        if (wave !== lastHudWave) { waveEl.textContent = String(wave).padStart(2, '0'); lastHudWave = wave; }
        if (hp !== lastHudHealth) {
          const hpPercent = Math.max(0, Math.min(100, hp / Math.max(1, player.maxHealth) * 100));
          healthText.textContent = gameMode === 'sandbox-play' || cheats.active ? hp + ' / ' + player.maxHealth : hp + '%'; healthEl.style.width = hpPercent + '%';
          healthEl.style.background = hpPercent < 30 ? '#ff4057' : '#ff4fb8'; lastHudHealth = hp;
        }
        const displayedWeapon = player.armed ? player.weapon : 'none';
        if (displayedWeapon !== lastHudWeapon) {
          weaponEl.textContent = player.armed ? WEAPONS[player.weapon].name : 'UNARMED'; weaponEl.style.color = player.armed ? WEAPONS[player.weapon].color : '#9b93bd'; lastHudWeapon = displayedWeapon;
        }
        if (player.ammo !== lastHudAmmo) { ammoEl.textContent = Number.isFinite(player.ammo) ? String(player.ammo) : '∞'; lastHudAmmo = player.ammo; }
        const dashDisplay = Math.ceil(Math.max(0, player.dashCooldown) * 10) / 10;
        if (dashDisplay !== lastHudDash) {
          dashText.textContent = dashDisplay > 0 ? dashDisplay.toFixed(1) + 's' : 'READY';
          dashText.style.color = dashDisplay > 0 ? '#9b93bd' : '#38bdf8';
          const cooldown = gameMode === 'sandbox-play' ? Math.max(.01, sandboxSettings.dashCooldown) : cheats.active ? Math.max(.01, cheats.dashCooldown) : DASH_COOLDOWN;
          dashBar.style.width = (Math.max(0, cooldown - dashDisplay) / cooldown * 100) + '%';
          lastHudDash = dashDisplay;
        }
      }

      function placeWeapon(type, x, y) {
        if (pickups.length >= 8) return;
        if (x === undefined || blockedAt(x, y, 16)) {
          for (let attempt = 0; attempt < 30; attempt++) {
            const cell = Math.floor(Math.random() * walkable.length);
            if (!walkable[cell]) continue;
            const px = Math.min(W - 30, (cell % navCols + .5) * NAV), py = Math.min(H - 30, (Math.floor(cell / navCols) + .5) * NAV);
            if ((px - player.x) * (px - player.x) + (py - player.y) * (py - player.y) < 16000) continue;
            let clear = true;
            for (const pickup of pickups) if ((px - pickup.x) * (px - pickup.x) + (py - pickup.y) * (py - pickup.y) < 6400) { clear = false; break; }
            if (clear) { x = px; y = py; break; }
          }
        }
        if (x === undefined || blockedAt(x, y, 14)) return;
        pickups.push({ x, y, r: 14, type, spin: Math.random() * Math.PI * 2 });
      }

      function collectWeapon(index) {
        const pickup = pickups[index]; if (!pickup) return;
        if (gameMode === 'multiplayer') { if (!pickup.pending) { pickup.pending = true; duelSend({ type: 'item_claim', item: pickup.duelId }); } return; }
        equipWeaponPickup(pickup); removeAt(pickups, index); updateHud();
      }

      function equipWeaponPickup(pickup) {
        const spec = WEAPONS[pickup.type];
        player.weapon = pickup.type; player.armed = true; if (cheats.active) cheats.weapon = pickup.type;
        player.ammo = (gameMode === 'sandbox-play' && sandboxSettings.infiniteAmmo) || (cheats.active && cheats.infiniteAmmo) ? Infinity : spec.ammo; player.fireTimer = Math.min(player.fireTimer, .12);
        player.burstShots = 0; player.burstTimer = 0; player.burstWeapon = '';
        burst(pickup.x, pickup.y, spec.color, 14);
      }

      function nearDoor(x, y, padding) {
        for (const door of doors) {
          const nx = Math.max(door.x, Math.min(x, door.x + door.w));
          const ny = Math.max(door.y, Math.min(y, door.y + door.h));
          const dx = x - nx, dy = y - ny;
          if (dx * dx + dy * dy < padding * padding) return true;
        }
        return false;
      }

      function addCrateIfSafe(crate) {
        crates.push(crate); buildNavigation();
        for (let i = 0; i < walkable.length; i++) {
          if (walkable[i] && flow[i] < 0) {
            crates.pop(); buildNavigation(); return false;
          }
        }
        return true;
      }

      function placeMapCrates() {
        const target = lowPower ? 3 : Math.max(4, Math.min(7, Math.floor(W * H / 180000)));
        for (let attempt = 0; attempt < 180 && crates.length < target; attempt++) {
          const cell = Math.floor(Math.random() * walkable.length);
          if (!walkable[cell]) continue;
          const col = cell % navCols, row = Math.floor(cell / navCols);
          if (col < 2 || row < 2 || col + 2 >= navCols || row + 2 >= navRows) continue;
          if (!walkable[cell - 1] || !walkable[cell + 1] || !walkable[cell - navCols] || !walkable[cell + navCols]) continue;
          const x = (col + .5) * NAV, y = (row + .5) * NAV, size = 42;
          if (nearDoor(x, y, 78)) continue;
          if ((x - player.x) * (x - player.x) + (y - player.y) * (y - player.y) < 120 * 120) continue;
          if ((x - 58) * (x - 58) + (y - H / 2) * (y - H / 2) < 100 * 100) continue;
          let clear = true;
          for (const crate of crates) {
            const dx = x - (crate.x + crate.w / 2), dy = y - (crate.y + crate.h / 2);
            if (dx * dx + dy * dy < 92 * 92) { clear = false; break; }
          }
          if (clear) addCrateIfSafe({ x: x - size / 2, y: y - size / 2, w: size, h: size, hp: 5, maxHp: 5 });
        }
        const start = Math.floor(Math.random() * Math.max(1, walkable.length));
        for (let scan = 0; scan < walkable.length && crates.length < 2; scan++) {
          const cell = (start + scan) % walkable.length;
          if (!walkable[cell]) continue;
          const col = cell % navCols, row = Math.floor(cell / navCols);
          if (col < 2 || row < 2 || col + 2 >= navCols || row + 2 >= navRows) continue;
          if (!walkable[cell - 1] || !walkable[cell + 1] || !walkable[cell - navCols] || !walkable[cell + navCols]) continue;
          const x = (col + .5) * NAV, y = (row + .5) * NAV, size = 38;
          if (nearDoor(x, y, 58)) continue;
          if ((x - player.x) * (x - player.x) + (y - player.y) * (y - player.y) < 90 * 90) continue;
          if ((x - 58) * (x - 58) + (y - H / 2) * (y - H / 2) < 76 * 76) continue;
          let clear = true;
          for (const crate of crates) {
            const dx = x - (crate.x + crate.w / 2), dy = y - (crate.y + crate.h / 2);
            if (dx * dx + dy * dy < 62 * 62) { clear = false; break; }
          }
          if (clear) addCrateIfSafe({ x: x - size / 2, y: y - size / 2, w: size, h: size, hp: 5, maxHp: 5 });
        }
      }

      function placeHeal() {
        for (let attempt = 0; attempt < 80; attempt++) {
          const cell = Math.floor(Math.random() * walkable.length);
          if (!walkable[cell]) continue;
          const x = (cell % navCols + .5) * NAV, y = (Math.floor(cell / navCols) + .5) * NAV;
          if (nearDoor(x, y, 52) || (x - player.x) * (x - player.x) + (y - player.y) * (y - player.y) < 100 * 100) continue;
          let clear = true;
          for (const heal of heals) if ((x - heal.x) * (x - heal.x) + (y - heal.y) * (y - heal.y) < 100 * 100) { clear = false; break; }
          if (clear) { heals.push({ x, y, r: 13, amount: 25, spin: Math.random() * Math.PI * 2 }); return; }
        }
      }

      function placeMapHeals() {
        const count = W > 900 && H > 600 ? 3 : 2;
        for (let i = 0; i < count; i++) placeHeal();
      }

      function collectHeal(index) {
        if (player.health >= player.maxHealth) return;
        const heal = heals[index]; if (!heal) return;
        if (gameMode === 'multiplayer') { if (!heal.pending) { heal.pending = true; duelSend({ type: 'item_claim', item: heal.duelId }); } return; }
        player.health = Math.min(player.maxHealth, player.health + heal.amount); burst(heal.x, heal.y, '#ff738b', 18); removeAt(heals, index); updateHud();
      }

      function damageCrate(index, damage) {
        const crate = crates[index]; if (!crate) return;
        crate.hp -= Math.max(1, Math.ceil(damage));
        const x = crate.x + crate.w / 2, y = crate.y + crate.h / 2;
        for (let i = 0; i < 4; i++) particle(x, y, '#9383d3', 35 + Math.random() * 90, Math.random() * Math.PI * 2, 2 + Math.random() * 2);
        if (crate.hp <= 0) {
          removeAt(crates, index); burst(x, y, '#9383d3', 22); shake = Math.max(shake, 6);
          if (gameMode === 'practice') practice.target = null;
          buildNavigation(); flowTarget = -1; rebuildFlow(); rebuildEnemyBuckets();
        }
      }

      function damageWindow(index, damage) {
        const pane = windows[index]; if (!pane) return;
        pane.hp -= Math.max(1, Math.ceil(damage));
        const x = pane.x + pane.w / 2, y = pane.y + pane.h / 2;
        for (let i = 0; i < 3; i++) particle(x, y, i % 2 ? '#ff4fb8' : '#67d7ff', 45 + Math.random() * 100, Math.random() * Math.PI * 2, 1.5);
        if (pane.hp <= 0) {
          removeAt(windows, index); burst(x, y, '#67d7ff', lowPower ? 8 : 15); shake = Math.max(shake, 4);
          buildNavigation(); flowTarget = -1; rebuildFlow(); rebuildEnemyBuckets();
        }
      }

      function addWindowIfSafe(pane) {
        windows.push(pane); buildNavigation();
        for (let i = 0; i < walkable.length; i++) if (walkable[i] && flow[i] < 0) {
          windows.pop(); buildNavigation(); return false;
        }
        return true;
      }

      function placeMapWindows() {
        const candidates = doors.filter(door => !door.exit);
        if (!candidates.length) return;
        const offset = mapSeed % candidates.length, target = Math.min(lowPower ? 1 : 2, candidates.length);
        for (let scan = 0; scan < candidates.length && windows.length < target; scan++) {
          const door = candidates[(scan + offset) % candidates.length];
          const pane = door.vertical
            ? { x: door.x + door.w / 2 - 4, y: door.y + 4, w: 8, h: Math.max(16, door.h - 8), hp: 1, maxHp: 1 }
            : { x: door.x + 4, y: door.y + door.h / 2 - 4, w: Math.max(16, door.w - 8), h: 8, hp: 1, maxHp: 1 };
          addWindowIfSafe(pane);
        }
      }

      function placeDuelWindows() {
        const candidates = doors.filter(door => !door.exit); if (!candidates.length) return;
        const offset = mapSeed % candidates.length, target = Math.min(2, candidates.length);
        for (let i = 0; i < target; i++) {
          const door = candidates[(offset + i) % candidates.length];
          const pane = door.vertical
            ? { x: door.x + door.w / 2 - 4, y: door.y + 4, w: 8, h: Math.max(16, door.h - 8), hp: 1, maxHp: 1, duelId: i }
            : { x: door.x + 4, y: door.y + door.h / 2 - 4, w: Math.max(16, door.w - 8), h: 8, hp: 1, maxHp: 1, duelId: i };
          windows.push(pane);
        }
        buildNavigation();
      }

      function duelItemSlots(seed) {
        const slots = [[.14,.16],[.5,.16],[.86,.16],[.14,.42],[.86,.42],[.14,.84],[.5,.84],[.86,.84]];
        let state = (seed ^ 0x85ebca6b) >>> 0; const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
        for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
        return slots;
      }

      function makeEnemy(type, x, y) {
        const bomber = type === 'bomber', ranged = type === 'ranged', brute = type === 'brute';
        const hp = bomber ? 1 : (brute ? 4 : ranged ? 2 : 1) + (gameMode === 'survivor' ? healthTier : 0);
        return {
          x, y, r: brute ? 23 : ranged ? 16 : bomber ? 15 : 13,
          speed: bomber ? player.speed * 1.25 : brute ? 58 : ranged ? 78 : 92,
          hp, maxHp: hp, damage: bomber ? 34 : brute ? 22 : ranged ? 10 : 13,
          spin: Math.random() * 6.28, brute, ranged, bomber, pathX: 0, pathY: 0,
          fireTimer: .55 + Math.random() * .8, sightTimer: Math.random() * .2, canSee: false,
          walkPhase: Math.random() * Math.PI * 2, moveBlend: 0, visualAngle: Math.random() * Math.PI * 2,
          recoil: 0, hitFlash: 0, orbit: Math.random() < .5 ? -1 : 1
        };
      }

      function cloneObjects(list) { return list.map(item => ({ ...item })); }

      function numericSetting(id, fallback, minimum, maximum) {
        const value = Number(document.querySelector(id).value);
        return Math.max(minimum, Math.min(maximum, Number.isFinite(value) ? value : fallback));
      }

      function cheatModeAllowed() { return gameMode === 'survivor' || isDuelMode() || gameMode === 'infection'; }

      function openCheatTerminal() {
        if (!running || !cheatModeAllowed()) return;
        document.querySelector('#cheatWeapon').value = player.armed ? player.weapon : 'none';
        document.querySelector('#cheatHealth').value = Math.max(1, Math.ceil(player.health)); document.querySelector('#cheatMaxHealth').value = player.maxHealth;
        document.querySelector('#cheatSpeed').value = player.speed; document.querySelector('#cheatDamage').value = cheats.active ? cheats.damage : 1;
        document.querySelector('#cheatFireRate').value = cheats.active ? cheats.fireRate : 1; document.querySelector('#cheatProjectileSpeed').value = cheats.active ? cheats.projectileSpeed : 1;
        document.querySelector('#cheatDashCooldown').value = cheats.active ? cheats.dashCooldown : DASH_COOLDOWN;
        document.querySelector('#cheatInvincible').checked = cheats.active && cheats.invincible; document.querySelector('#cheatNoClip').checked = cheats.active && cheats.noClip;
        document.querySelector('#cheatInfiniteAmmo').checked = cheats.active && cheats.infiniteAmmo; document.querySelector('#cheatDashEnabled').checked = !cheats.active || cheats.dashEnabled;
        cheatTerminal.hidden = false; mouse.down = false; cheatBuffer = '';
      }

      function applyCheatSettings() {
        const weapon = document.querySelector('#cheatWeapon').value;
        const maxHealth = numericSetting('#cheatMaxHealth', player.maxHealth, 1, 1000);
        cheats = {
          active: true, weapon, maxHealth, health: Math.min(maxHealth, numericSetting('#cheatHealth', player.health, 1, 1000)),
          speed: numericSetting('#cheatSpeed', player.speed, 50, 1200), damage: numericSetting('#cheatDamage', 1, .1, 10),
          fireRate: numericSetting('#cheatFireRate', 1, .1, 10), projectileSpeed: numericSetting('#cheatProjectileSpeed', 1, .1, 10),
          dashCooldown: numericSetting('#cheatDashCooldown', 15, 0, 60), invincible: document.querySelector('#cheatInvincible').checked,
          noClip: document.querySelector('#cheatNoClip').checked, infiniteAmmo: document.querySelector('#cheatInfiniteAmmo').checked,
          dashEnabled: document.querySelector('#cheatDashEnabled').checked
        };
        player.maxHealth = cheats.maxHealth; player.health = cheats.health; player.speed = cheats.speed; player.armed = weapon !== 'none'; player.weapon = player.armed ? weapon : 'pulse';
        if (gameMode === 'infection' && infectionPlayer(infection.id)?.infected) player.armed = false;
        player.ammo = !player.armed ? 0 : cheats.infiniteAmmo ? Infinity : WEAPONS[player.weapon].ammo; player.dashCooldown = Math.min(player.dashCooldown, cheats.dashCooldown);
        lastHudHealth = lastHudWeapon = lastHudAmmo = lastHudDash = -1; updateHud();
        if (gameMode === 'multiplayer') duelSend({ type: 'cheat', health: cheats.health, maxHealth: cheats.maxHealth, invincible: cheats.invincible, damage: cheats.damage });
        else if (gameMode === 'infection') infection.socket?.send(JSON.stringify({ type: 'infection_cheat', invincible: cheats.invincible }));
        cheatTerminal.hidden = true;
      }

      function clearCheats() {
        cheats = { active: false, weapon: 'pulse', health: 100, maxHealth: 100, speed: 280, damage: 1, fireRate: 1, projectileSpeed: 1, dashCooldown: 15, invincible: false, noClip: false, infiniteAmmo: false, dashEnabled: true };
        cheatTerminal.hidden = true; cheatBuffer = '';
      }

      function readSandboxSettings() {
        sandboxSettings = {
          playerWeapon: document.querySelector('#setPlayerWeapon').value,
          playerHealth: numericSetting('#setPlayerHealth', 100, 1, 1000),
          playerDamage: numericSetting('#setPlayerDamage', 1, 0, 20),
          fireRate: numericSetting('#setFireRate', 1, .1, 10),
          projectileSpeed: numericSetting('#setProjectileSpeed', 1, .1, 10),
          playerSpeed: numericSetting('#setPlayerSpeed', 280, 50, 1000),
          noClip: document.querySelector('#setNoClip').checked,
          invincible: document.querySelector('#setInvincible').checked,
          infiniteAmmo: document.querySelector('#setInfiniteAmmo').checked,
          dashEnabled: document.querySelector('#setDashEnabled').checked,
          dashCooldown: numericSetting('#setDashCooldown', 15, 0, 60),
          enemyHealth: numericSetting('#setEnemyHealth', 1, .1, 20),
          enemyDamage: numericSetting('#setEnemyDamage', 1, 0, 20),
          enemySpeed: numericSetting('#setEnemySpeed', 1, 0, 10),
          enemyProjectileSpeed: numericSetting('#setEnemyProjectileSpeed', 1, .1, 10),
          enemyProjectiles: document.querySelector('#setEnemyProjectiles').checked,
          autoSpawn: document.querySelector('#setAutoSpawn').checked,
          healthScaling: document.querySelector('#setHealthScaling').checked,
          exitEnabled: document.querySelector('#setExitEnabled').checked
        };
      }

      function applySandboxSettings() {
        player.maxHealth = sandboxSettings.playerHealth; player.health = sandboxSettings.playerHealth; player.speed = sandboxSettings.playerSpeed;
        player.armed = sandboxSettings.playerWeapon !== 'none'; player.weapon = player.armed ? sandboxSettings.playerWeapon : 'pulse';
        player.ammo = !player.armed ? 0 : sandboxSettings.infiniteAmmo ? Infinity : WEAPONS[player.weapon].ammo;
        for (const enemy of enemies) {
          enemy.maxHp = Math.max(1, Math.round(enemy.maxHp * sandboxSettings.enemyHealth)); enemy.hp = enemy.maxHp;
          enemy.damage *= sandboxSettings.enemyDamage; enemy.speed *= sandboxSettings.enemySpeed;
        }
        lastHudHealth = lastHudWeapon = lastHudAmmo = lastHudDash = -1; updateHud();
      }

      function captureSandbox() {
        return { walls: cloneObjects(walls), doors: cloneObjects(doors), windows: cloneObjects(windows), crates: cloneObjects(crates), heals: cloneObjects(heals), pickups: cloneObjects(pickups), enemies: cloneObjects(enemies), exitDoor: { ...exitDoor }, playerX: player.x, playerY: player.y, settings: { ...sandboxSettings } };
      }

      function restoreSandbox(snapshot) {
        walls = cloneObjects(snapshot.walls); doors = cloneObjects(snapshot.doors); windows = cloneObjects(snapshot.windows);
        crates = cloneObjects(snapshot.crates); heals = cloneObjects(snapshot.heals); pickups = cloneObjects(snapshot.pickups); enemies = cloneObjects(snapshot.enemies);
        exitDoor = { ...snapshot.exitDoor }; player.x = snapshot.playerX; player.y = snapshot.playerY; if (snapshot.settings) sandboxSettings = { ...snapshot.settings };
        bullets = []; enemyBullets = []; particles = []; rings = []; player.speed = 280; player.health = 100; player.maxHealth = 100; player.armed = true; player.weapon = 'pulse'; player.ammo = Infinity;
        player.invuln = player.fireTimer = player.dashCooldown = player.dashTime = 0; player.burstShots = 0;
        buildNavigation(); buildGrid(); flowTarget = -1; rebuildFlow(); updateHud();
      }

      function clearSandboxMap() {
        const t = 22;
        bullets = []; enemyBullets = []; enemies = []; particles = []; rings = []; pickups = []; heals = []; crates = []; windows = []; doors = []; walls = []; infection.powerups = [];
        addWall(0, 0, W, t, true); addWall(0, H - t, W, t, true); addWall(0, t, t, H - t * 2, true); addWall(W - t, t, t, H - t * 2, true);
        exitDoor = { x: W + 100, y: H / 2 - 48, w: 24, h: 96 };
        player.x = W / 2; player.y = H / 2; buildNavigation(); buildGrid(); draw();
      }

      function enterSandboxEditor() {
        cancelAnimationFrame(rafId); clearCheats(); running = false; paused = false; gameMode = 'sandbox-edit'; sandboxSnapshot = null;
        startScreen.hidden = briefingScreen.hidden = overScreen.hidden = pauseScreen.hidden = multiplayerMenu.hidden = bombLobby.hidden = multiplayerLobby.hidden = duelResult.hidden = duelScore.hidden = bombHud.hidden = bombAbilities.hidden = true;
        sandboxBar.hidden = false; sandboxSettingsEl.hidden = false; hud.hidden = true; hud.style.paddingTop = ''; mobileControls.hidden = true;
        document.querySelector('#sandboxPlay').hidden = false; document.querySelector('#sandboxEdit').hidden = true;
        document.querySelector('#sandboxClear').hidden = false; document.querySelector('#sandboxHelp').textContent = 'SNAPS TO GRID // CLICK OR DRAG TO BUILD';
        clearSandboxMap();
      }

      function playSandbox() {
        if (gameMode !== 'sandbox-edit') return;
        readSandboxSettings(); sandboxSnapshot = captureSandbox(); restoreSandbox(sandboxSnapshot); gameMode = 'sandbox-play'; applySandboxSettings(); running = true; score = 0; wave = 1; elapsed = 0; healthTier = 0;
        hud.hidden = false; mobileControls.hidden = false; document.querySelector('#sandboxPlay').hidden = true; document.querySelector('#sandboxEdit').hidden = false;
        document.querySelector('#sandboxClear').hidden = true; sandboxSettingsEl.hidden = true; sandboxSettingsEl.open = false; document.querySelector('#sandboxHelp').textContent = 'TESTING CUSTOM MAP // EDIT RESTORES THE DESIGN';
        last = performance.now(); rafId = requestAnimationFrame(loop);
      }

      function returnSandboxEditor() {
        cancelAnimationFrame(rafId); running = false; paused = false; gameMode = 'sandbox-edit'; overScreen.hidden = pauseScreen.hidden = true;
        if (sandboxSnapshot) restoreSandbox(sandboxSnapshot);
        hud.hidden = true; mobileControls.hidden = true; sandboxBar.hidden = false;
        document.querySelector('#sandboxPlay').hidden = false; document.querySelector('#sandboxEdit').hidden = true; document.querySelector('#sandboxClear').hidden = false; sandboxSettingsEl.hidden = false;
        document.querySelector('#sandboxHelp').textContent = 'SNAPS TO GRID // CLICK OR DRAG TO BUILD'; draw();
      }

      function snap(value) { return Math.round(value / 16) * 16; }

      function eraseSandboxAt(x, y) {
        const lists = [windows, crates, heals, pickups, enemies];
        for (const list of lists) for (let i = list.length - 1; i >= 0; i--) {
          const item = list[i], cx = item.x + (item.w || 0) / 2, cy = item.y + (item.h || 0) / 2;
          if (Math.abs(x - cx) <= Math.max(22, (item.w || item.r || 14) / 2) && Math.abs(y - cy) <= Math.max(22, (item.h || item.r || 14) / 2)) { list.splice(i, 1); buildNavigation(); buildGrid(); draw(); return; }
        }
        for (let i = walls.length - 1; i >= 0; i--) if (!walls[i].border && x >= walls[i].x && x <= walls[i].x + walls[i].w && y >= walls[i].y && y <= walls[i].y + walls[i].h) { walls.splice(i, 1); buildNavigation(); buildGrid(); draw(); return; }
        if (x >= exitDoor.x && x <= exitDoor.x + exitDoor.w && y >= exitDoor.y && y <= exitDoor.y + exitDoor.h) { doors = doors.filter(d => !d.exit); exitDoor = { x: W + 100, y: H / 2 - 48, w: 24, h: 96 }; buildGrid(); draw(); }
      }

      function placeSandboxPoint(tool, x, y) {
        x = snap(Math.max(32, Math.min(W - 32, x))); y = snap(Math.max(32, Math.min(H - 32, y)));
        if (tool === 'erase') return eraseSandboxAt(x, y);
        if (tool === 'player') { player.x = x; player.y = y; }
        else if (tool === 'crate') crates.push({ x: x - 21, y: y - 21, w: 42, h: 42, hp: 5, maxHp: 5 });
        else if (tool === 'heal') heals.push({ x, y, r: 13, amount: 25, spin: 0 });
        else if (tool === 'exit') { doors = doors.filter(d => !d.exit); exitDoor = { x: x - 18, y: y - 48, w: 36, h: 96 }; doors.push({ ...exitDoor, vertical: true, exit: true }); }
        else if (tool.startsWith('weapon-')) pickups.push({ x, y, r: 14, type: tool.slice(7), spin: 0 });
        else if (tool.startsWith('enemy-') && enemies.length < MAX_ENEMIES) enemies.push(makeEnemy(tool.slice(6), x, y));
        buildNavigation(); buildGrid(); draw();
      }

      function finishSandboxDrag(x, y) {
        if (!sandboxDrag) return;
        const x1 = snap(Math.min(sandboxDrag.x, x)), y1 = snap(Math.min(sandboxDrag.y, y));
        const x2 = snap(Math.max(sandboxDrag.x, x)), y2 = snap(Math.max(sandboxDrag.y, y));
        let w = Math.max(16, x2 - x1), h = Math.max(16, y2 - y1);
        if (sandboxDrag.tool === 'wall') walls.push({ x: x1, y: y1, w, h, border: false });
        else { if (w >= h) h = 8; else w = 8; windows.push({ x: x1, y: y1, w, h, hp: 1, maxHp: 1 }); }
        sandboxDrag = null; buildNavigation(); buildGrid(); draw();
      }

      function drawSandboxOverlay() {
        ctx.save(); ctx.strokeStyle = 'rgba(56,189,248,.14)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let x = 0; x < W; x += 16) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = 0; y < H; y += 16) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
        if (sandboxDrag) { const x = snap(mouse.x), y = snap(mouse.y); ctx.fillStyle = 'rgba(255,79,184,.2)'; ctx.strokeStyle = '#ff4fb8'; ctx.fillRect(sandboxDrag.x, sandboxDrag.y, x - sandboxDrag.x, y - sandboxDrag.y); ctx.strokeRect(sandboxDrag.x, sandboxDrag.y, x - sandboxDrag.x, y - sandboxDrag.y); }
        ctx.restore();
      }

      function duelSend(message) {
        if (multiplayer.socket?.readyState === WebSocket.OPEN) multiplayer.socket.send(JSON.stringify(message));
      }

      function updateDuelScore() {
        document.querySelector('#duelP1').innerHTML = multiplayer.names[0] + '<b>' + multiplayer.scores[0] + '</b>';
        document.querySelector('#duelP2').innerHTML = multiplayer.names[1] + '<b>' + multiplayer.scores[1] + '</b>';
      }

      function duelSpawnPoint(id) {
        const x = id === 0 ? 64 : W - 64, y = H / 2;
        const cell = nearestWalkable(navIndex(x, y));
        return { x: (cell % navCols + .5) * NAV, y: (Math.floor(cell / navCols) + .5) * NAV };
      }

      function buildDuelArena(seed) {
        let state = seed >>> 0;
        const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
        bullets = []; enemyBullets = []; enemies = []; particles = []; rings = []; pickups = []; heals = []; crates = []; windows = []; pendingNovaBlasts = []; novaBlastsThisFrame = 0;
        practice.pendingKill = -1; practice.decisionTimer = 0; practice.decisionCount = 0; practice.goal = practice.windowTarget = practice.target = null; practice.goalKind = ''; practice.canSee = false;
        mapSeed = seed; mapNumber = seed % 3 + 1; player.x = W / 2; player.y = H / 2; buildMap();
        addWall(W - 22, exitDoor.y, 22, exitDoor.h, true); doors = doors.filter(door => !door.exit); exitDoor = { x: W + 100, y: H / 2, w: 1, h: 1 };
        if (isDuelMode()) placeDuelWindows(); else placeMapWindows(); buildNavigation();
        const itemSlots = duelItemSlots(seed);
        for (let attempt = 0; attempt < 100 && crates.length < 6; attempt++) {
          const cell = Math.floor(random() * walkable.length); if (!walkable[cell]) continue;
          const x = (cell % navCols + .5) * NAV, y = (Math.floor(cell / navCols) + .5) * NAV;
          if (nearDoor(x, y, 64) || x < 145 || x > W - 145 || itemSlots.some(spot => (spot[0] * W - x) ** 2 + (spot[1] * H - y) ** 2 < 72 * 72)) continue;
          addCrateIfSafe({ x: x - 20, y: y - 20, w: 40, h: 40, hp: 5, maxHp: 5 });
        }
        buildNavigation();
        for (let i = 0; i < 3; i++) { const spot = itemSlots[i]; heals.push({ x: spot[0] * W, y: spot[1] * H, r: 13, amount: DUEL_HEAL_AMOUNT, spin: random() * Math.PI * 2, duelId: i, pending: false }); }
        for (let i = 0; i < FLOOR_WEAPONS.length; i++) { const spot = itemSlots[i + 3]; pickups.push({ x: spot[0] * W, y: spot[1] * H, r: 14, type: FLOOR_WEAPONS[i], spin: random() * Math.PI * 2, duelId: i + 3, pending: false }); }
        const localSpawn = duelSpawnPoint(multiplayer.id), remoteSpawn = duelSpawnPoint(1 - multiplayer.id);
        Object.assign(player, { x: localSpawn.x, y: localSpawn.y, speed: 280, health: DUEL_MAX_HEALTH, maxHealth: DUEL_MAX_HEALTH, armed: true, weapon: 'pulse', ammo: Infinity, fireTimer: 0, invuln: 1, dashCooldown: 0, dashTime: 0, burstShots: 0 });
        if (cheats.active) {
          player.speed = cheats.speed; player.maxHealth = cheats.maxHealth; player.health = cheats.maxHealth; player.armed = cheats.weapon !== 'none'; player.weapon = player.armed ? cheats.weapon : 'pulse';
          player.ammo = !player.armed ? 0 : cheats.infiniteAmmo ? Infinity : WEAPONS[player.weapon].ammo;
        }
        multiplayer.remote = { x: remoteSpawn.x, y: remoteSpawn.y, targetX: remoteSpawn.x, targetY: remoteSpawn.y, angle: Math.PI, weapon: 'pulse', armed: true, health: DUEL_MAX_HEALTH, maxHealth: DUEL_MAX_HEALTH, r: 15 };
        if (gameMode === 'practice') Object.assign(multiplayer.remote, { speed: BOT_DIFFICULTY[practice.difficulty].speed, ammo: Infinity, fireTimer: .65, orbit: Math.random() < .5 ? -1 : 1, pathX: 0, pathY: 0, spin: Math.random() * 6.28 });
        buildGrid(); flowTarget = -1; rebuildFlow(); lastHudHealth = lastHudWeapon = lastHudAmmo = -1; updateHud();
      }

      function beginDuel(message) {
        cancelAnimationFrame(rafId); clearCheats(); gameMode = 'multiplayer'; multiplayer.connected = true; multiplayer.seed = message.seed; multiplayer.round = message.round;
        multiplayer.names = message.names; multiplayer.scores = message.scores; updateDuelScore(); buildDuelArena(message.seed);
        startScreen.hidden = multiplayerLobby.hidden = briefingScreen.hidden = overScreen.hidden = duelResult.hidden = true;
        sandboxBar.hidden = true; duelScore.hidden = false; hud.hidden = false; hud.style.paddingTop = '70px'; mobileControls.hidden = false; paused = false; running = true;
        sectorEl.textContent = '1V1 DUEL / ROUND ' + String(message.round).padStart(2, '0'); last = performance.now(); rafId = requestAnimationFrame(loop);
      }

      function resetDuelRound(message) {
        multiplayer.seed = message.seed; multiplayer.round = message.round; multiplayer.scores = message.scores; updateDuelScore(); buildDuelArena(message.seed);
        if (message.health) { player.health = message.health[multiplayer.id]; multiplayer.remote.health = message.health[1 - multiplayer.id]; }
        if (message.maxHealth) { player.maxHealth = message.maxHealth[multiplayer.id]; multiplayer.remote.maxHealth = message.maxHealth[1 - multiplayer.id]; }
        lastHudHealth = -1; updateHud();
        sectorEl.textContent = '1V1 DUEL / ROUND ' + String(message.round).padStart(2, '0');
      }

      function beginPractice() {
        if (multiplayer.socket) multiplayer.socket.close(); clearCheats(); cancelAnimationFrame(rafId);
        practice.difficulty = document.querySelector('#practiceDifficulty').value; practice.target = practice.goal = practice.windowTarget = null; practice.coverTimer = practice.glassRetry = 0; practice.peeking = false;
        gameMode = 'practice'; multiplayer.id = 0; multiplayer.connected = false; multiplayer.round = 1; multiplayer.seed = Math.floor(Math.random() * 2147483646) + 1;
        multiplayer.names = [(document.querySelector('#duelName').value.trim() || 'PLAYER').toUpperCase(), 'BOT // ' + practice.difficulty.toUpperCase()]; multiplayer.scores = [0, 0];
        updateDuelScore(); buildDuelArena(multiplayer.seed); startScreen.hidden = multiplayerLobby.hidden = briefingScreen.hidden = overScreen.hidden = duelResult.hidden = true;
        sandboxBar.hidden = true; duelScore.hidden = false; hud.hidden = false; hud.style.paddingTop = '70px'; mobileControls.hidden = false; paused = false; running = true;
        sectorEl.textContent = 'OFFLINE PRACTICE / ' + practice.difficulty.toUpperCase(); last = performance.now(); rafId = requestAnimationFrame(loop);
      }

      function finishPracticeRound(killer) {
        if (gameMode !== 'practice') return;
        multiplayer.scores[killer]++; updateDuelScore();
        if (multiplayer.scores[killer] >= 5) {
          running = false; cheatTerminal.hidden = true; duelResult.hidden = false;
          const won = killer === 0; document.querySelector('#duelResultTitle').textContent = won ? 'VICTORY' : 'DEFEAT';
          document.querySelector('#duelResultText').textContent = multiplayer.names[killer] + ' WON ' + multiplayer.scores[killer] + '–' + multiplayer.scores[1 - killer] + '.'; return;
        }
        multiplayer.round++; multiplayer.seed = (multiplayer.seed + 2654435769) >>> 0; practice.target = null; practice.coverTimer = 0; buildDuelArena(multiplayer.seed);
      }

      function damagePracticeBot(amount) {
        const bot = multiplayer.remote; if (!bot || practice.pendingKill >= 0) return;
        bot.health = Math.max(0, bot.health - amount); burst(bot.x, bot.y, '#ff4057', 6);
        if (bot.health <= 0) practice.pendingKill = 0;
      }

      function damagePracticePlayer(amount) {
        if (practice.pendingKill >= 0 || player.invuln > 0 || (cheats.active && cheats.invincible)) return;
        player.health = Math.max(0, player.health - amount); lastHudHealth = -1; updateHud(); burst(player.x, player.y, '#ff4057', 6);
        if (player.health <= 0) practice.pendingKill = 1;
      }

      function moveBotToward(bot, targetX, targetY, speed, dt) {
        let dx = targetX - bot.x, dy = targetY - bot.y, length = Math.hypot(dx, dy) || 1; dx /= length; dy /= length;
        const blocked = moveCircle(bot, dx * speed * dt, dy * speed * dt);
        if (blocked) { const side = bot.orbit || 1; moveCircle(bot, -dy * side * speed * dt, dx * side * speed * dt); if (Math.random() < .03) bot.orbit = -side; }
        return length;
      }

      function nearestBotItem(list, bot) {
        let best = null, bestDistance = Infinity;
        for (let i = 0; i < list.length; i++) { const dx = list[i].x - bot.x, dy = list[i].y - bot.y, distance = dx * dx + dy * dy; if (distance < bestDistance) { bestDistance = distance; best = { item: list[i], index: i, distance: Math.sqrt(distance) }; } }
        return best;
      }

      function chooseBotCover(bot) {
        let best = null, bestScore = Infinity;
        function consider(object) {
          const cx = object.x + object.w / 2, cy = object.y + object.h / 2, vx = cx - player.x, vy = cy - player.y, length = Math.hypot(vx, vy) || 1;
          const nx = vx / length, ny = vy / length, offset = Math.abs(nx) > Math.abs(ny) ? object.w / 2 + 25 : object.h / 2 + 25;
          const x = cx + nx * offset, y = cy + ny * offset; if (blockedAt(x, y, bot.r)) return;
          const score = Math.hypot(x - bot.x, y - bot.y) + Math.max(0, 180 - length) * 2;
          if (score < bestScore) { bestScore = score; best = { x, y, nx, ny }; }
        }
        for (let i = 0; i < crates.length; i++) consider(crates[i]);
        for (let i = 0; i < walls.length; i++) if (!walls[i].border) consider(walls[i]);
        return best;
      }

      function firstWindowBetween(x1, y1, x2, y2) {
        const dx = x2 - x1, dy = y2 - y1, steps = Math.ceil(Math.hypot(dx, dy) / 14);
        for (let step = 1; step < steps; step++) {
          const x = x1 + dx * step / steps, y = y1 + dy * step / steps;
          if (blockedByWall(x, y, 3) || crateAt(x, y, 3) >= 0) return null;
          const index = windowAt(x, y, 3); if (index >= 0) return windows[index];
        }
        return null;
      }

      function firePracticeBot(bot, config, targetX, targetY) {
        if (bullets.length >= MAX_BULLETS) return;
        if (bot.ammo <= 0) { bot.weapon = 'pulse'; bot.ammo = Infinity; } const weapon = WEAPONS[bot.weapon] || WEAPONS.pulse;
        const baseAngle = Math.atan2((targetY ?? player.y) - bot.y, (targetX ?? player.x) - bot.x), rounds = weapon.burst || 1;
        for (let round = 0; round < rounds; round++) for (let pellet = 0; pellet < weapon.pellets && bullets.length < MAX_BULLETS; pellet++) {
          const angle = baseAngle + (Math.random() - .5) * (config.aimError + weapon.spread);
          const x = bot.x + Math.cos(angle) * 24, y = bot.y + Math.sin(angle) * 24;
          bullets.push({ x, y, vx: Math.cos(angle) * weapon.speed, vy: Math.sin(angle) * weapon.speed, life: weapon.life, r: weapon.radius, damage: DUEL_DAMAGE[bot.weapon], splash: weapon.splash || 0, color: weapon.color, owner: 1, weapon: bot.weapon });
        }
        if (Number.isFinite(bot.ammo)) bot.ammo = Math.max(0, bot.ammo - rounds); bot.angle = baseAngle; bot.fireTimer = weapon.cooldown / config.fireRate + config.reaction * .18;
      }

      function updatePracticeBot(dt) {
        const bot = multiplayer.remote, config = BOT_DIFFICULTY[practice.difficulty]; if (!bot) return;
        bot.fireTimer -= dt; practice.decisionTimer -= dt; practice.coverTimer -= dt; practice.glassRetry -= dt;
        if (practice.windowTarget && windows.indexOf(practice.windowTarget) < 0) { practice.windowTarget = null; practice.decisionTimer = 0; }
        if (practice.goal) {
          const source = practice.goalKind === 'heal' ? heals : pickups;
          if (source.indexOf(practice.goal.item) < 0) { practice.goal = null; practice.goalKind = ''; practice.decisionTimer = 0; }
        }
        if (practice.decisionTimer <= 0) {
          practice.decisionCount++;
          const pressureScale = measuredFps < 45 ? 2 : measuredFps < 52 ? 1.45 : 1;
          practice.decisionTimer = Math.max(.08, config.reaction * pressureScale);
          const heal = bot.health / DUEL_MAX_HEALTH <= config.healAt ? nearestBotItem(heals, bot) : null;
          const weaponPickup = heal ? null : nearestBotItem(pickups, bot);
          practice.goal = heal || (weaponPickup && (bot.weapon === 'pulse' || weaponPickup.distance <= config.pickupSense * .55) ? weaponPickup : null);
          practice.goalKind = heal ? 'heal' : practice.goal ? 'weapon' : '';
          practice.canSee = clearShot(bot.x, bot.y, player.x, player.y);
          if (!practice.canSee && !practice.goal && !practice.windowTarget && practice.glassRetry <= 0) {
            const pane = firstWindowBetween(bot.x, bot.y, player.x, player.y); practice.glassRetry = 1.4;
            if (pane && Math.random() < config.breakGlass) practice.windowTarget = pane;
          }
          if (config.cover && !practice.goal && !practice.windowTarget && !practice.target) practice.target = chooseBotCover(bot);
        }

        let mayShoot = false, shotX = player.x, shotY = player.y;
        if (practice.windowTarget) {
          shotX = practice.windowTarget.x + practice.windowTarget.w / 2; shotY = practice.windowTarget.y + practice.windowTarget.h / 2; mayShoot = true;
          if (Math.hypot(shotX - bot.x, shotY - bot.y) > 430) { steerEnemy(bot, false); moveCircle(bot, bot.pathX * config.speed * dt, bot.pathY * config.speed * dt); }
        } else if (practice.goal) {
          const item = practice.goal.item, distance = moveBotToward(bot, item.x, item.y, config.speed, dt);
          if (distance < bot.r + item.r + 4) {
            const source = practice.goalKind === 'heal' ? heals : pickups, index = source.indexOf(item);
            if (index >= 0 && practice.goalKind === 'heal') { bot.health = Math.min(DUEL_MAX_HEALTH, bot.health + item.amount); source.splice(index, 1); }
            else if (index >= 0) { bot.weapon = item.type; bot.ammo = WEAPONS[bot.weapon].ammo; source.splice(index, 1); }
            practice.goal = null; practice.goalKind = ''; practice.decisionTimer = 0;
          }
          mayShoot = (practice.difficulty === 'veteran' || practice.difficulty === 'nightmare') && practice.canSee;
        } else if (config.cover) {
          if (practice.coverTimer <= 0) { practice.peeking = !practice.peeking; practice.coverTimer = practice.peeking ? .62 : 1.05; }
          if (practice.target) {
            const side = bot.orbit || 1, peek = 58;
            const tx = practice.target.x + (practice.peeking ? -practice.target.ny * side * peek : 0), ty = practice.target.y + (practice.peeking ? practice.target.nx * side * peek : 0);
            moveBotToward(bot, tx, ty, config.speed, dt); mayShoot = practice.peeking && practice.canSee;
          }
        } else {
          const distance = Math.hypot(player.x - bot.x, player.y - bot.y), preferred = bot.weapon === 'shotgun' ? 150 : bot.weapon === 'rail' ? 360 : 255;
          if (distance > preferred + 35) { steerEnemy(bot, false); moveCircle(bot, bot.pathX * config.speed * dt, bot.pathY * config.speed * dt); }
          else if (distance < preferred - 55) moveBotToward(bot, bot.x - (player.x - bot.x), bot.y - (player.y - bot.y), config.speed, dt);
          else moveBotToward(bot, bot.x - (player.y - bot.y) * (bot.orbit || 1), bot.y + (player.x - bot.x) * (bot.orbit || 1), config.speed * .55, dt);
          mayShoot = practice.canSee;
        }
        const aimAngle = Math.atan2(shotY - bot.y, shotX - bot.x); bot.angle += Math.atan2(Math.sin(aimAngle - bot.angle), Math.cos(aimAngle - bot.angle)) * Math.min(1, dt / config.reaction);
        if (mayShoot && bot.fireTimer <= 0) firePracticeBot(bot, config, shotX, shotY);
      }

      function showMultiplayerChat(socket) {
        activeChatSocket = socket; chatLog.textContent = ''; chatInput.value = ''; multiplayerChat.classList.remove('collapsed'); document.querySelector('#chatToggle').textContent = '−'; multiplayerChat.hidden = false;
      }

      function hideMultiplayerChat(socket) {
        if (socket && activeChatSocket !== socket) return;
        activeChatSocket = null; multiplayerChat.hidden = true; chatInput.value = ''; chatLog.textContent = '';
      }

      function appendChatMessage(message) {
        if (!message || typeof message.text !== 'string') return;
        const line = document.createElement('p'), name = document.createElement('b'); line.className = 'chat-message'; name.textContent = (message.name || 'PLAYER') + ': ';
        line.append(name, document.createTextNode(message.text)); chatLog.appendChild(line);
        while (chatLog.children.length > 40) chatLog.firstElementChild.remove(); chatLog.scrollTop = chatLog.scrollHeight;
      }

      function handleDuelMessage(event) {
        let message; try { message = JSON.parse(event.data); } catch { return; }
        if (message.type === 'chat') { appendChatMessage(message); return; }
        if (message.type === 'welcome') { multiplayer.id = message.id; multiplayer.room = message.room; document.querySelector('#duelStatus').textContent = 'ROOM ' + message.room + ' // WAITING FOR OPPONENT…'; }
        else if (message.type === 'lobby') { document.querySelector('#duelStatus').textContent = message.players.filter(Boolean).length < 2 ? 'ROOM READY // WAITING FOR OPPONENT…' : 'OPPONENT FOUND // STARTING…'; }
        else if (message.type === 'match_start') beginDuel(message);
        else if (message.type === 'state' && message.id !== multiplayer.id && multiplayer.remote) {
          multiplayer.remote.targetX = message.x * W; multiplayer.remote.targetY = message.y * H; multiplayer.remote.angle = message.angle; multiplayer.remote.weapon = WEAPONS[message.weapon] ? message.weapon : 'pulse'; multiplayer.remote.armed = message.armed;
        } else if (message.type === 'shot' && message.id !== multiplayer.id && gameMode === 'multiplayer') {
          const weapon = WEAPONS[message.weapon] || WEAPONS.pulse, angle = message.angle, x = message.x * W, y = message.y * H;
          bullets.push({ x, y, vx: Math.cos(angle) * weapon.speed, vy: Math.sin(angle) * weapon.speed, life: weapon.life, r: weapon.radius, damage: DUEL_DAMAGE[message.weapon] || DUEL_DAMAGE.pulse, splash: 0, color: weapon.color, owner: message.id, weapon: message.weapon });
        } else if (message.type === 'dash' && message.id !== multiplayer.id && gameMode === 'multiplayer') {
          remoteDashEffect(message.x * W, message.y * H, message.angle);
        } else if (message.type === 'health' && gameMode === 'multiplayer') {
          player.health = message.health[multiplayer.id]; if (multiplayer.remote) multiplayer.remote.health = message.health[1 - multiplayer.id]; lastHudHealth = -1; updateHud();
          if (message.maxHealth && multiplayer.remote) { player.maxHealth = message.maxHealth[multiplayer.id]; multiplayer.remote.maxHealth = message.maxHealth[1 - multiplayer.id]; }
        } else if (message.type === 'window_broken' && gameMode === 'multiplayer') {
          const index = windows.findIndex(pane => pane.duelId === message.window); if (index >= 0) damageWindow(index, windows[index].maxHp);
        } else if (message.type === 'item_collected' && gameMode === 'multiplayer') {
          const list = message.kind === 'heal' ? heals : pickups, index = list.findIndex(item => item.duelId === message.item), item = index >= 0 ? list[index] : null;
          if (item) {
            if (message.kind === 'weapon' && message.player === multiplayer.id) equipWeaponPickup(item);
            else burst(item.x, item.y, message.kind === 'heal' ? '#ff738b' : WEAPONS[item.type].color, message.kind === 'heal' ? 18 : 12);
            removeAt(list, index); updateHud();
          }
        } else if (message.type === 'item_rejected' && gameMode === 'multiplayer') {
          const item = [...heals, ...pickups].find(entry => entry.duelId === message.item); if (item) item.pending = false;
        } else if (message.type === 'round_reset') resetDuelRound(message);
        else if (message.type === 'match_over') {
          running = false; cheatTerminal.hidden = true; multiplayer.scores = message.scores; updateDuelScore(); duelResult.hidden = false;
          const won = message.winner === multiplayer.id; document.querySelector('#duelResultTitle').textContent = won ? 'VICTORY' : 'DEFEAT';
          document.querySelector('#duelResultText').textContent = multiplayer.names[message.winner] + ' WON ' + message.scores[message.winner] + '–' + message.scores[1 - message.winner] + '.';
        } else if (message.type === 'opponent_left') {
          running = false; cheatTerminal.hidden = true; duelScore.hidden = true; multiplayerLobby.hidden = false; document.querySelector('#duelStatus').textContent = 'OPPONENT DISCONNECTED. RETURN TO MODES OR CREATE A NEW ROOM.';
        }
      }

      function bombPlayerById(id) { return bomb.players.find(entry => entry?.id === id); }

      function setBombPlayerPosition(id, x, y) {
        const entry = bombPlayerById(id); if (entry) entry.x = entry.targetX = x;
        if (entry) entry.y = entry.targetY = y;
        if (id === bomb.id) { player.x = x * W; player.y = y * H; }
      }

      function updateBombRoster(players) {
        bomb.players = players.filter(Boolean).map(entry => {
          const existing = bombPlayerById(entry.id); return { ...entry, x: existing?.x ?? .5, y: existing?.y ?? .5, targetX: existing?.targetX ?? .5, targetY: existing?.targetY ?? .5, angle: existing?.angle || 0 };
        });
        document.querySelector('#bombRoster').textContent = bomb.players.map(entry => (entry.alive ? '● ' : '× ') + entry.name).join('  //  ') || 'NO PLAYERS CONNECTED.';
      }

      function bombSpawn(id) {
        const points = [[.16,.22],[.84,.22],[.16,.78],[.84,.78],[.5,.5]], point = points[id] || points[4];
        const cell = nearestWalkable(navIndex(point[0] * W, point[1] * H)); return { x: (cell % navCols + .5) * NAV, y: (Math.floor(cell / navCols) + .5) * NAV };
      }

      function buildBombArena(seed) {
        multiplayer.id = bomb.id; buildDuelArena(seed); pickups = []; heals = []; multiplayer.remote = null; bullets = []; enemyBullets = []; bomb.snowballs = []; bomb.powerups = []; bomb.snowballReadyAt = 0;
        for (let i = 0; i < windows.length; i++) windows[i].bombId = i;
        const local = bombSpawn(bomb.id); Object.assign(player, { x: local.x, y: local.y, health: 100, maxHealth: 100, armed: false, weapon: 'pulse', ammo: 0, invuln: 0, fireTimer: 0 });
        for (const entry of bomb.players) { const spawn = bombSpawn(entry.id); entry.x = entry.targetX = spawn.x / W; entry.y = entry.targetY = spawn.y / H; entry.angle = 0; }
        let state = (seed ^ 0xa511e9b3) >>> 0; const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
        const used = [];
        const types = ['invisibility', 'speed', 'invisibility', 'speed', 'swap'];
        for (let id = 0; id < types.length; id++) for (let attempt = 0; attempt < 140; attempt++) {
          const cell = Math.floor(random() * walkable.length); if (!walkable[cell]) continue;
          const x = (cell % navCols + .5) * NAV, y = (Math.floor(cell / navCols) + .5) * NAV;
          if (blockedAt(x, y, 18) || nearDoor(x, y, 55) || used.some(spot => (spot.x - x) ** 2 + (spot.y - y) ** 2 < 120 * 120)) continue;
          used.push({ x, y }); bomb.powerups.push({ id, x, y, r: 15, type: types[id], spin: random() * Math.PI * 2, pending: false }); break;
        }
        bomb.alive = bombPlayerById(bomb.id)?.alive !== false; buildGrid();
      }

      function updateBombHud() {
        const now = Date.now(); let label = 'WAITING FOR BOMB…', detail = '';
        if (bomb.holder >= 0) { const remaining = Math.max(0, (bomb.endAt - now) / 1000); label = 'BOMB // ' + remaining.toFixed(1); detail = bomb.holder === bomb.id ? 'YOU HAVE THE BOMB — CLICK NEAR A PLAYER TO PASS' : (bombPlayerById(bomb.holder)?.name || 'PLAYER') + ' HAS THE BOMB'; }
        else if (bomb.cooldownEnd > now) { label = 'NEXT BOMB // ' + Math.max(0, (bomb.cooldownEnd - now) / 1000).toFixed(1); detail = 'RESELECTION COOLDOWN'; }
        const self = bombPlayerById(bomb.id), slowed = self?.slowUntil > now, cloaked = self?.invisibleUntil > now, boosted = self?.speedUntil > now;
        document.querySelector('#bombTimer').textContent = label; document.querySelector('#bombStatus').textContent = bomb.alive ? detail + (slowed ? ' // SLOWED' : '') + (cloaked ? ' // CLOAKED' : '') + (boosted ? ' // 1.5× SPEED' : '') : 'ELIMINATED // SPECTATING';
        const dashRemaining = Math.max(0, player.dashCooldown), snowRemaining = Math.max(0, (bomb.snowballReadyAt - now) / 1000), holder = bomb.holder === bomb.id;
        document.querySelector('#bombDashText').textContent = dashRemaining > 0 ? dashRemaining.toFixed(1) + 's' : 'READY'; document.querySelector('#bombDashBar').style.width = Math.max(0, (15 - dashRemaining) / 15 * 100) + '%';
        document.querySelector('#bombSnowballText').textContent = holder ? 'BOMB HOLDER' : snowRemaining > 0 ? snowRemaining.toFixed(1) + 's' : 'READY'; document.querySelector('#bombSnowballBar').style.width = holder ? '0%' : Math.max(0, (12 - snowRemaining) / 12 * 100) + '%';
      }

      function beginBombMatch(message) {
        cancelAnimationFrame(rafId); clearCheats(); gameMode = 'bomb'; bomb.seed = message.seed; updateBombRoster(message.players); buildBombArena(message.seed);
        multiplayerMenu.hidden = bombLobby.hidden = startScreen.hidden = duelResult.hidden = true; duelScore.hidden = true; bombHud.hidden = bombAbilities.hidden = false; hud.hidden = true; mobileControls.hidden = false;
        running = true; paused = false; last = performance.now(); rafId = requestAnimationFrame(loop);
      }

      function handleBombMessage(event) {
        let message; try { message = JSON.parse(event.data); } catch { return; }
        if (message.type === 'chat') { appendChatMessage(message); return; }
        if (message.type === 'bomb_welcome') { bomb.id = message.id; bomb.host = message.host; document.querySelector('#bombStart').hidden = !bomb.host; document.querySelector('#bombLobbyStatus').textContent = 'ROOM ' + message.room + ' // WAITING FOR PLAYERS…'; }
        else if (message.type === 'bomb_lobby') { updateBombRoster(message.players); bomb.host = message.host === bomb.id; document.querySelector('#bombStart').hidden = !bomb.host; }
        else if (message.type === 'bomb_match_start') beginBombMatch(message);
        else if (message.type === 'bomb_state' && message.id !== bomb.id) { const entry = bombPlayerById(message.id); if (entry) { entry.targetX = message.x; entry.targetY = message.y; entry.angle = message.angle; } }
        else if (message.type === 'bomb_dash' && message.id !== bomb.id) remoteDashEffect(message.x * W, message.y * H, message.angle);
        else if (message.type === 'bomb_snowball') {
          const speed = 520, x = message.x * W, y = message.y * H; bomb.snowballs.push({ id: message.id, from: message.from, target: message.target, x, y, vx: Math.cos(message.angle) * speed, vy: Math.sin(message.angle) * speed, life: 2.2 });
          if (message.from === bomb.id) bomb.snowballReadyAt = message.readyAt;
        } else if (message.type === 'bomb_snowball_hit') {
          const target = bombPlayerById(message.target); if (target) target.slowUntil = message.slowUntil; bomb.snowballs = bomb.snowballs.filter(shot => shot.id !== message.id);
          if (target) burst(target.x * W, target.y * H, '#dff8ff', 8);
        } else if (message.type === 'bomb_window_broken') {
          bomb.snowballs = bomb.snowballs.filter(shot => shot.id !== message.id);
          const index = windows.findIndex(pane => pane.bombId === Number(message.window)); if (index >= 0) damageWindow(index, windows[index].maxHp);
        } else if (message.type === 'bomb_powerup') {
          const index = bomb.powerups.findIndex(powerup => powerup.id === message.powerup), powerup = index >= 0 ? bomb.powerups[index] : null;
          const color = message.kind === 'speed' ? '#ffe45c' : message.kind === 'swap' ? '#54e6ff' : '#b56cff';
          if (powerup) { burst(powerup.x, powerup.y, color, lowPower ? 7 : 12); removeAt(bomb.powerups, index); }
          if (message.kind === 'swap') {
            setBombPlayerPosition(message.player, message.playerX, message.playerY); setBombPlayerPosition(message.target, message.targetX, message.targetY);
            burst(message.playerX * W, message.playerY * H, color, lowPower ? 6 : 10); burst(message.targetX * W, message.targetY * H, color, lowPower ? 6 : 10);
          } else {
            const target = bombPlayerById(message.player); if (target) target[message.kind === 'speed' ? 'speedUntil' : 'invisibleUntil'] = message.until;
          }
        }
        else if (message.type === 'bomb_assigned') { bomb.holder = message.holder; bomb.endAt = message.endAt; bomb.cooldownEnd = 0; }
        else if (message.type === 'bomb_passed') { const from = bombPlayerById(message.from), to = bombPlayerById(message.holder); if (from && to) bombPassEffect(from.x * W, from.y * H, to.x * W, to.y * H); bomb.holder = message.holder; bomb.endAt = message.endAt; bomb.cooldownEnd = 0; }
        else if (message.type === 'bomb_exploded') { updateBombRoster(message.players); const eliminated = bombPlayerById(message.eliminated); if (eliminated) bombExplosionEffect(eliminated.x * W, eliminated.y * H); bomb.holder = -1; bomb.alive = bombPlayerById(bomb.id)?.alive !== false; }
        else if (message.type === 'bomb_cooldown') { updateBombRoster(message.players); bomb.holder = -1; bomb.cooldownEnd = message.endAt; }
        else if (message.type === 'bomb_game_over') {
          updateBombRoster(message.players); running = false; bombHud.hidden = bombAbilities.hidden = true; duelResult.hidden = false;
          const winner = bombPlayerById(message.winner); document.querySelector('#duelResultTitle').textContent = message.winner === bomb.id ? 'VICTORY' : 'ELIMINATED'; document.querySelector('#duelResultText').textContent = (winner?.name || 'NO ONE') + ' IS THE LAST PLAYER STANDING.';
        }
      }

      function connectBomb(createRoom) {
        const roomInput = document.querySelector('#bombRoom'); if (createRoom && !roomInput.value.trim()) roomInput.value = Math.random().toString(36).slice(2, 7).toUpperCase();
        const room = roomInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), name = document.querySelector('#bombName').value.trim() || 'PLAYER';
        if (!room) { document.querySelector('#bombLobbyStatus').textContent = 'ENTER A ROOM CODE FIRST.'; return; }
        if (bomb.socket) bomb.socket.close(); const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
        bomb.socket = new WebSocket(protocol + '//' + location.host + '/multiplayer?mode=bomb&room=' + encodeURIComponent(room) + '&name=' + encodeURIComponent(name)); const socket = bomb.socket;
        showMultiplayerChat(socket);
        socket.addEventListener('message', handleBombMessage); socket.addEventListener('error', () => { document.querySelector('#bombLobbyStatus').textContent = 'CONNECTION FAILED OR ROOM UNAVAILABLE.'; });
        socket.addEventListener('close', () => hideMultiplayerChat(socket));
      }

      function leaveBomb() {
        cancelAnimationFrame(rafId); running = false; if (bomb.socket) bomb.socket.close(); hideMultiplayerChat(); bomb.socket = null; bombHud.hidden = bombAbilities.hidden = bombLobby.hidden = duelResult.hidden = true; mobileControls.hidden = false; hud.hidden = false; gameMode = 'survivor'; reset(); startScreen.hidden = false; draw();
      }

      function backToMultiplayerMenu() {
        if (multiplayer.socket) multiplayer.socket.close(); if (bomb.socket) bomb.socket.close(); multiplayer.socket = bomb.socket = null;
        if (infection.socket) infection.socket.close(); infection.socket = null;
        hideMultiplayerChat();
        multiplayerLobby.hidden = bombLobby.hidden = infectionLobby.hidden = true; multiplayerMenu.hidden = false;
      }

      function infectionPlayer(id) { return infection.players.find(entry => entry?.id === id); }

      function safeInfectionPoint(x, y) {
        if (!blockedAt(x, y, 18)) return { x, y }; const ww = infection.worldW, wh = infection.worldH;
        for (let radius = 40; radius <= 320; radius += 40) for (let step = 0; step < 12; step++) { const angle = step / 12 * Math.PI * 2, px = Math.max(50, Math.min(ww - 50, x + Math.cos(angle) * radius)), py = Math.max(50, Math.min(wh - 50, y + Math.sin(angle) * radius)); if (!blockedAt(px, py, 18)) return { x: px, y: py }; }
        return { x: ww / 2, y: wh / 2 };
      }

      function buildInfectionArena(seed) {
        infection.worldW = W * 2; infection.worldH = H * 2; let state = seed >>> 0;
        const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
        bullets = []; enemyBullets = []; enemies = []; particles = []; rings = []; pickups = []; heals = []; crates = []; windows = []; doors = []; walls = []; infection.powerups = []; pendingNovaBlasts = []; novaBlastsThisFrame = 0;
        const t = 28, ww = infection.worldW, wh = infection.worldH;
        addWall(0, 0, ww, t, true); addWall(0, wh - t, ww, t, true); addWall(0, t, t, wh - t * 2, true); addWall(ww - t, t, t, wh - t * 2, true);
        const spawnPoints = [[.18,.2],[.82,.2],[.18,.8],[.82,.8],[.5,.5]];
        const powerupSlots = [[.5,.22],[.22,.55],[.78,.45],[.5,.82],[.12,.5]], types = ['nightvision','teleport','nightvision','teleport','invisibility'];
        const cabins = [[.28,.34],[.72,.66]];
        for (let cabinId = 0; cabinId < cabins.length; cabinId++) {
          const cx = cabins[cabinId][0] * ww, cy = cabins[cabinId][1] * wh, cw = Math.min(330, ww * .25), ch = Math.min(240, wh * .28), x = cx - cw / 2, y = cy - ch / 2, thick = 18, door = 70, glass = 50;
          const topDoor = x + cw * .32, bottomDoor = x + cw * .68;
          walls.push({ x, y, w: topDoor - door / 2 - x, h: thick, wood: true, cabin: cabinId }, { x: topDoor + door / 2, y, w: x + cw - topDoor - door / 2, h: thick, wood: true, cabin: cabinId });
          walls.push({ x, y: y + ch - thick, w: bottomDoor - door / 2 - x, h: thick, wood: true, cabin: cabinId }, { x: bottomDoor + door / 2, y: y + ch - thick, w: x + cw - bottomDoor - door / 2, h: thick, wood: true, cabin: cabinId });
          doors.push({ x: topDoor - door / 2, y, w: door, h: thick, cabinEntrance: true }, { x: bottomDoor - door / 2, y: y + ch - thick, w: door, h: thick, cabinEntrance: true });
          walls.push({ x, y, w: thick, h: (ch - glass) / 2, wood: true, cabin: cabinId }, { x, y: y + (ch + glass) / 2, w: thick, h: (ch - glass) / 2, wood: true, cabin: cabinId });
          walls.push({ x: x + cw - thick, y, w: thick, h: (ch - glass) / 2, wood: true, cabin: cabinId }, { x: x + cw - thick, y: y + (ch + glass) / 2, w: thick, h: (ch - glass) / 2, wood: true, cabin: cabinId });
          windows.push({ x: x + 5, y: cy - glass / 2, w: 8, h: glass, hp: 1, maxHp: 1, cabin: true }, { x: x + cw - 13, y: cy - glass / 2, w: 8, h: glass, hp: 1, maxHp: 1, cabin: true });
        }
        for (let i = 0; i < windows.length; i++) windows[i].infectionId = i;
        for (let i = 0; i < (lowPower ? 8 : 12); i++) {
          const vertical = random() < .5, length = 110 + random() * 130, x = 100 + random() * (ww - 200), y = 100 + random() * (wh - 200);
          const wall = vertical ? { x: x - 10, y: y - length / 2, w: 20, h: length, wood: true } : { x: x - length / 2, y: y - 10, w: length, h: 20, wood: true };
          const cx = wall.x + wall.w / 2, cy = wall.y + wall.h / 2; if (spawnPoints.some(point => Math.hypot(point[0] * ww - cx, point[1] * wh - cy) < 125) || powerupSlots.some(point => Math.hypot(point[0] * ww - cx, point[1] * wh - cy) < 90) || cabins.some(cabin => Math.abs(cx - cabin[0] * ww) < 245 && Math.abs(cy - cabin[1] * wh) < 190)) continue; walls.push(wall);
        }
        for (let i = 0; i < (lowPower ? 24 : 36); i++) {
          const x = 90 + random() * (ww - 180), y = 90 + random() * (wh - 180), size = 42 + random() * 22;
          if (spawnPoints.some(point => Math.hypot(point[0] * ww - x, point[1] * wh - y) < 100) || powerupSlots.some(point => Math.hypot(point[0] * ww - x, point[1] * wh - y) < 75) || blockedByWall(x, y, size / 2 + 12) || cabins.some(cabin => Math.abs(x - cabin[0] * ww) < 205 && Math.abs(y - cabin[1] * wh) < 155)) continue;
          crates.push({ x: x - size / 2, y: y - size / 2, w: size, h: size, hp: 999, maxHp: 999, tree: true, variant: Math.floor(random() * 3) });
        }
        for (const entry of infection.players) { const safe = safeInfectionPoint(entry.x * ww, entry.y * wh); entry.x = entry.targetX = safe.x / ww; entry.y = entry.targetY = safe.y / wh; }
        for (let id = 0; id < powerupSlots.length; id++) { const safe = safeInfectionPoint(powerupSlots[id][0] * ww, powerupSlots[id][1] * wh); infection.powerups.push({ id, x: safe.x, y: safe.y, r: 15, type: types[id], spin: id * 1.7, pending: false }); }
        exitDoor = { x: ww + 200, y: wh / 2, w: 1, h: 1 };
        const self = infectionPlayer(infection.id), sx = (self?.x ?? .5) * ww, sy = (self?.y ?? .5) * wh;
        Object.assign(player, { x: sx, y: sy, speed: self?.infected ? 350 : 280, health: 100, maxHealth: 100, armed: !self?.infected, weapon: 'pulse', ammo: Infinity, fireTimer: 0, dashCooldown: 0, dashTime: 0 });
        infection.cameraX = Math.max(0, Math.min(ww - W, player.x - W / 2)); infection.cameraY = Math.max(0, Math.min(wh - H, player.y - H / 2));
        sectorEl.textContent = 'INFECTION // FOREST'; updateHud();
      }

      function updateInfectionRoster(players) {
        infection.players = players.filter(Boolean).map(entry => { const old = infectionPlayer(entry.id); return { ...entry, x: entry.x ?? old?.x ?? .5, y: entry.y ?? old?.y ?? .5, targetX: entry.x ?? old?.targetX ?? .5, targetY: entry.y ?? old?.targetY ?? .5, angle: old?.angle || 0, contactAt: old?.contactAt || 0 }; });
        document.querySelector('#infectionRoster').textContent = infection.players.map(entry => (entry.infected ? '◆ ' : '● ') + entry.name).join('  //  ') || 'NO PLAYERS CONNECTED.';
      }

      function beginInfection(message) {
        cancelAnimationFrame(rafId); clearCheats(); gameMode = 'infection'; infection.seed = message.seed; infection.endAt = message.endAt; infection.releaseAt = message.releaseAt; updateInfectionRoster(message.players); buildInfectionArena(message.seed);
        multiplayerMenu.hidden = infectionLobby.hidden = startScreen.hidden = duelResult.hidden = true; duelScore.hidden = bombHud.hidden = bombAbilities.hidden = nightvisionHud.hidden = true; infectionHud.hidden = false; hud.hidden = false; hud.style.paddingTop = '70px'; mobileControls.hidden = false;
        running = true; paused = false; last = performance.now(); rafId = requestAnimationFrame(loop);
      }

      function handleInfectionMessage(event) {
        let message; try { message = JSON.parse(event.data); } catch { return; }
        if (message.type === 'chat') { appendChatMessage(message); return; }
        if (message.type === 'infection_welcome') { infection.id = message.id; infection.host = message.host; document.querySelector('#infectionStart').hidden = !infection.host; document.querySelector('#infectionLobbyStatus').textContent = 'ROOM ' + message.room + ' // WAITING FOR PLAYERS…'; }
        else if (message.type === 'infection_lobby') { updateInfectionRoster(message.players); infection.host = message.host === infection.id; document.querySelector('#infectionStart').hidden = !infection.host; }
        else if (message.type === 'infection_start') beginInfection(message);
        else if (message.type === 'infection_state' && message.id !== infection.id) { const entry = infectionPlayer(message.id); if (entry) { entry.targetX = message.x; entry.targetY = message.y; entry.angle = message.angle; } }
        else if (message.type === 'infection_shot' && message.id !== infection.id) { const x = message.x * infection.worldW, y = message.y * infection.worldH, a = message.angle; bullets.push({ x, y, vx: Math.cos(a) * 650, vy: Math.sin(a) * 650, life: .9, r: 3, damage: 1, color: '#c8ff45', owner: message.id, weapon: 'pulse' }); }
        else if (message.type === 'infection_window_broken') { const index = windows.findIndex(pane => pane.infectionId === message.window); if (index >= 0) damageWindow(index, 1); }
        else if (message.type === 'infection_respawn') { updateInfectionRoster(message.players); const safe = safeInfectionPoint(message.x * infection.worldW, message.y * infection.worldH), entry = infectionPlayer(message.id); if (entry) { entry.x = entry.targetX = safe.x / infection.worldW; entry.y = entry.targetY = safe.y / infection.worldH; } if (message.id === infection.id) { player.x = safe.x; player.y = safe.y; burst(player.x, player.y, '#63ff72', 14); } }
        else if (message.type === 'infection_powerup') { const index = infection.powerups.findIndex(powerup => powerup.id === message.powerup), powerup = index >= 0 ? infection.powerups[index] : null, effectColor = message.kind === 'nightvision' ? '#63ff72' : message.kind === 'invisibility' ? '#b56cff' : '#54e6ff'; if (powerup) { burst(powerup.x, powerup.y, effectColor, 12); removeAt(infection.powerups, index); } updateInfectionRoster(message.players); if (message.kind === 'teleport') { const moved = [[message.player, message.playerX, message.playerY], [message.target, message.targetX, message.targetY]]; for (const [id, x, y] of moved) { const safe = safeInfectionPoint(x * infection.worldW, y * infection.worldH), entry = infectionPlayer(id); if (entry) { entry.x = entry.targetX = safe.x / infection.worldW; entry.y = entry.targetY = safe.y / infection.worldH; } if (id === infection.id) { player.x = safe.x; player.y = safe.y; } burst(safe.x, safe.y, '#54e6ff', 9); } } }
        else if (message.type === 'infection_convert') { const old = infectionPlayer(message.target); if (old) { burst(old.x * infection.worldW, old.y * infection.worldH, '#63ff72', lowPower ? 9 : 16); if (rings.length < 20) rings.push({ x: old.x * infection.worldW, y: old.y * infection.worldH, r: 8, life: .42, maxLife: .42, speed: 190, color: '#63ff72' }); } updateInfectionRoster(message.players); const self = infectionPlayer(infection.id); player.armed = !self?.infected; player.speed = self?.infected ? 350 : 280; }
        else if (message.type === 'infection_end') { updateInfectionRoster(message.players); running = false; infectionHud.hidden = nightvisionHud.hidden = true; duelResult.hidden = false; document.querySelector('#duelResultTitle').textContent = message.winner === 'survivors' ? 'SURVIVORS WIN' : 'INFECTION WINS'; document.querySelector('#duelResultText').textContent = message.winner === 'survivors' ? 'THE FOREST HELD FOR FIVE MINUTES.' : 'NO SURVIVORS REMAIN.'; }
      }

      function connectInfection(createRoom) {
        const input = document.querySelector('#infectionRoom'); if (createRoom && !input.value.trim()) input.value = Math.random().toString(36).slice(2, 7).toUpperCase();
        const room = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), name = document.querySelector('#infectionName').value.trim() || 'PLAYER'; if (!room) return;
        if (infection.socket) infection.socket.close(); const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'; infection.socket = new WebSocket(protocol + '//' + location.host + '/multiplayer?mode=infection&room=' + encodeURIComponent(room) + '&name=' + encodeURIComponent(name)); const socket = infection.socket;
        showMultiplayerChat(socket);
        socket.addEventListener('message', handleInfectionMessage); socket.addEventListener('error', () => document.querySelector('#infectionLobbyStatus').textContent = 'CONNECTION FAILED OR ROOM UNAVAILABLE.');
        socket.addEventListener('close', () => hideMultiplayerChat(socket));
      }

      function leaveInfection() { cancelAnimationFrame(rafId); running = false; infection.socket?.close(); hideMultiplayerChat(); infection.socket = null; infectionHud.hidden = nightvisionHud.hidden = infectionLobby.hidden = duelResult.hidden = true; hud.style.paddingTop = ''; gameMode = 'survivor'; reset(); startScreen.hidden = false; draw(); }

      function attemptBombPass() {
        if (!bomb.alive || player.fireTimer > 0) return; player.fireTimer = .42;
        if (bomb.holder === bomb.id) {
          let target = null, best = 58;
          for (const entry of bomb.players) if (entry.id !== bomb.id && entry.alive) { const dx = entry.x * W - player.x, dy = entry.y * H - player.y, distance = Math.hypot(dx, dy), facing = Math.cos(player.angle) * dx + Math.sin(player.angle) * dy; if (distance < best && facing > 0) { best = distance; target = entry; } }
          if (target) { burst(target.x * W, target.y * H, '#ffb84f', 5); bomb.socket?.send(JSON.stringify({ type: 'bomb_pass', target: target.id })); }
        } else if (bomb.holder >= 0 && Date.now() >= bomb.snowballReadyAt) bomb.socket?.send(JSON.stringify({ type: 'bomb_snowball', angle: player.angle }));
      }

      function updateBombSnowballs(dt) {
        for (let i = bomb.snowballs.length - 1; i >= 0; i--) {
          const shot = bomb.snowballs[i], oldX = shot.x, oldY = shot.y; shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.life -= dt;
          let pane = windowAt(shot.x, shot.y, 5); if (pane < 0) pane = windowAt((oldX + shot.x) * .5, (oldY + shot.y) * .5, 5);
          if (pane >= 0) { if (shot.from === bomb.id) bomb.socket?.send(JSON.stringify({ type: 'bomb_snowball_window', id: shot.id, window: windows[pane].bombId })); removeAt(bomb.snowballs, i); continue; }
          if (shot.life <= 0 || blockedAt(shot.x, shot.y, 5) || blockedAt((oldX + shot.x) * .5, (oldY + shot.y) * .5, 5)) { removeAt(bomb.snowballs, i); continue; }
          const targetEntry = bombPlayerById(shot.target); if (!targetEntry?.alive) { removeAt(bomb.snowballs, i); continue; }
          const tx = shot.target === bomb.id ? player.x : targetEntry.x * W, ty = shot.target === bomb.id ? player.y : targetEntry.y * H;
          const dx = shot.x - tx, dy = shot.y - ty, mx = (oldX + shot.x) * .5 - tx, my = (oldY + shot.y) * .5 - ty;
          if (Math.min(dx * dx + dy * dy, mx * mx + my * my) < 20 * 20) { if (shot.from === bomb.id) bomb.socket?.send(JSON.stringify({ type: 'bomb_snowball_hit', id: shot.id })); removeAt(bomb.snowballs, i); }
        }
      }

      function connectDuel(createRoom) {
        const roomInput = document.querySelector('#duelRoom');
        if (createRoom && !roomInput.value.trim()) roomInput.value = Math.random().toString(36).slice(2, 7).toUpperCase();
        const room = roomInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), name = document.querySelector('#duelName').value.trim() || 'PLAYER';
        if (!room) { document.querySelector('#duelStatus').textContent = 'ENTER A ROOM CODE FIRST.'; return; }
        if (multiplayer.socket) multiplayer.socket.close();
        const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
        const socket = new WebSocket(protocol + '//' + location.host + '/multiplayer?room=' + encodeURIComponent(room) + '&name=' + encodeURIComponent(name));
        multiplayer.socket = socket; document.querySelector('#duelStatus').textContent = 'CONNECTING TO ROOM ' + room + '…';
        showMultiplayerChat(socket);
        socket.addEventListener('message', handleDuelMessage);
        socket.addEventListener('error', () => { document.querySelector('#duelStatus').textContent = 'CONNECTION FAILED. CHECK THAT BOTH PLAYERS USE THE SAME GAME ADDRESS.'; });
        socket.addEventListener('close', () => { multiplayer.connected = false; hideMultiplayerChat(socket); });
      }

      function leaveDuel() {
        cancelAnimationFrame(rafId); clearCheats(); running = false; if (multiplayer.socket) multiplayer.socket.close(); hideMultiplayerChat(); multiplayer.socket = null; multiplayer.connected = false; gameMode = 'survivor';
        multiplayerLobby.hidden = duelResult.hidden = duelScore.hidden = true; hud.hidden = false; hud.style.paddingTop = ''; mobileControls.hidden = false; reset(); startScreen.hidden = false; draw();
      }

      function spawnEnemy() {
        const pressureLimit = measuredFps < 42 ? (lowPower ? 24 : 38) : measuredFps < 52 ? (lowPower ? 36 : 60) : MAX_ENEMIES;
        if (enemies.length >= pressureLimit || !spawnCells.length) return;
        let cell = spawnCells[Math.floor(Math.random() * spawnCells.length)];
        for (let attempt = 0; attempt < 10; attempt++) {
          const candidate = spawnCells[Math.floor(Math.random() * spawnCells.length)];
          const cx = (candidate % navCols + .5) * NAV, cy = (Math.floor(candidate / navCols) + .5) * NAV;
          if ((cx - player.x) * (cx - player.x) + (cy - player.y) * (cy - player.y) > 90000) { cell = candidate; break; }
        }
        const x = Math.min(W - 26, (cell % navCols + .5) * NAV);
        const y = Math.min(H - 26, (Math.floor(cell / navCols) + .5) * NAV);
        const bomber = wave > 1 && Math.random() < Math.min(.08 + wave * .008, .18);
        const ranged = !bomber && wave > 1 && Math.random() < Math.min(.16 + wave * .012, .29);
        const brute = !bomber && !ranged && wave > 2 && Math.random() < Math.min(.12 + wave * .015, .32);
        const hp = bomber ? 1 : (brute ? 4 : ranged ? 2 : 1) + healthTier;
        enemies.push({
          x, y, r: brute ? 23 : ranged ? 16 : bomber ? 15 : 13,
          speed: bomber ? player.speed * 1.25 : (brute ? 48 : ranged ? 62 : 72) + wave * 5 + Math.random() * 24,
          hp, maxHp: hp, damage: bomber ? 34 : brute ? 22 : ranged ? 10 : 13,
          spin: Math.random() * 6.28, brute, ranged, bomber, pathX: 0, pathY: 0,
          fireTimer: .55 + Math.random() * .8, sightTimer: Math.random() * .2, canSee: false,
          walkPhase: Math.random() * Math.PI * 2, moveBlend: 0, visualAngle: Math.random() * Math.PI * 2, recoil: 0, hitFlash: 0,
          orbit: Math.random() < .5 ? -1 : 1
        });
        if (gameMode === 'sandbox-play') {
          const enemy = enemies[enemies.length - 1];
          enemy.maxHp = Math.max(1, Math.round(enemy.maxHp * sandboxSettings.enemyHealth)); enemy.hp = enemy.maxHp;
          enemy.damage *= sandboxSettings.enemyDamage; enemy.speed *= sandboxSettings.enemySpeed;
        }
      }

      function aimAtNearestEnemy() {
        if (coarsePointer && enemies.length) {
          let target = enemies[0], distance = Infinity;
          for (const enemy of enemies) {
            const dx = enemy.x - player.x, dy = enemy.y - player.y, d = dx * dx + dy * dy;
            if (d < distance) { distance = d; target = enemy; }
          }
          player.angle = Math.atan2(target.y - player.y, target.x - player.x);
        }
      }

      function fireWeaponRound(weapon) {
        if (bullets.length >= MAX_BULLETS || player.ammo <= 0) return false;
        const a = player.angle; const sx = player.x + Math.cos(a) * 25; const sy = player.y + Math.sin(a) * 25;
        for (let pellet = 0; pellet < weapon.pellets && bullets.length < MAX_BULLETS; pellet++) {
          const shotAngle = a + (Math.random() - .5) * weapon.spread;
          const overrideSpeed = cheats.active && cheatModeAllowed() ? cheats.projectileSpeed : gameMode === 'sandbox-play' ? sandboxSettings.projectileSpeed : 1;
          const speed = weapon.speed * (.94 + Math.random() * .12) * overrideSpeed;
          const overrideDamage = cheats.active && cheatModeAllowed() ? cheats.damage : 1;
          const damage = isDuelMode() ? DUEL_DAMAGE[player.weapon] * overrideDamage : weapon.damage * (gameMode === 'sandbox-play' ? sandboxSettings.playerDamage : overrideDamage);
          bullets.push({ x: sx, y: sy, vx: Math.cos(shotAngle) * speed, vy: Math.sin(shotAngle) * speed, life: weapon.life, r: weapon.radius, damage, splash: weapon.splash || 0, color: weapon.color, owner: gameMode === 'infection' ? infection.id : isDuelMode() ? multiplayer.id : -1, weapon: player.weapon });
          if (gameMode === 'multiplayer') duelSend({ type: 'shot', x: sx / W, y: sy / H, angle: shotAngle, weapon: player.weapon });
          else if (gameMode === 'infection') infection.socket?.send(JSON.stringify({ type: 'infection_shot', x: sx / infection.worldW, y: sy / infection.worldH, angle: shotAngle }));
        }
        if (Number.isFinite(player.ammo)) player.ammo--;
        player.recoil = 1;
        for (let i = 0; i < (weapon.pellets > 1 ? 6 : 3); i++) particle(sx, sy, weapon.color, 60 + Math.random() * 90, a + Math.PI + (Math.random() - .5) * .8, 2);
        updateHud();
        return true;
      }

      function shoot() {
        if (gameMode === 'bomb') { attemptBombPass(); return; }
        if (gameMode === 'infection' && infectionPlayer(infection.id)?.infected) return;
        if (!player.armed || player.fireTimer > 0 || bullets.length >= MAX_BULLETS) return;
        if (player.ammo <= 0) { player.weapon = 'pulse'; player.ammo = Infinity; updateHud(); }
        const weapon = WEAPONS[player.weapon];
        const fireRate = cheats.active && cheatModeAllowed() ? cheats.fireRate : gameMode === 'sandbox-play' ? sandboxSettings.fireRate : 1;
        aimAtNearestEnemy(); player.fireTimer = weapon.cooldown / fireRate;
        if (fireWeaponRound(weapon) && weapon.burst) {
          player.burstShots = weapon.burst - 1; player.burstTimer = weapon.burstGap; player.burstWeapon = player.weapon;
        }
      }

      function particle(x, y, color, speed, angle, size) {
        const dynamicLimit = measuredFps < 50 ? Math.min(MAX_PARTICLES, 48) : MAX_PARTICLES;
        if (particles.length >= dynamicLimit) return;
        particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .25 + Math.random() * .35, max: .6, color, size: size || 2 });
      }

      function burst(x, y, color, count) {
        for (let i = 0; i < count; i++) particle(x, y, color, 40 + Math.random() * 230, Math.random() * Math.PI * 2, 1 + Math.random() * 3);
        if (rings.length < 20) rings.push({ x, y, r: 4, life: .28, maxLife: .28, speed: 100, color });
      }

      function bombExplosionEffect(x, y) {
        const count = lowPower || measuredFps < 48 ? 7 : measuredFps < 54 ? 9 : 12;
        shake = Math.max(shake, lowPower ? 8 : 13);
        for (let i = 0; i < count; i++) {
          const angle = i / count * Math.PI * 2 + Math.random() * .16, color = i % 3 ? '#ff4057' : '#ffb84f';
          particle(x, y, color, 90 + Math.random() * 150, angle, 2 + (i % 3));
        }
        if (rings.length < 19) {
          rings.push({ x, y, r: 7, life: .42, maxLife: .42, speed: 210, color: '#ff4057' });
          rings.push({ x, y, r: 3, life: .28, maxLife: .28, speed: 135, color: '#ffb84f' });
        }
      }

      function bombPassEffect(fromX, fromY, toX, toY) {
        const angle = Math.atan2(toY - fromY, toX - fromX), count = lowPower || measuredFps < 48 ? 5 : 8;
        for (let i = 0; i < count; i++) particle(fromX, fromY, i % 2 ? '#ff4057' : '#ffb84f', 95 + i * 9, angle + (i - count / 2) * .055, 2 + i % 2);
        const arrivalCount = lowPower || measuredFps < 48 ? 3 : 5;
        for (let i = 0; i < arrivalCount; i++) particle(toX, toY, '#fff3b0', 45 + i * 10, Math.PI * 2 * i / arrivalCount, 2);
        if (rings.length < 20) rings.push({ x: toX, y: toY, r: 4, life: .25, maxLife: .25, speed: 105, color: '#ffb84f' });
      }

      function remoteDashEffect(x, y, angle) {
        const count = lowPower || measuredFps < 48 ? 7 : 12, dx = Math.cos(angle), dy = Math.sin(angle);
        for (let i = 0; i < count; i++) {
          const distance = i * 8, spread = (i % 3 - 1) * 4;
          particle(x + dx * distance - dy * spread, y + dy * distance + dx * spread, '#54e6ff', 30 + i * 4, angle + Math.PI + (i % 2 ? .22 : -.22), 2 + i % 3);
        }
        if (rings.length < 20) rings.push({ x, y, r: 5, life: .28, maxLife: .28, speed: 100, color: '#54e6ff' });
      }

      function removeAt(list, index) {
        const lastItem = list.pop();
        if (index < list.length) list[index] = lastItem;
      }

      function hitEnemy(enemy, index, damage, quiet) {
        enemy.hp -= damage; enemy.hitFlash = 1;
        if (!quiet) { shake = Math.max(shake, damage > 1 ? 8 : 4); burst(enemy.x, enemy.y, '#54e6ff', damage > 1 ? 10 : 5); }
        if (enemy.hp <= 0) {
          score += enemy.brute ? 350 : enemy.ranged ? 200 : enemy.bomber ? 150 : 100;
          const deathColor = enemy.bomber ? '#63ff72' : enemy.brute || enemy.ranged ? '#ff4f6d' : '#c8ff45';
          if (!quiet) burst(enemy.x, enemy.y, deathColor, enemy.brute ? 22 : enemy.ranged ? 16 : enemy.bomber ? 18 : 12);
          if (!quiet && pickups.length < 8 && Math.random() < (enemy.brute ? .34 : enemy.ranged ? .12 : .055)) placeWeapon(FLOOR_WEAPONS[Math.floor(Math.random() * FLOOR_WEAPONS.length)], enemy.x, enemy.y);
          removeAt(enemies, index); if (!quiet) updateHud();
        }
      }

      function detonateBullet(bullet) {
        if (!bullet || bullet.detonated) return false; bullet.detonated = true;
        if (novaBlastsThisFrame >= 2) { if (pendingNovaBlasts.length < MAX_BULLETS) pendingNovaBlasts.push({ ...bullet, detonated: false }); return true; }
        novaBlastsThisFrame++;
        shake = Math.max(shake, 6); burst(bullet.x, bullet.y, bullet.color, lowPower || measuredFps < 50 ? 6 : 10);
        if (gameMode === 'multiplayer' && bullet.owner === multiplayer.id && multiplayer.remote) {
          const dx = multiplayer.remote.x - bullet.x, dy = multiplayer.remote.y - bullet.y;
          if (dx * dx + dy * dy < bullet.splash * bullet.splash) duelSend({ type: 'hit', weapon: 'plasma', splash: true });
        } else if (gameMode === 'practice') {
          const target = bullet.owner === multiplayer.id ? multiplayer.remote : player;
          if (target) { const dx = target.x - bullet.x, dy = target.y - bullet.y; if (dx * dx + dy * dy < bullet.splash * bullet.splash) { if (bullet.owner === multiplayer.id) damagePracticeBot(DUEL_PLASMA_SPLASH_DAMAGE); else damagePracticePlayer(DUEL_PLASMA_SPLASH_DAMAGE); } }
        }
        let affected = 0;
        for (let i = enemies.length - 1; i >= 0; i--) {
          const enemy = enemies[i], dx = enemy.x - bullet.x, dy = enemy.y - bullet.y;
          if (dx * dx + dy * dy < bullet.splash * bullet.splash) { hitEnemy(enemy, i, 1, true); affected++; }
        }
        if (affected) updateHud();
        return true;
      }

      function explodeBomber(enemy, index) {
        const x = player.x, y = player.y, blastRadius = 132, blastRadiusSq = blastRadius * blastRadius, coreRadiusSq = 65 * 65;
        removeAt(enemies, index); shake = 20;
        burst(x, y, '#63ff72', lowPower || measuredFps < 48 ? 6 : 10);
        if (rings.length < 19) {
          rings.push({ x, y, r: 8, life: .5, maxLife: .5, speed: 230, color: '#63ff72' });
          rings.push({ x, y, r: 3, life: .38, maxLife: .38, speed: 170, color: '#d4ff62' });
        }
        let write = 0, kills = 0;
        for (let read = 0; read < enemies.length; read++) {
          const other = enemies[read], dx = other.x - x, dy = other.y - y, distanceSq = dx * dx + dy * dy;
          if (distanceSq < blastRadiusSq) { other.hp -= distanceSq < coreRadiusSq ? 3 : 2; other.hitFlash = 1; }
          if (other.hp <= 0) {
            score += other.brute ? 350 : other.ranged ? 200 : other.bomber ? 150 : 100; kills++; continue;
          }
          enemies[write++] = other;
        }
        enemies.length = write;
        const debris = Math.min(kills, lowPower || measuredFps < 48 ? 3 : 7);
        for (let i = 0; i < debris; i++) particle(x + (Math.random() - .5) * blastRadius, y + (Math.random() - .5) * blastRadius, '#d4ff62', 55 + Math.random() * 100, Math.random() * Math.PI * 2, 2);
        rebuildEnemyBuckets();
        damagePlayer(enemy.damage, -1, true); updateHud();
      }

      function damagePlayer(amount, enemyIndex, quiet) {
        if (player.invuln > 0 || (gameMode === 'sandbox-play' && sandboxSettings.invincible) || (gameMode === 'survivor' && cheats.active && cheats.invincible)) return;
        player.health -= amount; player.invuln = .65; shake = Math.max(shake, 14);
        if (!quiet) burst(player.x, player.y, '#ff4f6d', 24);
        if (enemyIndex >= 0) removeAt(enemies, enemyIndex);
        if (!quiet) updateHud();
        if (player.health <= 0) {
          running = false; cheatTerminal.hidden = true; overScreen.hidden = false;
          document.querySelector('#finalScore').textContent = String(score).padStart(6, '0');
        }
      }

      function startDash() {
        if (!running || paused || transitionPhase || player.dashCooldown > 0 || (gameMode === 'infection' && infectionPlayer(infection.id)?.infected) || (gameMode === 'sandbox-play' && !sandboxSettings.dashEnabled) || (cheats.active && !cheats.dashEnabled)) return;
        player.dashCooldown = gameMode === 'sandbox-play' ? sandboxSettings.dashCooldown : cheats.active ? cheats.dashCooldown : DASH_COOLDOWN; player.dashTime = .2;
        rings.push({ x: player.x, y: player.y, r: 5, life: .28, maxLife: .28, speed: 100, color: '#54e6ff' });
        if (gameMode === 'multiplayer') duelSend({ type: 'dash', x: player.x / W, y: player.y / H, angle: player.angle });
        else if (gameMode === 'bomb') bomb.socket?.send(JSON.stringify({ type: 'bomb_dash', x: player.x / W, y: player.y / H, angle: player.angle }));
        updateHud();
      }

      function startMapTransition() {
        if (transitionPhase) return;
        transitionPhase = 1; transitionAlpha = 0; mouse.down = false;
      }

      function loadNextMap() {
        mapNumber++; mapSeed = (mapSeed + 2654435769) >>> 0;
        bullets = []; enemyBullets = []; enemies = []; particles = []; rings = []; pickups = []; heals = []; crates = []; windows = []; pendingNovaBlasts = []; novaBlastsThisFrame = 0;
        player.x = 58; player.y = H / 2; player.dashTime = 0; player.burstShots = 0;
        buildMap(); placeMapWindows(); placeMapCrates(); buildNavigation(); placeMapHeals(); buildGrid();
        if (blockedAt(player.x, player.y, player.r)) {
          const safe = nearestWalkable(navIndex(player.x, player.y));
          player.x = (safe % navCols + .5) * NAV; player.y = (Math.floor(safe / navCols) + .5) * NAV;
        }
        sectorEl.textContent = 'NEON SIEGE / ' + String(mapNumber).padStart(2, '0');
        flowTarget = -1; rebuildFlow(); spawnTimer = .7; pickupTimer = 8;
        placeWeapon(FLOOR_WEAPONS[Math.floor(Math.random() * FLOOR_WEAPONS.length)]);
        placeWeapon(FLOOR_WEAPONS[Math.floor(Math.random() * FLOOR_WEAPONS.length)]);
      }

      function updateTransition(dt) {
        if (transitionPhase === 1) {
          transitionAlpha = Math.min(1, transitionAlpha + dt * 3.2);
          if (transitionAlpha >= 1) { loadNextMap(); transitionPhase = 2; }
        } else if (transitionPhase === 2) {
          transitionAlpha = Math.max(0, transitionAlpha - dt * 2.6);
          if (transitionAlpha <= 0) transitionPhase = 0;
        }
      }

      function update(dt) {
        if (transitionPhase) { updateTransition(dt); return; }
        novaBlastsThisFrame = 0; for (let i = 0; i < 2 && pendingNovaBlasts.length; i++) { const queued = pendingNovaBlasts.pop(); detonateBullet(queued); }
        elapsed += dt;
        if (gameMode === 'bomb') {
          for (const entry of bomb.players) if (entry.id !== bomb.id) { entry.x += (entry.targetX - entry.x) * Math.min(1, dt * 14); entry.y += (entry.targetY - entry.y) * Math.min(1, dt * 14); }
          const self = bombPlayerById(bomb.id); if (self) { self.x = player.x / W; self.y = player.y / H; self.angle = player.visualAngle; }
          bomb.syncTimer -= dt; if (bomb.syncTimer <= 0 && bomb.alive) { bomb.syncTimer = .05; bomb.socket?.send(JSON.stringify({ type: 'bomb_state', x: player.x / W, y: player.y / H, angle: player.visualAngle })); }
          updateBombSnowballs(dt); updateBombHud();
        }
        if (gameMode === 'infection') {
          for (const entry of infection.players) if (entry.id !== infection.id) { entry.x += (entry.targetX - entry.x) * Math.min(1, dt * 14); entry.y += (entry.targetY - entry.y) * Math.min(1, dt * 14); }
          const self = infectionPlayer(infection.id); if (self) { self.x = player.x / infection.worldW; self.y = player.y / infection.worldH; self.angle = player.visualAngle; }
          infection.syncTimer -= dt; if (infection.syncTimer <= 0) { infection.syncTimer = .05; infection.socket?.send(JSON.stringify({ type: 'infection_state', x: player.x / infection.worldW, y: player.y / infection.worldH, angle: player.visualAngle })); }
          const now = Date.now(), remaining = Math.max(0, infection.endAt - now), seconds = Math.ceil(remaining / 1000), headStart = Math.max(0, Math.ceil((infection.releaseAt - now) / 1000)); document.querySelector('#infectionTimer').textContent = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
          const invisibleRemaining = Math.max(0, ((self?.invisibleUntil || 0) - now) / 1000); document.querySelector('#infectionStatus').textContent = self?.infected ? headStart > 0 ? 'INFECTED RELEASE IN ' + headStart + ' // INVINCIBLE' : 'INFECTED // TOUCH SURVIVORS TO SPREAD' : (headStart > 0 ? 'SURVIVOR HEAD START // ' + headStart : 'SURVIVOR // HOLD UNTIL EXTRACTION') + (invisibleRemaining > 0 ? ' // INVISIBLE ' + invisibleRemaining.toFixed(1) + 's' : '');
          const nightRemaining = Math.max(0, ((self?.nightVisionUntil || 0) - now) / 1000); nightvisionHud.hidden = self?.infected || nightRemaining <= 0; if (nightRemaining > 0) { document.querySelector('#nightvisionText').textContent = nightRemaining.toFixed(1) + 's'; document.querySelector('#nightvisionBar').style.width = Math.min(100, nightRemaining / 30 * 100) + '%'; }
        }
        if (gameMode === 'multiplayer' && multiplayer.remote) {
          multiplayer.remote.x += (multiplayer.remote.targetX - multiplayer.remote.x) * Math.min(1, dt * 14);
          multiplayer.remote.y += (multiplayer.remote.targetY - multiplayer.remote.y) * Math.min(1, dt * 14);
          multiplayer.syncTimer -= dt;
          if (multiplayer.syncTimer <= 0) { multiplayer.syncTimer = .05; duelSend({ type: 'state', x: player.x / W, y: player.y / H, angle: player.visualAngle, weapon: player.weapon, armed: player.armed }); }
        } else if (gameMode === 'practice') updatePracticeBot(dt);
        if (gameMode === 'survivor' || (gameMode === 'sandbox-play' && sandboxSettings.autoSpawn)) {
          const nextWave = 1 + Math.floor(elapsed / 22);
          if (nextWave !== wave) { wave = nextWave; updateHud(); }
        }
        if (gameMode === 'survivor' || (gameMode === 'sandbox-play' && sandboxSettings.healthScaling)) {
          const nextHealthTier = Math.floor(elapsed / 60);
          if (nextHealthTier > healthTier) {
            const increase = nextHealthTier - healthTier; healthTier = nextHealthTier;
            for (const enemy of enemies) {
              if (enemy.bomber) continue;
              enemy.maxHp += increase; enemy.hp += increase; burst(enemy.x, enemy.y, '#ffb84f', 5);
            }
          }
        }
        player.fireTimer -= dt; player.invuln -= dt; player.dashCooldown = Math.max(0, player.dashCooldown - dt); player.recoil *= Math.exp(-dt * 15); shake *= Math.pow(.02, dt);
        if (player.burstShots > 0) {
          player.burstTimer -= dt;
          if (player.burstTimer <= 0) {
            if (player.weapon !== player.burstWeapon || player.ammo <= 0) {
              player.burstShots = 0;
            } else {
              fireWeaponRound(WEAPONS[player.burstWeapon]); player.burstShots--;
              player.burstTimer += WEAPONS[player.burstWeapon].burstGap;
            }
          }
        }
        if (player.dashCooldown > 0 || lastHudDash !== 0) updateHud();
        let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + touchMove.x;
        let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0) + touchMove.y;
        if (gameMode === 'bomb' && !bomb.alive) dx = dy = 0;
        if (gameMode === 'infection' && infectionPlayer(infection.id)?.infected && Date.now() < infection.releaseAt) dx = dy = 0;
        const lengthSq = dx * dx + dy * dy; if (lengthSq > 1) { const invLen = 1 / Math.sqrt(lengthSq); dx *= invLen; dy *= invLen; }
        const oldPlayerX = player.x, oldPlayerY = player.y;
        const bombSlow = gameMode === 'bomb' && (bombPlayerById(bomb.id)?.slowUntil || 0) > Date.now() ? .52 : 1;
        const bombBoost = gameMode === 'bomb' && (bombPlayerById(bomb.id)?.speedUntil || 0) > Date.now() ? 1.5 : 1;
        if (player.dashTime > 0) {
          player.dashTime -= dt;
          const dashX = Math.cos(player.angle), dashY = Math.sin(player.angle);
          const blocked = moveCircle(player, dashX * DASH_SPEED * bombSlow * dt, dashY * DASH_SPEED * bombSlow * dt);
          for (let trail = 0; trail < 3; trail++) particle(player.x - dashX * (8 + Math.random() * 18), player.y - dashY * (8 + Math.random() * 18), '#54e6ff', 35 + Math.random() * 75, player.angle + Math.PI + (Math.random() - .5) * .9, 2 + Math.random() * 2);
          if (blocked) player.dashTime = 0;
        } else {
          moveCircle(player, dx * player.speed * bombSlow * bombBoost * dt, dy * player.speed * bombSlow * bombBoost * dt);
        }
        const playerDistance = Math.hypot(player.x - oldPlayerX, player.y - oldPlayerY);
        const playerMoveTarget = Math.min(1, playerDistance / Math.max(1, player.speed * bombSlow * dt));
        player.moveBlend += (playerMoveTarget - player.moveBlend) * Math.min(1, dt * 14);
        player.walkPhase += playerDistance * .24;
        if (isDuelMode() && multiplayer.remote) {
          const px = player.x - multiplayer.remote.x, py = player.y - multiplayer.remote.y, minimum = player.r + multiplayer.remote.r;
          const distanceSq = px * px + py * py;
          if (distanceSq > .01 && distanceSq < minimum * minimum) { const distance = Math.sqrt(distanceSq); moveCircle(player, px / distance * (minimum - distance), py / distance * (minimum - distance)); }
        }
        if (gameMode === 'bomb' && bomb.alive) for (const entry of bomb.players) if (entry.id !== bomb.id && entry.alive) {
          const px = player.x - entry.x * W, py = player.y - entry.y * H, minimum = player.r * 2, distanceSq = px * px + py * py;
          if (distanceSq > .01 && distanceSq < minimum * minimum) { const distance = Math.sqrt(distanceSq); moveCircle(player, px / distance * (minimum - distance), py / distance * (minimum - distance)); }
        }
        if (gameMode === 'infection') {
          const self = infectionPlayer(infection.id); if (self?.infected && Date.now() >= infection.releaseAt) for (const entry of infection.players) if (!entry.infected) {
            const ex = entry.x * infection.worldW, ey = entry.y * infection.worldH;
            if ((player.x - ex) ** 2 + (player.y - ey) ** 2 < 32 * 32 && Date.now() > (self.contactAt || 0)) { self.contactAt = Date.now() + 900; infection.socket?.send(JSON.stringify({ type: 'infection_contact', target: entry.id })); }
          }
          const targetX = Math.max(0, Math.min(infection.worldW - W, player.x - W / 2)), targetY = Math.max(0, Math.min(infection.worldH - H, player.y - H / 2));
          infection.cameraX += (targetX - infection.cameraX) * Math.min(1, dt * 7); infection.cameraY += (targetY - infection.cameraY) * Math.min(1, dt * 7);
          if (!self?.infected) for (const powerup of infection.powerups) { powerup.spin += dt * 1.8; if (powerup.pending) continue; if ((player.x - powerup.x) ** 2 + (player.y - powerup.y) ** 2 < (player.r + powerup.r) ** 2) { powerup.pending = true; infection.socket?.send(JSON.stringify({ type: 'infection_powerup_claim', powerup: powerup.id })); } }
        }
        if ((gameMode !== 'sandbox-play' || sandboxSettings.exitEnabled) && player.x >= exitDoor.x - 3 && player.x <= exitDoor.x + exitDoor.w + 3 && player.y > exitDoor.y && player.y < exitDoor.y + exitDoor.h) {
          if (gameMode === 'sandbox-play') return returnSandboxEditor(); else startMapTransition();
        }
        for (let i = pickups.length - 1; i >= 0; i--) {
          const pickup = pickups[i]; pickup.spin += dt * 1.8;
          const px = player.x - pickup.x, py = player.y - pickup.y, radius = player.r + pickup.r;
          if (px * px + py * py < radius * radius) collectWeapon(i);
        }
        for (let i = heals.length - 1; i >= 0; i--) {
          const heal = heals[i]; heal.spin += dt * 1.3;
          const hx = player.x - heal.x, hy = player.y - heal.y, radius = player.r + heal.r;
          if (hx * hx + hy * hy < radius * radius) collectHeal(i);
        }
        if (gameMode === 'bomb' && bomb.alive) for (const powerup of bomb.powerups) {
          powerup.spin += dt * 1.8; if (powerup.pending) continue;
          const px = player.x - powerup.x, py = player.y - powerup.y, radius = player.r + powerup.r;
          if (px * px + py * py < radius * radius) { powerup.pending = true; bomb.socket?.send(JSON.stringify({ type: 'bomb_powerup_claim', powerup: powerup.id })); }
        }
        if (mouse.x || mouse.y) player.angle = gameMode === 'infection' ? Math.atan2(mouse.y + infection.cameraY - player.y, mouse.x + infection.cameraX - player.x) : Math.atan2(mouse.y - player.y, mouse.x - player.x);
        player.visualAngle += Math.atan2(Math.sin(player.angle - player.visualAngle), Math.cos(player.angle - player.visualAngle)) * Math.min(1, dt * 18);
        if (mouse.down || keys[' ']) shoot();

        navTimer -= dt;
        if (navTimer <= 0) { navTimer = .12; rebuildFlow(); }

        if (gameMode === 'survivor' || (gameMode === 'sandbox-play' && sandboxSettings.autoSpawn)) {
          spawnTimer -= dt;
          if (spawnTimer <= 0) { spawnEnemy(); spawnTimer = Math.max(.22, 1.05 - wave * .065) * (.65 + Math.random() * .65) * (measuredFps < 50 ? 1.35 : 1); }
          pickupTimer -= dt;
          if (pickupTimer <= 0) {
            pickupTimer = 15 + Math.random() * 9;
            if (pickups.length < 5) placeWeapon(FLOOR_WEAPONS[Math.floor(Math.random() * FLOOR_WEAPONS.length)]);
          }
        }

        rebuildEnemyBuckets();
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i], oldX = b.x, oldY = b.y; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
          const bulletWorldW = gameMode === 'infection' ? infection.worldW : W, bulletWorldH = gameMode === 'infection' ? infection.worldH : H;
          if (b.life <= 0 || b.x < -20 || b.x > bulletWorldW + 20 || b.y < -20 || b.y > bulletWorldH + 20) { removeAt(bullets, i); continue; }
          let crateIndex = crateAt(b.x, b.y, b.r);
          if (crateIndex < 0) crateIndex = crateAt((oldX + b.x) * .5, (oldY + b.y) * .5, b.r);
          if (crateIndex >= 0) {
            damageCrate(crateIndex, b.damage); if (b.splash) detonateBullet(b); removeAt(bullets, i); continue;
          }
          let windowIndex = windowAt(b.x, b.y, b.r);
          if (windowIndex < 0) windowIndex = windowAt((oldX + b.x) * .5, (oldY + b.y) * .5, b.r);
          if (windowIndex >= 0) {
            if (gameMode === 'multiplayer') { if (b.owner === multiplayer.id) duelSend({ type: 'window_hit', window: windows[windowIndex].duelId }); }
            else if (gameMode === 'infection') { if (b.owner === infection.id) infection.socket?.send(JSON.stringify({ type: 'infection_window_hit', window: windows[windowIndex].infectionId })); }
            else damageWindow(windowIndex, b.damage);
            if (b.splash) detonateBullet(b); removeAt(bullets, i); continue;
          }
          if (blockedByWall(b.x, b.y, b.r) || blockedByWall((oldX + b.x) * .5, (oldY + b.y) * .5, b.r)) {
            if (b.splash) detonateBullet(b);
            else for (let spark = 0; spark < 3; spark++) particle(b.x, b.y, '#54e6ff', 45 + Math.random() * 75, Math.random() * Math.PI * 2, 1.5);
            removeAt(bullets, i); continue;
          }
          if (gameMode === 'infection' && b.owner === infection.id) {
            let hit = null; for (const entry of infection.players) if (entry.id !== infection.id && entry.infected) { const ex = entry.x * infection.worldW, ey = entry.y * infection.worldH; if ((b.x - ex) ** 2 + (b.y - ey) ** 2 < 20 * 20) { hit = entry; break; } }
            if (hit) { infection.socket?.send(JSON.stringify({ type: 'infection_hit', target: hit.id })); burst(b.x, b.y, '#63ff72', 8); removeAt(bullets, i); continue; }
          }
          if (isDuelMode() && b.owner === multiplayer.id && multiplayer.remote) {
            const dx = b.x - multiplayer.remote.x, dy = b.y - multiplayer.remote.y, mx = (oldX + b.x) * .5 - multiplayer.remote.x, my = (oldY + b.y) * .5 - multiplayer.remote.y, radius = b.r + multiplayer.remote.r;
            if (Math.min(dx * dx + dy * dy, mx * mx + my * my) < radius * radius) { if (gameMode === 'multiplayer') duelSend({ type: 'hit', weapon: b.weapon }); else damagePracticeBot(b.damage); burst(b.x, b.y, '#ff4f6d', 6); removeAt(bullets, i); continue; }
          }
          if (isDuelMode() && b.owner !== multiplayer.id) {
            const dx = b.x - player.x, dy = b.y - player.y, mx = (oldX + b.x) * .5 - player.x, my = (oldY + b.y) * .5 - player.y, radius = b.r + player.r;
            if (Math.min(dx * dx + dy * dy, mx * mx + my * my) < radius * radius) { if (gameMode === 'practice') damagePracticePlayer(b.damage); burst(b.x, b.y, '#ff4057', 4); removeAt(bullets, i); continue; }
          }
          const enemyIndex = bulletEnemyHit(b);
          if (enemyIndex >= 0) {
            removeAt(bullets, i); hitEnemy(enemies[enemyIndex], enemyIndex, b.damage);
            if (b.splash) detonateBullet(b);
            rebuildEnemyBuckets();
          }
        }
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          const b = enemyBullets[i], oldX = b.x, oldY = b.y;
          b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
          let crateIndex = crateAt(b.x, b.y, b.r);
          if (crateIndex < 0) crateIndex = crateAt((oldX + b.x) * .5, (oldY + b.y) * .5, b.r);
          if (crateIndex >= 0) {
            damageCrate(crateIndex, 1); removeAt(enemyBullets, i); continue;
          }
          let windowIndex = windowAt(b.x, b.y, b.r);
          if (windowIndex < 0) windowIndex = windowAt((oldX + b.x) * .5, (oldY + b.y) * .5, b.r);
          if (windowIndex >= 0) { damageWindow(windowIndex, 1); removeAt(enemyBullets, i); continue; }
          if (b.life <= 0 || blockedByWall(b.x, b.y, b.r) || blockedByWall((oldX + b.x) * .5, (oldY + b.y) * .5, b.r)) {
            if (b.life > 0) for (let spark = 0; spark < 4; spark++) particle(b.x, b.y, '#ff4f6d', 40 + Math.random() * 75, Math.random() * Math.PI * 2, 1.5);
            removeAt(enemyBullets, i); continue;
          }
          const dx = player.x - b.x, dy = player.y - b.y, radius = player.r + b.r;
          if (dx * dx + dy * dy < radius * radius) {
            removeAt(enemyBullets, i); damagePlayer(b.damage, -1);
          }
        }
        aiTimer -= dt;
        const runAi = aiTimer <= 0;
        if (runAi) { aiTimer = measuredFps < 48 ? Math.max(AI_INTERVAL, .075) : AI_INTERVAL; rebuildEnemyBuckets(); }
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          e.recoil = (e.recoil || 0) * Math.exp(-dt * 12); e.hitFlash = (e.hitFlash || 0) * Math.exp(-dt * 13);
          const oldX = e.x, oldY = e.y;
          const dx = player.x - e.x, dy = player.y - e.y, distanceSq = dx * dx + dy * dy;
          if (e.ranged) {
            e.fireTimer -= dt; e.sightTimer -= dt;
            if (e.sightTimer <= 0) { e.sightTimer = .16 + Math.random() * .08; e.canSee = clearShot(e.x, e.y, player.x, player.y); }
            if (runAi && (!e.canSee || distanceSq > 360 * 360)) {
              steerEnemy(e, false);
            } else if (runAi && distanceSq < 215 * 215) {
              steerEnemy(e, true);
            } else if (runAi) {
              const distance = Math.sqrt(distanceSq) || 1;
              e.pathX = -dy / distance * e.orbit; e.pathY = dx / distance * e.orbit;
            }
            moveCircle(e, e.pathX * e.speed * dt, e.pathY * e.speed * dt);
            if (e.x === oldX && e.y === oldY) e.orbit *= -1;
            if (e.fireTimer <= 0 && e.canSee && distanceSq < 500 * 500 && (gameMode !== 'sandbox-play' || sandboxSettings.enemyProjectiles)) {
              fireEnemyProjectile(e); e.fireTimer = Math.max(.72, 1.34 - wave * .035) + Math.random() * .28;
            }
          } else {
            if (runAi) steerEnemy(e, false);
            moveCircle(e, e.pathX * e.speed * dt, e.pathY * e.speed * dt);
          }
          const enemyDistance = Math.hypot(e.x - oldX, e.y - oldY);
          const enemyMoveTarget = Math.min(1, enemyDistance / Math.max(1, e.speed * dt));
          e.moveBlend = (e.moveBlend || 0) + (enemyMoveTarget - (e.moveBlend || 0)) * Math.min(1, dt * 12);
          e.walkPhase = (e.walkPhase || 0) + enemyDistance * .28;
          const facingX = e.ranged ? player.x - e.x : e.pathX, facingY = e.ranged ? player.y - e.y : e.pathY;
          if (Math.abs(facingX) + Math.abs(facingY) > .01) {
            const targetAngle = Math.atan2(facingY, facingX);
            e.visualAngle = e.visualAngle || 0;
            e.visualAngle += Math.atan2(Math.sin(targetAngle - e.visualAngle), Math.cos(targetAngle - e.visualAngle)) * Math.min(1, dt * 12);
          }
          e.spin += dt * (e.brute ? 1.3 : e.ranged ? 2.1 : 3.2);
          const hitDx = player.x - e.x, hitDy = player.y - e.y, radius = player.r + e.r;
          if (hitDx * hitDx + hitDy * hitDy < radius * radius) {
            if (e.bomber) explodeBomber(e, i);
            else damagePlayer(e.damage, i);
          }
        }
        const damping = Math.pow(.05, dt);
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= damping; p.vy *= damping; p.life -= dt;
          if (p.life <= 0) removeAt(particles, i);
        }
        for (let i = rings.length - 1; i >= 0; i--) { rings[i].r += (rings[i].speed || 100) * dt; rings[i].life -= dt; if (rings[i].life <= 0) removeAt(rings, i); }
        if (gameMode === 'practice' && practice.pendingKill >= 0) { const killer = practice.pendingKill; practice.pendingKill = -1; finishPracticeRound(killer); }
      }

      function drawGrid() {
        if (gameMode === 'infection') {
          const ww = infection.worldW, wh = infection.worldH; ctx.fillStyle = '#07170f'; ctx.fillRect(0, 0, ww, wh);
          const gap = 96, startX = Math.floor(infection.cameraX / gap) * gap, startY = Math.floor(infection.cameraY / gap) * gap;
          for (let y = startY; y < infection.cameraY + H + gap; y += gap) for (let x = startX; x < infection.cameraX + W + gap; x += gap) { const odd = ((x / gap + y / gap) & 1); ctx.fillStyle = odd ? 'rgba(41,104,58,.12)' : 'rgba(16,72,43,.13)'; ctx.fillRect(x + 3, y + 3, gap - 6, gap - 6); ctx.fillStyle = 'rgba(99,255,114,.14)'; ctx.fillRect(x + 17, y + 23, 3, 9); ctx.fillRect(x + 62, y + 68, 8, 3); }
          for (const wall of walls) if (wall.wood) { ctx.fillStyle = '#3b2118'; ctx.strokeStyle = '#b77943'; ctx.lineWidth = 2; ctx.fillRect(wall.x, wall.y, wall.w, wall.h); ctx.strokeRect(wall.x, wall.y, wall.w, wall.h); ctx.strokeStyle = 'rgba(255,196,117,.38)'; ctx.beginPath(); if (wall.w > wall.h) for (let x = wall.x + 12; x < wall.x + wall.w; x += 24) { ctx.moveTo(x, wall.y + 2); ctx.lineTo(x, wall.y + wall.h - 2); } else for (let y = wall.y + 12; y < wall.y + wall.h; y += 24) { ctx.moveTo(wall.x + 2, y); ctx.lineTo(wall.x + wall.w - 2, y); } ctx.stroke(); }
          for (const door of doors) if (door.cabinEntrance) { ctx.fillStyle = 'rgba(183,121,67,.24)'; ctx.fillRect(door.x, door.y, door.w, door.h); ctx.strokeStyle = 'rgba(255,214,156,.5)'; ctx.beginPath(); ctx.moveTo(door.x, door.y + door.h / 2); ctx.lineTo(door.x + door.w, door.y + door.h / 2); ctx.stroke(); }
          return;
        }
        ctx.drawImage(gridCanvas, 0, 0);
      }

      function drawUnitShadow(x, y, radiusX, radiusY) {
        ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 5, radiusX, radiusY, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }

      function drawEnemyUnit(enemy) {
        const color = enemy.bomber ? '#63ff72' : enemy.brute ? '#ef4545' : enemy.ranged ? '#ff5d92' : '#67c9d8';
        drawUnitShadow(enemy.x, enemy.y, enemy.r * .9, Math.max(4, enemy.r * .38));
        const cycle = Math.sin(enemy.walkPhase || 0), move = enemy.moveBlend || 0, detailed = !lowPower && measuredFps >= 50;
        ctx.save(); ctx.translate(enemy.x, enemy.y - Math.abs(cycle) * .9 * move);
        if (enemy.bomber) {
          const pulse = 1 + Math.sin((enemy.walkPhase || 0) * 1.7) * .06; ctx.rotate(enemy.spin); ctx.scale(pulse, pulse);
          ctx.strokeStyle = '#315d37'; ctx.lineWidth = 3;
          for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(17 + cycle * 2, 0); ctx.lineTo(20 + cycle * 2, 4); ctx.stroke(); }
          ctx.fillStyle = '#17251a'; ctx.fillRect(-11, -11, 22, 22); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(-10, -10, 20, 20);
          ctx.fillStyle = '#244a2a'; ctx.fillRect(-7, -7, 14, 14); ctx.fillStyle = color; ctx.fillRect(-4, -4, 8, 8);
          ctx.fillStyle = '#dfff6d'; ctx.fillRect(-2, -8, 4, 3); ctx.fillRect(7, -2, 3, 4); ctx.restore(); return;
        }
        ctx.rotate(enemy.visualAngle || 0);
        const scale = enemy.brute ? 1.3 : 1, stride = cycle * 3.1 * move; ctx.scale(scale, scale);
        ctx.fillStyle = '#0d1012'; ctx.fillRect(-15 + stride, -9, 10, 6); ctx.fillRect(-15 - stride, 3, 10, 6);
        ctx.fillStyle = '#586062'; ctx.fillRect(-10 + stride, -8, 4, 4); ctx.fillRect(-10 - stride, 4, 4, 4);
        if (detailed) {
          const armSwing = cycle * 1.8 * move; ctx.strokeStyle = '#141718'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath();
          if (enemy.ranged) {
            ctx.moveTo(-1, -10); ctx.lineTo(5, -13 - armSwing); ctx.lineTo(12, -4); ctx.moveTo(-1, 10); ctx.lineTo(5, 13 + armSwing); ctx.lineTo(12, 4);
          } else {
            ctx.moveTo(-1, -10); ctx.lineTo(1 + armSwing, -14); ctx.lineTo(-4 + armSwing * 1.4, -17); ctx.moveTo(-1, 10); ctx.lineTo(1 - armSwing, 14); ctx.lineTo(-4 - armSwing * 1.4, 17);
          }
          ctx.stroke(); ctx.fillStyle = '#697071'; ctx.beginPath();
          ctx.arc(enemy.ranged ? 5 : 1 + armSwing, enemy.ranged ? -13 - armSwing : -14, 2.5, 0, Math.PI * 2);
          ctx.arc(enemy.ranged ? 5 : 1 - armSwing, enemy.ranged ? 13 + armSwing : 14, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = enemy.brute ? '#3b1d20' : '#202628'; ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(-5, -11); ctx.lineTo(7, -10); ctx.lineTo(10, -6); ctx.lineTo(10, 6); ctx.lineTo(7, 10); ctx.lineTo(-5, 11); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#111416'; ctx.fillRect(-12, -7, 5, 14); ctx.fillStyle = color; ctx.fillRect(-5, -8, 12, 16);
        ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(-3, -7, 7, 2);
        if ((enemy.hitFlash || 0) > .03) { ctx.globalAlpha = Math.min(.75, enemy.hitFlash); ctx.fillStyle = '#ffffff'; ctx.fillRect(-5, -8, 12, 16); ctx.globalAlpha = 1; }
        ctx.fillStyle = '#c2c7c3'; ctx.fillRect(5, -6, 9, 12); ctx.fillStyle = '#111415'; ctx.fillRect(9, -4, 5, 8);
        ctx.fillStyle = color; ctx.fillRect(12, -2, 2, 4);
        ctx.fillStyle = '#343a3b'; ctx.fillRect(-4, -15, 9, 5); ctx.fillRect(-4, 10, 9, 5);
        ctx.fillStyle = '#16191b'; ctx.fillRect(-2, -13, 4, 3); ctx.fillRect(-2, 10, 4, 3);
        if (enemy.ranged) {
          const gunLength = 31, kick = (enemy.recoil || 0) * 4;
          ctx.fillStyle = '#0d0f10'; ctx.fillRect(7 - kick, -3, gunLength, 6); ctx.fillStyle = color; ctx.fillRect(12 - kick, -1, gunLength - 8, 2);
          ctx.fillStyle = '#747b7b'; ctx.fillRect(10 - kick, 3, 7, 4); ctx.fillStyle = '#d8d3c8'; ctx.fillRect(17 - kick, -5, 8, 3);
          if ((enemy.recoil || 0) > .55) { ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.moveTo(7 + gunLength - kick, 0); ctx.lineTo(14 + gunLength - kick, -5); ctx.lineTo(12 + gunLength - kick, 0); ctx.lineTo(14 + gunLength - kick, 5); ctx.closePath(); ctx.fill(); }
        } else if (enemy.brute) {
          ctx.fillStyle = '#661f2a'; ctx.fillRect(-8, -18, 9, 7); ctx.fillRect(-8, 11, 9, 7);
        }
        ctx.restore();
      }

      function drawPlayerUnit() {
        const activeWeapon = WEAPONS[player.weapon];
        drawUnitShadow(player.x, player.y, 15, 6);
        const cycle = Math.sin(player.walkPhase), detailed = !lowPower && measuredFps >= 50;
        const stride = cycle * 3.6 * player.moveBlend, breathing = Math.sin(elapsed * 2.4) * (1 - player.moveBlend) * .65;
        const bob = Math.abs(cycle) * 1.2 * player.moveBlend + breathing;
        ctx.save(); ctx.translate(player.x, player.y - bob); ctx.rotate(player.visualAngle);
        ctx.fillStyle = '#090b17'; ctx.fillRect(-15 + stride, -9, 10, 6); ctx.fillRect(-15 - stride, 3, 10, 6);
        ctx.fillStyle = '#6656a1'; ctx.fillRect(-10 + stride, -8, 4, 4); ctx.fillRect(-10 - stride, 4, 4, 4);
        if (detailed) {
          const armSwing = cycle * 2 * player.moveBlend; ctx.strokeStyle = '#15172b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-1, -11); ctx.lineTo(5, -14 - armSwing); ctx.lineTo(13, -5); ctx.moveTo(-1, 11); ctx.lineTo(5, 14 + armSwing); ctx.lineTo(13, 5); ctx.stroke();
          ctx.fillStyle = '#9b8be0'; ctx.beginPath(); ctx.arc(5, -14 - armSwing, 2.5, 0, Math.PI * 2); ctx.arc(5, 14 + armSwing, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#232544'; ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(-6, -12); ctx.lineTo(7, -11); ctx.lineTo(10, -6); ctx.lineTo(10, 6); ctx.lineTo(7, 11); ctx.lineTo(-6, 12); ctx.lineTo(-10, 9); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#101226'; ctx.fillRect(-13, -7, 5, 14);
        ctx.fillStyle = '#dfe8ff'; ctx.fillRect(-5, -9, 12, 18); ctx.fillStyle = '#ff4fb8'; ctx.fillRect(-5, -9, 4, 18);
        ctx.fillStyle = '#9b5cff'; ctx.fillRect(1, -7, 5, 14); ctx.fillStyle = '#f3f6ff'; ctx.fillRect(6, -6, 10, 12);
        ctx.fillStyle = '#101226'; ctx.fillRect(10, -4, 6, 8); ctx.fillStyle = '#38bdf8'; ctx.fillRect(14, -2, 2, 4);
        ctx.fillStyle = '#3b3f68'; ctx.fillRect(-4, -16, 9, 5); ctx.fillRect(-4, 11, 9, 5);
        ctx.fillStyle = '#a79cff'; ctx.fillRect(-1, -14, 4, 3); ctx.fillRect(-1, 11, 4, 3);
        if (player.armed) {
          const gunLength = player.weapon === 'rail' ? 34 : player.weapon === 'shotgun' ? 27 : 25;
          const kick = player.recoil * 4;
          ctx.shadowColor = activeWeapon.color; ctx.shadowBlur = lowPower || measuredFps < 52 ? 0 : 7;
          ctx.fillStyle = '#080a13'; ctx.fillRect(8 - kick, -4, gunLength, 8); ctx.fillStyle = '#34385b'; ctx.fillRect(11 - kick, -3, gunLength - 5, 6);
          ctx.fillStyle = activeWeapon.color; ctx.fillRect(14 - kick, -1, gunLength - 8, 3); ctx.fillStyle = '#9da8c8'; ctx.fillRect(8 - kick, 4, 8, 5);
          ctx.fillStyle = '#15182b'; ctx.fillRect(18 - kick, -7, 8, 3);
          if (player.recoil > .55) { ctx.fillStyle = '#fff3bc'; ctx.beginPath(); ctx.moveTo(8 + gunLength - kick, 0); ctx.lineTo(17 + gunLength - kick, -6); ctx.lineTo(14 + gunLength - kick, 0); ctx.lineTo(17 + gunLength - kick, 6); ctx.closePath(); ctx.fill(); }
        }
        ctx.restore(); ctx.shadowBlur = 0;
      }

      function drawDuelOpponent() {
        const remote = multiplayer.remote; if (!remote) return;
        drawUnitShadow(remote.x, remote.y, 15, 6); ctx.save(); ctx.translate(remote.x, remote.y); ctx.rotate(remote.angle);
        ctx.fillStyle = '#111326'; ctx.fillRect(-14, -9, 9, 6); ctx.fillRect(-14, 3, 9, 6);
        ctx.fillStyle = '#3a1730'; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(8, -11); ctx.lineTo(12, -5); ctx.lineTo(12, 5); ctx.lineTo(8, 11); ctx.lineTo(-10, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff4057'; ctx.fillRect(-5, -8, 13, 16); ctx.fillStyle = '#f5e9ff'; ctx.fillRect(5, -5, 9, 10); ctx.fillStyle = '#ff4fb8'; ctx.fillRect(-3, -6, 3, 12);
        if (remote.armed) { const spec = WEAPONS[remote.weapon] || WEAPONS.pulse; ctx.fillStyle = '#080a13'; ctx.fillRect(10, -4, 27, 8); ctx.fillStyle = spec.color; ctx.fillRect(15, -1, 18, 3); }
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(remote.x - 22, remote.y - 27, 44, 3); ctx.fillStyle = '#ff4057'; ctx.fillRect(remote.x - 22, remote.y - 27, 44 * Math.max(0, remote.health) / Math.max(1, remote.maxHealth || DUEL_MAX_HEALTH), 3);
      }

      function playerRenderAlpha() {
        if (isDuelMode()) return 1;
        return player.invuln > 0 && Math.floor(player.invuln * 14) % 2 ? .28 : 1;
      }

      function drawBombMarker(x, y) {
        const pulse = 1 + Math.sin(elapsed * 9) * .12; ctx.save(); ctx.translate(x, y - 25); ctx.scale(pulse, pulse);
        ctx.fillStyle = '#171019'; ctx.strokeStyle = '#ff4057'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#ffb84f'; ctx.beginPath(); ctx.moveTo(4, -7); ctx.quadraticCurveTo(11, -16, 14, -8); ctx.stroke(); ctx.fillStyle = '#fff3b0'; ctx.fillRect(12, -10, 3, 3); ctx.restore();
      }

      function drawBombPlayers() {
        const colors = ['#54e6ff', '#ff4f9a', '#ffb84f', '#63ff72', '#b56cff'];
        for (const entry of bomb.players) {
          if (entry.id === bomb.id || !entry.alive) continue; const x = entry.x * W, y = entry.y * H, color = colors[entry.id % colors.length];
          const invisible = (entry.invisibleUntil || 0) > Date.now(); ctx.globalAlpha = invisible ? .06 : 1;
          drawUnitShadow(x, y, 15, 6); ctx.save(); ctx.translate(x, y); ctx.rotate(entry.angle || 0); ctx.fillStyle = '#111326'; ctx.fillRect(-14, -9, 9, 6); ctx.fillRect(-14, 3, 9, 6);
          ctx.fillStyle = color; ctx.fillRect(-7, -9, 16, 18); ctx.fillStyle = '#f0efff'; ctx.fillRect(5, -5, 9, 10); ctx.fillStyle = '#17182c'; ctx.fillRect(10, -3, 5, 6); ctx.restore();
          if (!invisible) { ctx.fillStyle = color; ctx.font = '9px Courier New'; ctx.textAlign = 'center'; ctx.fillText(entry.name, x, y + 29); ctx.textAlign = 'start'; if (bomb.holder === entry.id) drawBombMarker(x, y); }
          ctx.globalAlpha = 1;
        }
      }

      function drawInfectionPlayers() {
        for (const entry of infection.players) {
          if (entry.id === infection.id) continue; const x = entry.x * infection.worldW, y = entry.y * infection.worldH;
          const invisible = !entry.infected && (entry.invisibleUntil || 0) > Date.now(); ctx.globalAlpha = invisible ? .05 : 1;
          if (entry.infected) drawEnemyUnit({ x, y, r: 15, bomber: true, spin: elapsed * 3, walkPhase: elapsed * 6, moveBlend: 1 });
          else { drawUnitShadow(x, y, 15, 6); ctx.save(); ctx.translate(x, y); ctx.rotate(entry.angle || 0); ctx.fillStyle = '#152a26'; ctx.fillRect(-7, -9, 16, 18); ctx.fillStyle = '#54e6ff'; ctx.fillRect(-4, -7, 10, 14); ctx.fillStyle = '#c8ff45'; ctx.fillRect(9, -2, 24, 4); ctx.restore(); }
          if (!invisible) { ctx.fillStyle = entry.infected ? '#63ff72' : '#54e6ff'; ctx.font = '9px Courier New'; ctx.textAlign = 'center'; ctx.fillText(entry.name, x, y + 29); ctx.textAlign = 'start'; } ctx.globalAlpha = 1;
        }
      }

      function drawInfectionOverlay() {
        const self = infectionPlayer(infection.id); if (!self) return;
        const px = player.x - infection.cameraX, py = player.y - infection.cameraY;
        if (!self.infected) { if ((self.nightVisionUntil || 0) > Date.now()) return; const radius = Math.min(W, H) * .42, gradient = ctx.createRadialGradient(px, py, radius * .46, px, py, radius); gradient.addColorStop(0, 'rgba(0,4,3,0)'); gradient.addColorStop(.65, 'rgba(0,4,3,.13)'); gradient.addColorStop(1, 'rgba(0,4,3,.92)'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, W, H); return; }
        let target = null, best = Infinity; for (const entry of infection.players) if (!entry.infected && (entry.invisibleUntil || 0) <= Date.now()) { const dx = entry.x * infection.worldW - player.x, dy = entry.y * infection.worldH - player.y, distance = dx * dx + dy * dy; if (distance < best) { best = distance; target = entry; } }
        if (!target) return; const angle = Math.atan2(target.y * infection.worldH - player.y, target.x * infection.worldW - player.x), distance = Math.min(W, H) * .28, x = W / 2 + Math.cos(angle) * distance, y = H / 2 + Math.sin(angle) * distance;
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.fillStyle = '#63ff72'; ctx.shadowColor = '#63ff72'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-9, -9); ctx.lineTo(-5, 0); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fill(); ctx.restore();
      }

      function draw() {
        ctx.save(); const sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake; ctx.translate(sx - (gameMode === 'infection' ? infection.cameraX : 0), sy - (gameMode === 'infection' ? infection.cameraY : 0)); drawGrid();
        for (const pane of windows) {
          const damage = 1 - pane.hp / pane.maxHp;
          ctx.fillStyle = 'rgba(56,189,248,.25)'; ctx.strokeStyle = '#67d7ff'; ctx.lineWidth = 2;
          ctx.fillRect(pane.x, pane.y, pane.w, pane.h); ctx.strokeRect(pane.x, pane.y, pane.w, pane.h);
          ctx.strokeStyle = 'rgba(255,79,184,.72)'; ctx.lineWidth = 1; ctx.beginPath();
          if (pane.w > pane.h) { ctx.moveTo(pane.x + pane.w / 2, pane.y); ctx.lineTo(pane.x + pane.w / 2, pane.y + pane.h); }
          else { ctx.moveTo(pane.x, pane.y + pane.h / 2); ctx.lineTo(pane.x + pane.w, pane.y + pane.h / 2); }
          if (damage > 0) { ctx.moveTo(pane.x + pane.w * .5, pane.y + pane.h * .5); ctx.lineTo(pane.x + pane.w * (.2 + damage * .1), pane.y + pane.h * .12); ctx.moveTo(pane.x + pane.w * .5, pane.y + pane.h * .5); ctx.lineTo(pane.x + pane.w * .82, pane.y + pane.h * (.72 + damage * .12)); }
          ctx.stroke();
        }
        for (const crate of crates) {
          if (crate.tree) { const cx = crate.x + crate.w / 2, cy = crate.y + crate.h / 2, r = crate.w / 2; ctx.fillStyle = '#2a1817'; ctx.fillRect(cx - 7, cy, 14, r + 12); ctx.fillStyle = crate.variant === 1 ? '#14532d' : crate.variant === 2 ? '#1d6b3c' : '#164e2d'; ctx.strokeStyle = '#63ff72'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy - 4, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(84,230,255,.18)'; ctx.beginPath(); ctx.arc(cx - r * .25, cy - r * .3, r * .35, 0, Math.PI * 2); ctx.fill(); continue; }
          const damage = 1 - crate.hp / crate.maxHp;
          ctx.fillStyle = '#20213b'; ctx.strokeStyle = '#7565ab'; ctx.lineWidth = 2;
          ctx.fillRect(crate.x, crate.y, crate.w, crate.h); ctx.strokeRect(crate.x + 1, crate.y + 1, crate.w - 2, crate.h - 2);
          ctx.strokeStyle = 'rgba(255,79,184,.68)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(crate.x + 6, crate.y + 6); ctx.lineTo(crate.x + crate.w - 6, crate.y + crate.h - 6); ctx.moveTo(crate.x + crate.w - 6, crate.y + 6); ctx.lineTo(crate.x + 6, crate.y + crate.h - 6); ctx.stroke();
          if (damage > 0) {
            ctx.strokeStyle = '#0c0d1c'; ctx.lineWidth = 2; ctx.beginPath();
            ctx.moveTo(crate.x + crate.w * .5, crate.y); ctx.lineTo(crate.x + crate.w * (.44 - damage * .12), crate.y + crate.h * .48); ctx.lineTo(crate.x + crate.w * (.62 + damage * .1), crate.y + crate.h); ctx.stroke();
          }
        }
        for (const heal of heals) {
          ctx.save(); ctx.translate(heal.x, heal.y); ctx.rotate(heal.spin);
          ctx.fillStyle = 'rgba(255,115,139,.16)'; ctx.strokeStyle = '#ff738b'; ctx.lineWidth = 2; ctx.shadowColor = '#ff738b'; ctx.shadowBlur = lowPower ? 0 : 9;
          ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(14, 0); ctx.lineTo(0, 14); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.rotate(-heal.spin); ctx.fillStyle = '#fff1f4'; ctx.fillRect(-3, -9, 6, 18); ctx.fillRect(-9, -3, 18, 6); ctx.restore();
          ctx.shadowBlur = 0; ctx.fillStyle = '#ff9daf'; ctx.font = '9px Courier New'; ctx.textAlign = 'center'; ctx.fillText('+25 HULL', heal.x, heal.y + 28); ctx.textAlign = 'start';
        }
        for (const pickup of pickups) {
          const spec = WEAPONS[pickup.type];
          ctx.save(); ctx.translate(pickup.x, pickup.y); ctx.rotate(pickup.spin); ctx.strokeStyle = spec.color; ctx.fillStyle = 'rgba(7,16,20,.82)'; ctx.lineWidth = 2;
          ctx.shadowColor = spec.color; ctx.shadowBlur = lowPower || measuredFps < 52 ? 0 : 8;
          ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(14, 0); ctx.lineTo(0, 14); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.rotate(-pickup.spin); ctx.fillStyle = spec.color;
          if (pickup.type === 'shotgun') { ctx.fillRect(-9, -5, 18, 3); ctx.fillRect(-9, 2, 18, 3); }
          else if (pickup.type === 'rail') { ctx.fillRect(-11, -2, 22, 4); ctx.fillRect(5, -5, 4, 10); }
          else if (pickup.type === 'burst') { ctx.fillRect(-10, -6, 20, 3); ctx.fillRect(-10, -1, 20, 3); ctx.fillRect(-10, 4, 20, 3); }
          else if (pickup.type === 'plasma') { ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-11, -2, 22, 4); }
          else { ctx.fillRect(-9, -3, 18, 6); ctx.fillRect(-6, 3, 5, 5); }
          ctx.restore();
          ctx.fillStyle = spec.color; ctx.font = '9px Courier New'; ctx.textAlign = 'center'; ctx.fillText(spec.name, pickup.x, pickup.y + 27); ctx.textAlign = 'start';
        }
        if (gameMode === 'bomb') for (const powerup of bomb.powerups) {
          const speed = powerup.type === 'speed', swap = powerup.type === 'swap', color = speed ? '#ffe45c' : swap ? '#54e6ff' : '#b56cff';
          ctx.save(); ctx.translate(powerup.x, powerup.y); ctx.rotate(powerup.spin); ctx.fillStyle = 'rgba(8,9,25,.86)'; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = lowPower || measuredFps < 52 ? 0 : 9;
          ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(15, 0); ctx.lineTo(0, 15); ctx.lineTo(-15, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.rotate(-powerup.spin); ctx.fillStyle = color;
          if (speed) { ctx.beginPath(); ctx.moveTo(-3, -10); ctx.lineTo(7, -10); ctx.lineTo(2, -2); ctx.lineTo(8, -2); ctx.lineTo(-6, 11); ctx.lineTo(-1, 2); ctx.lineTo(-7, 2); ctx.closePath(); ctx.fill(); }
          else if (swap) { ctx.font = 'bold 18px Courier New'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⇄', 0, 0); }
          else { ctx.beginPath(); ctx.arc(-4, 0, 5, Math.PI * .5, Math.PI * 1.5); ctx.arc(4, 0, 5, Math.PI * 1.5, Math.PI * .5); ctx.fill(); }
          ctx.restore(); ctx.shadowBlur = 0; ctx.fillStyle = color; ctx.font = '9px Courier New'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(speed ? '1.5× SPEED' : swap ? 'POSITION SWAP' : 'CLOAK', powerup.x, powerup.y + 29); ctx.textAlign = 'start';
        }
        if (gameMode === 'infection') for (const powerup of infection.powerups) { const night = powerup.type === 'nightvision', invisible = powerup.type === 'invisibility', color = night ? '#63ff72' : invisible ? '#b56cff' : '#54e6ff'; ctx.save(); ctx.translate(powerup.x, powerup.y); ctx.rotate(powerup.spin); ctx.fillStyle = 'rgba(5,18,11,.88)'; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = lowPower ? 0 : 9; ctx.beginPath(); ctx.moveTo(0,-15); ctx.lineTo(15,0); ctx.lineTo(0,15); ctx.lineTo(-15,0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.rotate(-powerup.spin); ctx.fillStyle = color; ctx.font = 'bold 16px Courier New'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(night ? '◉' : invisible ? '◇' : '↯', 0, 0); ctx.restore(); ctx.shadowBlur = 0; ctx.fillStyle = color; ctx.font = '9px Courier New'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(night ? 'NIGHT VISION' : invisible ? 'INVISIBILITY' : 'TELEPORT', powerup.x, powerup.y + 29); ctx.textAlign = 'start'; }
        ctx.shadowBlur = 0;
        for (const r of rings) { ctx.globalAlpha = Math.max(0, r.life / (r.maxLife || .28)); ctx.strokeStyle = r.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = 1;
        ctx.shadowBlur = lowPower || measuredFps < 52 ? 0 : 7;
        for (const b of bullets) {
          ctx.fillStyle = b.color; ctx.shadowColor = b.color; ctx.strokeStyle = b.color; ctx.lineWidth = Math.max(1, b.r * .75);
          ctx.globalAlpha = .3; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * .025, b.y - b.vy * .025); ctx.stroke(); ctx.globalAlpha = 1;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
        }
        if (gameMode === 'bomb') for (const shot of bomb.snowballs) {
          ctx.shadowColor = '#dff8ff'; ctx.fillStyle = '#f4fdff'; ctx.strokeStyle = 'rgba(84,230,255,.55)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(shot.x, shot.y); ctx.lineTo(shot.x - shot.vx * .035, shot.y - shot.vy * .035); ctx.stroke(); ctx.beginPath(); ctx.arc(shot.x, shot.y, 6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#ff4f6d'; ctx.fillStyle = '#ff8a9e'; ctx.shadowColor = '#ff4f6d';
        for (const b of enemyBullets) {
          ctx.globalAlpha = .38; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * .045, b.y - b.vy * .045); ctx.stroke();
          ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
        }
        ctx.shadowBlur = 0;
        for (const e of enemies) {
          const enemyColor = e.bomber ? '#63ff72' : e.brute ? '#ff4f6d' : e.ranged ? '#ff4f9a' : '#54e6ff';
          drawEnemyUnit(e);
          if (e.brute || e.ranged) { ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(e.x - 22, e.y - e.r - 10, 44, 3); ctx.fillStyle = enemyColor; ctx.fillRect(e.x - 22, e.y - e.r - 10, 44 * e.hp / e.maxHp, 3); }
        }
        for (const p of particles) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
        ctx.globalAlpha = 1;
        if (isDuelMode()) drawDuelOpponent(); else if (gameMode === 'bomb') drawBombPlayers(); else if (gameMode === 'infection') drawInfectionPlayers();
        const selfInvisible = (gameMode === 'bomb' && (bombPlayerById(bomb.id)?.invisibleUntil || 0) > Date.now()) || (gameMode === 'infection' && !infectionPlayer(infection.id)?.infected && (infectionPlayer(infection.id)?.invisibleUntil || 0) > Date.now());
        ctx.globalAlpha = gameMode === 'bomb' && !bomb.alive ? .18 : selfInvisible ? .32 : playerRenderAlpha();
        if (gameMode === 'infection' && infectionPlayer(infection.id)?.infected) drawEnemyUnit({ x: player.x, y: player.y, r: 15, bomber: true, spin: elapsed * 3, walkPhase: player.walkPhase, moveBlend: player.moveBlend }); else drawPlayerUnit(); ctx.globalAlpha = 1; if (gameMode === 'bomb' && bomb.holder === bomb.id && bomb.alive) drawBombMarker(player.x, player.y); ctx.shadowBlur = 0; ctx.restore();
        if (gameMode === 'infection') drawInfectionOverlay();
        if (gameMode === 'sandbox-edit') drawSandboxOverlay();
        if (transitionAlpha > 0) {
          ctx.fillStyle = 'rgba(3,8,10,' + transitionAlpha + ')';
          ctx.fillRect(0, 0, W, H);
        }
      }

      function loop(now) {
        if (!running) { draw(); return; }
        const frameElapsed = now - last;
        if (frameElapsed < TARGET_FRAME_MS - 1) { rafId = requestAnimationFrame(loop); return; }
        const dt = Math.min(frameElapsed / 1000, .033); last = now - (frameElapsed % TARGET_FRAME_MS);
        if (paused) { draw(); return; }
        frameSampleTime += dt; frameSampleCount++;
        if (frameSampleTime >= 1) {
          measuredFps = frameSampleCount / frameSampleTime;
          frameSampleTime = 0; frameSampleCount = 0;
        }
        update(dt); draw(); rafId = requestAnimationFrame(loop);
      }

      function togglePause(forceResume) {
        if (!running || gameMode === 'multiplayer' || gameMode === 'bomb' || gameMode === 'infection') return;
        const wasPaused = paused; paused = forceResume ? false : !paused; pauseScreen.hidden = !paused;
        if (wasPaused && !paused) { last = performance.now(); rafId = requestAnimationFrame(loop); }
      }

      addEventListener('resize', () => {
        cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(resize);
      });
      addEventListener('keydown', e => {
        const k = e.key.toLowerCase(), phrase = 'diogo is cool';
        if (e.target?.matches?.('input, textarea, select')) { if (e.target === chatInput && k === 'escape') chatInput.blur(); return; }
        if (k === 't' && !multiplayerChat.hidden) { e.preventDefault(); multiplayerChat.classList.remove('collapsed'); document.querySelector('#chatToggle').textContent = '−'; chatInput.focus(); return; }
        if (!e.repeat && e.key.length === 1 && running && cheatModeAllowed()) {
          cheatBuffer = (cheatBuffer + k).slice(-phrase.length); if (cheatBuffer === phrase) openCheatTerminal();
        }
        if (!cheatTerminal.hidden) { if (k === 'escape') cheatTerminal.hidden = true; return; }
        keys[k] = true; if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
        if (k === 'e') startDash(); if (k === 'p' || k === 'escape') togglePause();
      });
      addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
      document.addEventListener('visibilitychange', () => { if (document.hidden && running && !paused) togglePause(); });
      canvas.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; if (gameMode === 'sandbox-edit' && sandboxDrag) draw(); });
      canvas.addEventListener('pointerdown', e => {
        mouse.x = e.clientX; mouse.y = e.clientY;
        if (gameMode === 'sandbox-edit') {
          e.preventDefault(); const tool = sandboxToolEl.value;
          if (tool === 'wall' || tool === 'window') sandboxDrag = { x: snap(mouse.x), y: snap(mouse.y), tool };
          else placeSandboxPoint(tool, mouse.x, mouse.y);
        } else if (e.pointerType === 'mouse') mouse.down = true;
      });
      addEventListener('pointerup', e => { if (gameMode === 'sandbox-edit' && sandboxDrag) finishSandboxDrag(e.clientX, e.clientY); mouse.down = false; });
      document.querySelector('#startBtn').addEventListener('click', () => { startScreen.hidden = true; briefingScreen.hidden = false; });
      document.querySelector('#sandboxBtn').addEventListener('click', enterSandboxEditor);
      document.querySelector('#multiplayerBtn').addEventListener('click', () => { startScreen.hidden = true; multiplayerMenu.hidden = false; });
      document.querySelector('#openDuel').addEventListener('click', () => { multiplayerMenu.hidden = true; multiplayerLobby.hidden = false; document.querySelector('#duelStatus').textContent = 'CREATE A ROOM OR ENTER A SHARED CODE.'; });
      document.querySelector('#openBomb').addEventListener('click', () => { multiplayerMenu.hidden = true; bombLobby.hidden = false; document.querySelector('#bombLobbyStatus').textContent = 'CREATE A ROOM OR JOIN A SHARED CODE.'; });
      document.querySelector('#openInfection').addEventListener('click', () => { multiplayerMenu.hidden = true; infectionLobby.hidden = false; document.querySelector('#infectionLobbyStatus').textContent = 'CREATE A ROOM OR JOIN A SHARED CODE.'; });
      document.querySelector('#multiplayerBack').addEventListener('click', () => { multiplayerMenu.hidden = true; startScreen.hidden = false; });
      document.querySelector('#deployBtn').addEventListener('click', begin);
      document.querySelector('#backModesBtn').addEventListener('click', () => { briefingScreen.hidden = true; startScreen.hidden = false; });
      document.querySelector('#restartBtn').addEventListener('click', () => { if (gameMode === 'sandbox-play') { returnSandboxEditor(); playSandbox(); } else begin(); });
      document.querySelector('#resumeBtn').addEventListener('click', () => togglePause(true));
      document.querySelector('#sandboxPlay').addEventListener('click', playSandbox);
      document.querySelector('#sandboxEdit').addEventListener('click', returnSandboxEditor);
      document.querySelector('#sandboxClear').addEventListener('click', clearSandboxMap);
      document.querySelector('#sandboxBack').addEventListener('click', () => { cancelAnimationFrame(rafId); running = false; gameMode = 'survivor'; sandboxBar.hidden = true; hud.hidden = false; mobileControls.hidden = false; reset(); startScreen.hidden = false; draw(); });
      document.querySelector('#duelCreate').addEventListener('click', () => connectDuel(true));
      document.querySelector('#duelJoin').addEventListener('click', () => connectDuel(false));
      document.querySelector('#practiceStart').addEventListener('click', beginPractice);
      document.querySelector('#duelBack').addEventListener('click', backToMultiplayerMenu);
      document.querySelector('#bombBack').addEventListener('click', backToMultiplayerMenu);
      document.querySelector('#infectionBack').addEventListener('click', backToMultiplayerMenu);
      document.querySelector('#bombCreate').addEventListener('click', () => connectBomb(true));
      document.querySelector('#bombJoin').addEventListener('click', () => connectBomb(false));
      document.querySelector('#bombStart').addEventListener('click', () => bomb.socket?.send(JSON.stringify({ type: 'bomb_start' })));
      document.querySelector('#infectionCreate').addEventListener('click', () => connectInfection(true)); document.querySelector('#infectionJoin').addEventListener('click', () => connectInfection(false)); document.querySelector('#infectionStart').addEventListener('click', () => infection.socket?.send(JSON.stringify({ type: 'infection_start' })));
      document.querySelector('#duelResultBack').addEventListener('click', () => { if (gameMode === 'bomb') leaveBomb(); else if (gameMode === 'infection') leaveInfection(); else leaveDuel(); });
      document.querySelector('#duelQuit').addEventListener('click', leaveDuel);
      document.querySelector('#bombQuit').addEventListener('click', leaveBomb);
      document.querySelector('#infectionQuit').addEventListener('click', leaveInfection);
      document.querySelector('#cheatApply').addEventListener('click', applyCheatSettings);
      document.querySelector('#cheatClose').addEventListener('click', () => { cheatTerminal.hidden = true; });
      document.querySelector('#chatToggle').addEventListener('click', () => { multiplayerChat.classList.toggle('collapsed'); document.querySelector('#chatToggle').textContent = multiplayerChat.classList.contains('collapsed') ? '+' : '−'; });
      document.querySelector('#chatForm').addEventListener('submit', event => { event.preventDefault(); const text = chatInput.value.trim(); if (!text || activeChatSocket?.readyState !== 1) return; activeChatSocket.send(JSON.stringify({ type: 'chat', text })); chatInput.value = ''; chatInput.focus(); });

      const stick = document.querySelector('#stick'), nub = document.querySelector('#nub');
      function moveStick(e) { const r = stick.getBoundingClientRect(); let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); const m = Math.hypot(x, y), lim = 32; if (m > lim) { x *= lim / m; y *= lim / m; } touchMove.x = x / lim; touchMove.y = y / lim; nub.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }
      stick.addEventListener('pointerdown', e => { stick.setPointerCapture(e.pointerId); moveStick(e); });
      stick.addEventListener('pointermove', e => { if (stick.hasPointerCapture(e.pointerId)) moveStick(e); });
      stick.addEventListener('pointerup', e => { stick.releasePointerCapture(e.pointerId); touchMove.x = touchMove.y = 0; nub.style.transform = ''; });
      const fire = document.querySelector('#fire');
      fire.addEventListener('pointerdown', e => { e.preventDefault(); mouse.down = true; if (!mouse.x && !mouse.y) { mouse.x = player.x + 100; mouse.y = player.y; } });
      fire.addEventListener('pointerup', () => { mouse.down = false; });
      if (globalThis.__NEON_SIEGE_TEST__) globalThis.__NEON_TEST_API__ = {
        stressVolatile(count) {
          reset(); enemies = [];
          const total = Math.min(MAX_ENEMIES, Math.max(2, count || MAX_ENEMIES));
          for (let i = 0; i < total - 1; i++) enemies.push(makeEnemy('normal', player.x + (i % 8 - 4) * 8, player.y + (Math.floor(i / 8) % 8 - 4) * 8));
          const bomber = makeEnemy('bomber', player.x, player.y); enemies.push(bomber); rebuildEnemyBuckets(); explodeBomber(bomber, enemies.length - 1);
          return { enemies: enemies.length, particles: particles.length, score };
        },
        stressBombEffects(count) { particles = []; rings = []; for (let i = 0; i < count; i++) bombExplosionEffect(W / 2, H / 2); return { particles: particles.length, rings: rings.length }; },
        stressBombPassEffects(count) { particles = []; rings = []; for (let i = 0; i < count; i++) bombPassEffect(W / 2 - 25, H / 2, W / 2 + 25, H / 2); return { particles: particles.length, rings: rings.length }; },
        stressRemoteDashEffects(count) { particles = []; rings = []; for (let i = 0; i < count; i++) remoteDashEffect(W / 2, H / 2, 0); return { particles: particles.length, rings: rings.length }; },
        stressNova(enemyCount, repeats) { reset(); enemies = []; particles = []; rings = []; score = 0; const total = Math.min(MAX_ENEMIES, Math.max(1, enemyCount || MAX_ENEMIES)); for (let i = 0; i < total; i++) enemies.push(makeEnemy('normal', player.x + (i % 8 - 4) * 5, player.y + (Math.floor(i / 8) - 4) * 5)); const bullet = { x: player.x, y: player.y, splash: 66, color: '#b56cff', owner: -1 }; for (let i = 0; i < (repeats || 50); i++) detonateBullet(bullet); return { enemies: enemies.length, particles: particles.length, rings: rings.length, score }; },
        stressNovaQueue(count) { reset(); enemies = []; particles = []; rings = []; for (let i = 0; i < (count || MAX_BULLETS); i++) detonateBullet({ x: player.x, y: player.y, splash: 66, color: '#b56cff', owner: -1 }); return { pending: pendingNovaBlasts.length, particles: particles.length, rings: rings.length }; },
        bombArenaStats(seed) {
          const previousMode = gameMode, previousId = bomb.id, previousPlayers = bomb.players;
          gameMode = 'bomb'; bomb.id = 0; bomb.players = [{ id: 0, name: 'TEST', alive: true }]; buildBombArena(seed || 123456);
          const result = { powerups: bomb.powerups.map(powerup => powerup.type), windows: windows.length };
          gameMode = previousMode; bomb.id = previousId; bomb.players = previousPlayers; reset(); return result;
        },
        duelItemLayout(seed) { return duelItemSlots(seed || 123456).map(spot => spot.join(',')); },
        infectionArenaStats(seed) { const oldMode = gameMode, oldId = infection.id, oldPlayers = infection.players; gameMode = 'infection'; infection.id = 0; infection.players = [{ id: 0, name: 'TEST', infected: false, x: .5, y: .5 }]; buildInfectionArena(seed || 98765); const cabinWalls = walls.filter(wall => wall.cabin === 0), cabinWidth = Math.max(...cabinWalls.map(wall => wall.x + wall.w)) - Math.min(...cabinWalls.map(wall => wall.x)); const result = { width: infection.worldW, height: infection.worldH, trees: crates.filter(crate => crate.tree).length, woodenWalls: walls.filter(wall => wall.wood).length, cabinWindows: windows.filter(pane => pane.cabin).length, cabinGlassOneShot: windows.filter(pane => pane.cabin).every(pane => pane.hp === 1 && pane.maxHp === 1), cabinEntrances: doors.filter(door => door.cabinEntrance).length, cabinWidth, powerups: infection.powerups.map(powerup => powerup.type + ':' + (powerup.x / infection.worldW).toFixed(3) + ',' + (powerup.y / infection.worldH).toFixed(3)), spawnBlocked: blockedAt(player.x, player.y, player.r), armed: player.armed }; gameMode = oldMode; infection.id = oldId; infection.players = oldPlayers; reset(); return result; },
        runtimeStats() { return { gameMode, bullets: bullets.length, particles: particles.length, rings: rings.length, windows: windows.length, practiceDecisions: practice.decisionCount, playerAlpha: playerRenderAlpha() }; },
        practiceBreakChances() { return [BOT_DIFFICULTY.casual.breakGlass, BOT_DIFFICULTY.skilled.breakGlass, BOT_DIFFICULTY.veteran.breakGlass, BOT_DIFFICULTY.nightmare.breakGlass]; },
        cheatModes() { return ['survivor', 'multiplayer', 'practice', 'infection']; }
      };
      resize(); reset(); draw();
    })();
  </script>
</body>
</html>`;

const duelRooms = new Map();
const bombRooms = new Map();
const infectionRooms = new Map();
const DUEL_MAX_HEALTH = 50;
const DUEL_DAMAGE = Object.freeze({ pulse: 4, smg: 2, shotgun: 4, rail: 20, burst: 4, plasma: 12 });
const DUEL_PLASMA_SPLASH_DAMAGE = 8;
const BOMB_SNOWBALL_COOLDOWN = 12000, BOMB_SLOW_DURATION = 3000;
const CHAT_MAX_LENGTH = 160, CHAT_RATE_LIMIT = 450;

function duelSend(socket, message) {
  try { socket.send(JSON.stringify(message)); } catch {}
}

function duelBroadcast(room, message, except) {
  for (const player of room.players) if (player && player.socket !== except) duelSend(player.socket, message);
}

function relayRoomChat(room, player, message, broadcast) {
  const now = Date.now(); if (now - player.lastChatAt < CHAT_RATE_LIMIT) return;
  const text = String(message.text || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX_LENGTH); if (!text) return;
  player.lastChatAt = now; broadcast(room, { type: 'chat', id: player.id, name: player.name, text, at: now });
}

function bombBroadcast(room, message, except) {
  for (const player of room.players) if (player && player.socket !== except) duelSend(player.socket, message);
}

function bombRoster(room) {
  return room.players.map(player => player ? { id: player.id, name: player.name, alive: player.alive, slowUntil: player.slowUntil || 0, invisibleUntil: player.invisibleUntil || 0, speedUntil: player.speedUntil || 0 } : null);
}

function infectionRoster(room) { return room.players.map(player => player ? { id: player.id, name: player.name, infected: player.infected, x: player.x, y: player.y, nightVisionUntil: player.nightVisionUntil || 0, invisibleUntil: player.invisibleUntil || 0 } : null); }

function finishInfection(room, winner) { if (!room.started) return; room.started = false; clearTimeout(room.timer); infectionBroadcast(room, { type: 'infection_end', winner, players: infectionRoster(room) }); }
function infectionBroadcast(room, message, except) { for (const player of room.players) if (player && player.socket !== except) duelSend(player.socket, message); }
function infectionRespawn(room, player) { player.x = .12 + Math.random() * .76; player.y = .12 + Math.random() * .76; infectionBroadcast(room, { type: 'infection_respawn', id: player.id, x: player.x, y: player.y, players: infectionRoster(room) }); }

export function infectionRoomAvailable(code) { const room = infectionRooms.get(code); return !room || (!room.started && room.players.filter(Boolean).length < 5); }

export function attachInfectionSocket(roomCode, playerName, server, options = {}) {
  let room = infectionRooms.get(roomCode); if (!room) { room = { code: roomCode, players: [null,null,null,null,null], host: -1, started: false, seed: 0, endAt: 0, releaseAt: 0, timer: null, powerups: new Set(), brokenWindows: new Set(), duration: options.duration || 300000, headStart: options.headStart ?? 10000 }; infectionRooms.set(roomCode, room); }
  if (room.started) return false; const slot = room.players.findIndex(entry => !entry); if (slot < 0) return false;
  const spawns = [[.18,.2],[.82,.2],[.18,.8],[.82,.8],[.5,.5]], point = spawns[slot];
  const player = { socket: server, id: slot, name: playerName, infected: false, invincible: false, x: point[0], y: point[1], contactAt: 0, nightVisionUntil: 0, invisibleUntil: 0, lastChatAt: 0 }; room.players[slot] = player; if (room.host < 0) room.host = slot;
  duelSend(server, { type: 'infection_welcome', id: slot, room: roomCode, host: slot === room.host }); infectionBroadcast(room, { type: 'infection_lobby', players: infectionRoster(room), host: room.host });
  server.addEventListener('message', event => {
    let message; try { message = JSON.parse(event.data); } catch { return; }
    if (message.type === 'chat') relayRoomChat(room, player, message, infectionBroadcast);
    else if (message.type === 'infection_start' && slot === room.host && !room.started) {
      const active = room.players.filter(Boolean); if (active.length < 2) return; room.started = true; room.seed = Math.floor(Math.random() * 2147483646) + 1; room.endAt = Date.now() + room.duration; room.releaseAt = Date.now() + room.headStart; room.powerups = new Set([0,1,2,3,4]); room.brokenWindows = new Set();
      for (const entry of active) { entry.infected = false; entry.invincible = false; entry.nightVisionUntil = 0; entry.invisibleUntil = 0; } active[Math.floor(Math.random() * active.length)].infected = true;
      infectionBroadcast(room, { type: 'infection_start', seed: room.seed, endAt: room.endAt, releaseAt: room.releaseAt, players: infectionRoster(room) }); room.timer = setTimeout(() => finishInfection(room, 'survivors'), room.duration);
    } else if (message.type === 'infection_cheat' && room.started) {
      player.invincible = message.invincible === true; duelSend(server, { type: 'infection_cheat_applied', invincible: player.invincible });
    } else if (message.type === 'infection_state' && room.started) {
      if (player.infected && Date.now() < room.releaseAt) return;
      player.x = Math.max(0, Math.min(1, Number(message.x) || player.x)); player.y = Math.max(0, Math.min(1, Number(message.y) || player.y)); infectionBroadcast(room, { type: 'infection_state', id: slot, x: player.x, y: player.y, angle: Number(message.angle) || 0 }, server);
    } else if (message.type === 'infection_shot' && room.started && !player.infected) infectionBroadcast(room, { type: 'infection_shot', id: slot, x: Number(message.x) || player.x, y: Number(message.y) || player.y, angle: Number(message.angle) || 0 }, server);
    else if (message.type === 'infection_hit' && room.started && !player.infected) { const target = room.players[Number(message.target)]; if (target?.infected && Date.now() >= room.releaseAt) infectionRespawn(room, target); }
    else if (message.type === 'infection_window_hit' && room.started && !player.infected) { const window = Number(message.window); if (!Number.isInteger(window) || window < 0 || window > 3 || room.brokenWindows.has(window)) return; room.brokenWindows.add(window); infectionBroadcast(room, { type: 'infection_window_broken', window }); }
    else if (message.type === 'infection_powerup_claim' && room.started && !player.infected) {
      const powerup = Number(message.powerup); if (!Number.isInteger(powerup) || !room.powerups.has(powerup)) return; room.powerups.delete(powerup); const kind = powerup === 4 ? 'invisibility' : powerup % 2 ? 'teleport' : 'nightvision';
      if (kind === 'nightvision') { player.nightVisionUntil = Date.now() + 30000; infectionBroadcast(room, { type: 'infection_powerup', powerup, kind, player: slot, until: player.nightVisionUntil, players: infectionRoster(room) }); }
      else if (kind === 'invisibility') { player.invisibleUntil = Date.now() + 3000; infectionBroadcast(room, { type: 'infection_powerup', powerup, kind, player: slot, until: player.invisibleUntil, players: infectionRoster(room) }); }
      else { const targets = room.players.filter(entry => entry && entry.id !== slot); if (!targets.length) { room.powerups.add(powerup); return; } const target = targets[Math.floor(Math.random() * targets.length)], oldX = player.x, oldY = player.y; player.x = target.x; player.y = target.y; target.x = oldX; target.y = oldY; infectionBroadcast(room, { type: 'infection_powerup', powerup, kind, player: slot, target: target.id, playerX: player.x, playerY: player.y, targetX: target.x, targetY: target.y, players: infectionRoster(room) }); }
    }
    else if (message.type === 'infection_contact' && room.started && player.infected) {
      const target = room.players[Number(message.target)], now = Date.now(); if (now < room.releaseAt || !target || target.infected || target.invincible || now < player.contactAt || Math.hypot(player.x - target.x, player.y - target.y) > .09) return;
      player.contactAt = now + 800; target.infected = true; target.nightVisionUntil = 0; target.invisibleUntil = 0; infectionBroadcast(room, { type: 'infection_convert', target: target.id, source: slot, players: infectionRoster(room) }); infectionRespawn(room, player);
      if (!room.players.some(entry => entry && !entry.infected)) finishInfection(room, 'infected');
    }
  });
  server.addEventListener('close', () => { if (room.players[slot]?.socket !== server) return; room.players[slot] = null; if (room.host === slot) room.host = room.players.findIndex(Boolean); if (room.started && !room.players.some(entry => entry && !entry.infected)) finishInfection(room, 'infected'); infectionBroadcast(room, { type: 'infection_lobby', players: infectionRoster(room), host: room.host }); if (!room.players.some(Boolean)) { clearTimeout(room.timer); infectionRooms.delete(roomCode); } });
  return true;
}

function bombFinishOrCooldown(room, eliminated) {
  room.holder = -1; room.endAt = 0;
  bombBroadcast(room, { type: 'bomb_exploded', eliminated, players: bombRoster(room) });
  const alive = room.players.filter(player => player?.alive);
  if (alive.length <= 1) { room.started = false; bombBroadcast(room, { type: 'bomb_game_over', winner: alive[0]?.id ?? -1, players: bombRoster(room) }); return; }
  room.cooldownEnd = Date.now() + room.cooldownMs; bombBroadcast(room, { type: 'bomb_cooldown', endAt: room.cooldownEnd, players: bombRoster(room) });
  room.timer = setTimeout(() => bombAssign(room), room.cooldownMs);
}

function bombAssign(room) {
  if (!room.started) return;
  const alive = room.players.filter(player => player?.alive); if (alive.length <= 1) return bombFinishOrCooldown(room, -1);
  const selected = alive[Math.floor(Math.random() * alive.length)]; room.holder = selected.id; room.endAt = Date.now() + room.bombMs; room.cooldownEnd = 0;
  bombBroadcast(room, { type: 'bomb_assigned', holder: room.holder, endAt: room.endAt, players: bombRoster(room) });
  clearTimeout(room.timer); room.timer = setTimeout(() => { const holder = room.players[room.holder]; if (holder?.alive) holder.alive = false; bombFinishOrCooldown(room, room.holder); }, room.bombMs);
}

export function bombRoomAvailable(roomCode) {
  const room = bombRooms.get(roomCode); return !room || (!room.started && room.players.filter(Boolean).length < 5);
}

export function attachBombSocket(roomCode, playerName, server, options = {}) {
  let room = bombRooms.get(roomCode);
  if (!room) { room = { code: roomCode, players: [null, null, null, null, null], host: -1, started: false, holder: -1, endAt: 0, cooldownEnd: 0, timer: null, seed: 0, nextSnowball: 1, snowballs: new Map(), powerups: new Set(), bombMs: options.bombMs || 30000, cooldownMs: options.cooldownMs || 5000 }; bombRooms.set(roomCode, room); }
  if (room.started) return false;
  const slot = room.players.findIndex(player => !player); if (slot < 0) return false;
  const player = { socket: server, id: slot, name: playerName, alive: true, x: slot % 2 ? .82 : .18, y: .2 + slot * .14, snowballReadyAt: 0, slowUntil: 0, invisibleUntil: 0, speedUntil: 0, lastDashAt: 0, lastChatAt: 0 };
  room.players[slot] = player; if (room.host < 0) room.host = slot;
  duelSend(server, { type: 'bomb_welcome', id: slot, room: roomCode, host: slot === room.host });
  bombBroadcast(room, { type: 'bomb_lobby', players: bombRoster(room), host: room.host });
  server.addEventListener('message', event => {
    let message; try { message = JSON.parse(event.data); } catch { return; }
    if (message.type === 'chat') relayRoomChat(room, player, message, bombBroadcast);
    else if (message.type === 'bomb_start' && slot === room.host && !room.started) {
      const active = room.players.filter(Boolean); if (active.length < 2) return;
      room.started = true; room.seed = Math.floor(Math.random() * 2147483646) + 1; room.powerups = new Set([0, 1, 2, 3, 4]); for (const entry of active) { entry.alive = true; entry.slowUntil = 0; entry.invisibleUntil = 0; entry.speedUntil = 0; entry.snowballReadyAt = 0; }
      bombBroadcast(room, { type: 'bomb_match_start', seed: room.seed, players: bombRoster(room) }); setTimeout(() => bombAssign(room), 500);
    } else if (message.type === 'bomb_state' && room.started && player.alive) {
      player.x = Math.max(0, Math.min(1, Number(message.x) || 0)); player.y = Math.max(0, Math.min(1, Number(message.y) || 0));
      bombBroadcast(room, { type: 'bomb_state', id: slot, x: player.x, y: player.y, angle: Number(message.angle) || 0 }, server);
    } else if (message.type === 'bomb_dash' && room.started && player.alive) {
      const now = Date.now(); if (now - player.lastDashAt < 120) return; player.lastDashAt = now;
      bombBroadcast(room, { type: 'bomb_dash', id: slot, x: Math.max(0, Math.min(1, Number(message.x) || player.x)), y: Math.max(0, Math.min(1, Number(message.y) || player.y)), angle: Number(message.angle) || 0 }, server);
    } else if (message.type === 'bomb_pass' && room.started && room.holder === slot && player.alive) {
      const target = room.players[Number(message.target)]; if (!target?.alive || target.id === slot) return;
      if (Math.hypot(player.x - target.x, player.y - target.y) > .18) return;
      room.holder = target.id; bombBroadcast(room, { type: 'bomb_passed', holder: room.holder, endAt: room.endAt, from: slot });
    } else if (message.type === 'bomb_snowball' && room.started && player.alive && room.holder !== slot) {
      const now = Date.now(), target = room.players[room.holder]; if (!target?.alive || now < player.snowballReadyAt) return;
      player.snowballReadyAt = now + BOMB_SNOWBALL_COOLDOWN; const id = room.nextSnowball++;
      room.snowballs.set(id, { from: slot, target: target.id, expires: now + 2200 });
      bombBroadcast(room, { type: 'bomb_snowball', id, from: slot, target: target.id, x: player.x, y: player.y, angle: Number(message.angle) || 0, readyAt: player.snowballReadyAt });
      setTimeout(() => room.snowballs.delete(id), 2300);
    } else if (message.type === 'bomb_snowball_hit' && room.started) {
      const shot = room.snowballs.get(Number(message.id)); if (!shot || shot.from !== slot || shot.expires < Date.now()) return;
      const target = room.players[shot.target]; if (!target?.alive) return; room.snowballs.delete(Number(message.id)); target.slowUntil = Date.now() + BOMB_SLOW_DURATION;
      bombBroadcast(room, { type: 'bomb_snowball_hit', id: Number(message.id), target: target.id, slowUntil: target.slowUntil });
    } else if (message.type === 'bomb_snowball_window' && room.started) {
      const id = Number(message.id), window = Number(message.window), shot = room.snowballs.get(id);
      if (!shot || shot.from !== slot || shot.expires < Date.now() || !Number.isInteger(window) || window < 0 || window > 32) return;
      room.snowballs.delete(id); bombBroadcast(room, { type: 'bomb_window_broken', id, window });
    } else if (message.type === 'bomb_powerup_claim' && room.started && player.alive) {
      const powerup = Number(message.powerup); if (!Number.isInteger(powerup) || !room.powerups.has(powerup)) return;
      const kind = powerup === 4 ? 'swap' : powerup % 2 ? 'speed' : 'invisibility';
      if (kind === 'swap') {
        const targets = room.players.filter(entry => entry?.alive && entry.id !== slot); if (!targets.length) return;
        const target = targets[Math.floor(Math.random() * targets.length)], oldX = player.x, oldY = player.y;
        room.powerups.delete(powerup); player.x = target.x; player.y = target.y; target.x = oldX; target.y = oldY;
        bombBroadcast(room, { type: 'bomb_powerup', powerup, player: slot, target: target.id, kind, playerX: player.x, playerY: player.y, targetX: target.x, targetY: target.y });
      } else {
        room.powerups.delete(powerup); const until = Date.now() + 3000;
        if (kind === 'speed') player.speedUntil = until; else player.invisibleUntil = until;
        bombBroadcast(room, { type: 'bomb_powerup', powerup, player: slot, kind, until });
      }
    }
  });
  server.addEventListener('close', () => {
    if (room.players[slot]?.socket !== server) return; const wasHolder = room.holder === slot; room.players[slot] = null;
    if (room.host === slot) room.host = room.players.findIndex(Boolean);
    if (room.started) {
      if (wasHolder) { clearTimeout(room.timer); bombFinishOrCooldown(room, slot); }
      else { const alive = room.players.filter(entry => entry?.alive); if (alive.length <= 1) { clearTimeout(room.timer); room.started = false; bombBroadcast(room, { type: 'bomb_game_over', winner: alive[0]?.id ?? -1, players: bombRoster(room) }); } }
    }
    bombBroadcast(room, { type: 'bomb_lobby', players: bombRoster(room), host: room.host });
    if (!room.players.some(Boolean)) { clearTimeout(room.timer); bombRooms.delete(roomCode); }
  });
  return true;
}

export function duelRoomAvailable(roomCode) {
  const room = duelRooms.get(roomCode);
  return !room || !room.players[0] || !room.players[1];
}

export function attachDuelSocket(roomCode, playerName, server) {
  let room = duelRooms.get(roomCode);
  if (!room) {
    room = { code: roomCode, players: [null, null], scores: [0, 0], round: 0, seed: 0, active: false, brokenWindows: new Set(), consumedItems: new Set() };
    duelRooms.set(roomCode, room);
  }
  const slot = room.players[0] ? room.players[1] ? -1 : 1 : 0;
  if (slot < 0) return false;
  const player = { socket: server, id: slot, name: playerName, health: DUEL_MAX_HEALTH, maxHealth: DUEL_MAX_HEALTH, invincible: false, damage: 1, lastDashAt: 0, lastChatAt: 0 };
  room.players[slot] = player;
  duelSend(server, { type: 'welcome', id: slot, room: roomCode });
  duelBroadcast(room, { type: 'lobby', players: room.players.map(entry => entry?.name || null) });

  if (room.players[0] && room.players[1]) {
    room.scores = [0, 0]; room.round = 1; room.seed = Math.floor(Math.random() * 2147483646) + 1; room.active = true; room.brokenWindows = new Set(); room.consumedItems = new Set();
    for (const entry of room.players) entry.health = entry.maxHealth;
    duelBroadcast(room, { type: 'match_start', seed: room.seed, round: room.round, scores: room.scores, names: room.players.map(entry => entry.name), health: room.players.map(entry => entry.health), maxHealth: room.players.map(entry => entry.maxHealth) });
  }

  server.addEventListener('message', event => {
    let message; try { message = JSON.parse(event.data); } catch { return; }
    if (message.type === 'chat') relayRoomChat(room, player, message, duelBroadcast);
    else if (message.type === 'state') {
      duelBroadcast(room, { type: 'state', id: slot, x: Number(message.x) || 0, y: Number(message.y) || 0, angle: Number(message.angle) || 0, weapon: String(message.weapon || 'pulse'), armed: message.armed !== false }, server);
    } else if (message.type === 'dash' && room.active) {
      const now = Date.now(); if (now - player.lastDashAt < 120) return; player.lastDashAt = now;
      duelBroadcast(room, { type: 'dash', id: slot, x: Math.max(0, Math.min(1, Number(message.x) || 0)), y: Math.max(0, Math.min(1, Number(message.y) || 0)), angle: Number(message.angle) || 0 }, server);
    } else if (message.type === 'shot' && room.active) {
      duelBroadcast(room, { type: 'shot', id: slot, x: Number(message.x) || 0, y: Number(message.y) || 0, angle: Number(message.angle) || 0, weapon: String(message.weapon || 'pulse') }, server);
    } else if (message.type === 'item_claim' && room.active) {
      const item = Number(message.item); if (!Number.isInteger(item) || item < 0 || item > 7 || room.consumedItems.has(item)) { duelSend(server, { type: 'item_rejected', item }); return; }
      const kind = item < 3 ? 'heal' : 'weapon';
      if (kind === 'heal' && player.health >= player.maxHealth) { duelSend(server, { type: 'item_rejected', item }); return; }
      room.consumedItems.add(item); if (kind === 'heal') player.health = Math.min(player.maxHealth, player.health + DUEL_HEAL_AMOUNT);
      duelBroadcast(room, { type: 'item_collected', item, kind, player: slot });
      if (kind === 'heal') duelBroadcast(room, { type: 'health', health: room.players.map(entry => entry?.health || 0), maxHealth: room.players.map(entry => entry?.maxHealth || DUEL_MAX_HEALTH) });
    } else if (message.type === 'window_hit' && room.active) {
      const window = Number(message.window); if (!Number.isInteger(window) || window < 0 || window > 1 || room.brokenWindows.has(window)) return;
      room.brokenWindows.add(window); duelBroadcast(room, { type: 'window_broken', window });
    } else if (message.type === 'cheat' && room.active) {
      player.maxHealth = Math.max(1, Math.min(1000, Number(message.maxHealth) || DUEL_MAX_HEALTH));
      player.health = Math.max(1, Math.min(player.maxHealth, Number(message.health) || player.maxHealth));
      player.invincible = message.invincible === true; player.damage = Math.max(.1, Math.min(10, Number(message.damage) || 1));
      duelBroadcast(room, { type: 'health', health: room.players.map(entry => entry?.health || 0), maxHealth: room.players.map(entry => entry?.maxHealth || DUEL_MAX_HEALTH) });
    } else if (message.type === 'hit' && room.active) {
      const target = room.players[1 - slot]; if (!target) return;
      if (target.invincible) return;
      const baseDamage = message.splash && message.weapon === 'plasma' ? DUEL_PLASMA_SPLASH_DAMAGE : DUEL_DAMAGE[message.weapon];
      const damage = baseDamage * player.damage; if (!damage) return;
      target.health = Math.max(0, target.health - damage);
      duelBroadcast(room, { type: 'health', health: room.players.map(entry => entry?.health || 0), maxHealth: room.players.map(entry => entry?.maxHealth || DUEL_MAX_HEALTH) });
      if (target.health <= 0) {
        room.scores[slot]++; room.active = false;
        if (room.scores[slot] >= 5) {
          duelBroadcast(room, { type: 'match_over', winner: slot, scores: room.scores });
        } else {
          room.round++; room.seed = (room.seed + 2654435769) >>> 0; room.brokenWindows = new Set(); room.consumedItems = new Set();
          for (const entry of room.players) entry.health = entry.maxHealth;
          room.active = true;
          duelBroadcast(room, { type: 'round_reset', killer: slot, seed: room.seed, round: room.round, scores: room.scores, health: room.players.map(entry => entry.health), maxHealth: room.players.map(entry => entry.maxHealth) });
        }
      }
    }
  });
  server.addEventListener('close', () => {
    if (room.players[slot]?.socket === server) room.players[slot] = null;
    room.active = false; duelBroadcast(room, { type: 'opponent_left' });
    if (!room.players[0] && !room.players[1]) duelRooms.delete(roomCode);
  });
  return true;
}

function openDuelSocket(request, url) {
  if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket upgrade required', { status: 426 });
  const roomCode = (url.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const playerName = (url.searchParams.get('name') || 'PLAYER').toUpperCase().replace(/[^A-Z0-9 _-]/g, '').slice(0, 16) || 'PLAYER';
  if (!roomCode) return new Response('Room code required', { status: 400 });
  if (url.searchParams.get('mode') === 'bomb') {
    if (!bombRoomAvailable(roomCode)) return new Response('Room is full or already playing', { status: 409 });
    const pair = new WebSocketPair(); const client = pair[0], server = pair[1]; server.accept(); attachBombSocket(roomCode, playerName, server);
    return new Response(null, { status: 101, webSocket: client });
  }
  if (url.searchParams.get('mode') === 'infection') { if (!infectionRoomAvailable(roomCode)) return new Response('Room is full or already playing', { status: 409 }); const pair = new WebSocketPair(); const client = pair[0], server = pair[1]; server.accept(); attachInfectionSocket(roomCode, playerName, server); return new Response(null, { status: 101, webSocket: client }); }
  if (!duelRoomAvailable(roomCode)) return new Response('Room is full', { status: 409 });
  const pair = new WebSocketPair();
  const client = pair[0], server = pair[1]; server.accept(); attachDuelSocket(roomCode, playerName, server);
  return new Response(null, { status: 101, webSocket: client });
}

export default {
  async fetch(request, env, ctx) {
    void env;
    void ctx;
    const url = new URL(request.url);
    if (url.pathname === '/multiplayer') return openDuelSocket(request, url);
    if (url.pathname === '/health') return new Response('ok');
    if (url.pathname !== '/') return new Response('Not found', { status: 404 });
    return new Response(page, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=300',
        'x-content-type-options': 'nosniff'
      }
    });
  }
};
