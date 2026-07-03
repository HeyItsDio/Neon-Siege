import assert from 'node:assert/strict';
import vm from 'node:vm';
import worker from '../worker/index.js';

class Element {
  constructor(id = '') { this.id = id; this.hidden = false; this.style = {}; this.listeners = {}; this.value = 'wall'; this.width = 104; this.height = 104; }
  addEventListener(type, handler) { (this.listeners[type] ||= []).push(handler); }
  dispatch(type, event = {}) { for (const handler of this.listeners[type] || []) handler({ preventDefault() {}, pointerType: 'mouse', clientX: 240, clientY: 220, pointerId: 1, ...event }); }
  getContext() { return context2d; }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; }
  setPointerCapture() {} releasePointerCapture() {} hasPointerCapture() { return false; }
}

const drawingMethods = new Set(['setTransform', 'fillRect', 'strokeRect', 'beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'stroke', 'fill', 'arc', 'ellipse', 'save', 'restore', 'translate', 'rotate', 'scale', 'drawImage', 'fillText', 'closePath', 'setLineDash']);
const context2d = new Proxy({}, { get(target, key) { if (drawingMethods.has(key)) return () => {}; return target[key]; }, set(target, key, value) { target[key] = value; return true; } });
const elements = new Map();
const getElement = selector => {
  const id = selector.startsWith('#') ? selector.slice(1) : selector;
  if (!elements.has(id)) elements.set(id, new Element(id));
  return elements.get(id);
};
const globalListeners = {};
let rafCallback = null;
const response = await worker.fetch(new Request('https://game.test/'));
const html = await response.text();
const multiplayerHttp = await worker.fetch(new Request('https://game.test/multiplayer?room=TEST1'));
assert.equal(multiplayerHttp.status, 426, 'multiplayer endpoint should require a WebSocket upgrade');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert.ok(script, 'embedded game script should exist');
assert.match(html, /id="multiplayerChat"/, 'multiplayer modes should include the shared room chat panel');

const sandbox = {
  console, Uint8Array, Int32Array, Math, Number, Object, Array, String, Infinity,
  __NEON_SIEGE_TEST__: true,
  innerWidth: 960, innerHeight: 640, devicePixelRatio: 1,
  navigator: { hardwareConcurrency: 8, deviceMemory: 8 },
  performance: { now: () => 100 },
  Path2D: class {},
  matchMedia: () => ({ matches: false }),
  document: {
    hidden: false,
    querySelector: getElement,
    createElement: () => new Element(),
    addEventListener(type, handler) { (globalListeners['document:' + type] ||= []).push(handler); }
  },
  addEventListener(type, handler) { (globalListeners[type] ||= []).push(handler); },
  requestAnimationFrame(handler) { rafCallback = handler; return 1; },
  cancelAnimationFrame() {},
  setTimeout
};
sandbox.window = sandbox;
vm.runInNewContext(script, sandbox, { filename: 'neon-siege-embedded.js' });
getElement('#cheatTerminal').hidden = true;
const volatileStress = sandbox.__NEON_TEST_API__.stressVolatile(80);
assert.equal(volatileStress.enemies, 0, 'a maximum-size volatile blast should batch-remove all nearby one-HP enemies');
assert.ok(volatileStress.particles <= 20, 'volatile blast effects should remain tightly capped under maximum enemy pressure');
assert.ok(volatileStress.score > 0, 'batched blast kills should still award score');
const bombEffectStress = sandbox.__NEON_TEST_API__.stressBombEffects(50);
assert.ok(bombEffectStress.particles <= 140, 'repeated bomb explosions should respect the global particle pool cap');
assert.ok(bombEffectStress.rings <= 20, 'repeated bomb explosions should respect the shared shockwave cap');
const bombPassStress = sandbox.__NEON_TEST_API__.stressBombPassEffects(50);
assert.ok(bombPassStress.particles <= 140, 'repeated bomb-pass trails should respect the global particle pool cap');
assert.ok(bombPassStress.rings <= 20, 'repeated bomb-pass arrival pulses should respect the shared ring cap');
const remoteDashStress = sandbox.__NEON_TEST_API__.stressRemoteDashEffects(50);
assert.ok(remoteDashStress.particles <= 140, 'repeated remote dash trails should respect the global particle pool cap');
assert.ok(remoteDashStress.rings <= 20, 'repeated remote dash pulses should respect the shared ring cap');
const novaStress = sandbox.__NEON_TEST_API__.stressNova(80, 100);
assert.equal(novaStress.enemies, 0, 'one Nova blast should batch-process every enemy inside its radius'); assert.ok(novaStress.particles <= 10, 'a repeated Nova detonation should emit only one capped effect'); assert.ok(novaStress.rings <= 1, 'a repeated Nova detonation should emit only one shockwave'); assert.ok(novaStress.score > 0, 'batched Nova kills should still award score');
const novaQueueStress = sandbox.__NEON_TEST_API__.stressNovaQueue(76);
assert.ok(novaQueueStress.particles <= 20, 'only two Nova effects should render in one frame'); assert.ok(novaQueueStress.rings <= 2, 'only two Nova shockwaves should render in one frame'); assert.ok(novaQueueStress.pending <= 74, 'excess Nova blasts should enter the bounded frame queue');
const bombArena = sandbox.__NEON_TEST_API__.bombArenaStats(24681357);
assert.deepEqual([...bombArena.powerups].sort(), ['invisibility', 'invisibility', 'speed', 'speed', 'swap'], 'Pass the Bomb should generate cloak, speed, and position-swap pickups');
const duelLayout = sandbox.__NEON_TEST_API__.duelItemLayout(97531);
assert.equal(duelLayout.length, 8, 'duel arenas should expose three heal and five weapon slots');
assert.equal(new Set(duelLayout).size, 8, 'shared duel item slots should be unique and deterministic');
const infectionArena = sandbox.__NEON_TEST_API__.infectionArenaStats(86420);
assert.equal(infectionArena.width, sandbox.innerWidth * 2, 'Infection should double the map width'); assert.equal(infectionArena.height, sandbox.innerHeight * 2, 'Infection should double the map height');
assert.ok(infectionArena.trees >= 20, 'Infection should generate forest tree cover instead of crates'); assert.ok(infectionArena.woodenWalls >= 6, 'Infection should generate wooden walls'); assert.equal(infectionArena.spawnBlocked, false, 'Infection players should relocate away from trees and walls'); assert.equal(infectionArena.armed, true, 'survivors should start armed');
assert.equal(infectionArena.cabinWindows, 4, 'Infection should generate two windowed cabins'); assert.equal(infectionArena.cabinGlassOneShot, true, 'Infection cabin glass should break from one shot'); assert.equal(infectionArena.cabinEntrances, 4, 'each Infection cabin should have two entrances'); assert.ok(infectionArena.cabinWidth >= 250, 'Infection cabins should use the enlarged footprint'); assert.equal(infectionArena.powerups.length, 5, 'Infection should generate shared night-vision, teleport, and invisibility pickups'); assert.equal(new Set(infectionArena.powerups).size, 5, 'Infection powerups should occupy deterministic unique locations');
assert.ok(sandbox.__NEON_TEST_API__.cheatModes().includes('infection'), 'the ordered cheat phrase should be enabled in Infection');

getElement('#sandboxBtn').dispatch('click');
assert.equal(getElement('#sandboxBar').hidden, false, 'sandbox toolbar should open');
assert.equal(getElement('#hud').hidden, true, 'combat HUD should hide while editing');
getElement('#setPlayerWeapon').value = 'none';
getElement('#setPlayerHealth').value = '250';
getElement('#setPlayerDamage').value = '2';
getElement('#setFireRate').value = '1.5';
getElement('#setProjectileSpeed').value = '1.25';
getElement('#setPlayerSpeed').value = '360';
getElement('#setDashCooldown').value = '4';
getElement('#setEnemyHealth').value = '3';
getElement('#setEnemyDamage').value = '.5';
getElement('#setEnemySpeed').value = '.75';
getElement('#setEnemyProjectileSpeed').value = '1.5';
getElement('#setNoClip').checked = true;
getElement('#setInvincible').checked = true;
getElement('#setInfiniteAmmo').checked = true;
getElement('#setDashEnabled').checked = true;
getElement('#setEnemyProjectiles').checked = true;
getElement('#setExitEnabled').checked = true;

const canvas = getElement('#game');
getElement('#sandboxTool').value = 'crate';
canvas.dispatch('pointerdown', { clientX: 300, clientY: 300 });
for (const tool of ['heal', 'player', 'exit', 'weapon-smg', 'weapon-shotgun', 'weapon-rail', 'weapon-burst', 'weapon-plasma', 'enemy-normal', 'enemy-ranged', 'enemy-brute', 'enemy-bomber']) {
  getElement('#sandboxTool').value = tool;
  canvas.dispatch('pointerdown', { clientX: 400, clientY: 360 });
}
getElement('#sandboxTool').value = 'wall';
canvas.dispatch('pointerdown', { clientX: 320, clientY: 240 });
canvas.dispatch('pointermove', { clientX: 480, clientY: 272 });
for (const handler of globalListeners.pointerup || []) handler({ clientX: 480, clientY: 272 });
getElement('#sandboxTool').value = 'window';
canvas.dispatch('pointerdown', { clientX: 528, clientY: 240 });
canvas.dispatch('pointermove', { clientX: 528, clientY: 384 });
for (const handler of globalListeners.pointerup || []) handler({ clientX: 528, clientY: 384 });
getElement('#sandboxTool').value = 'erase';
canvas.dispatch('pointerdown', { clientX: 300, clientY: 300 });

getElement('#sandboxPlay').dispatch('click');
assert.equal(getElement('#hud').hidden, false, 'combat HUD should show during test play');
assert.equal(getElement('#sandboxEdit').hidden, false, 'edit control should show during test play');
assert.equal(getElement('#sandboxSettings').hidden, true, 'settings should lock while test play is running');
assert.equal(getElement('#weapon').textContent, 'UNARMED', 'unarmed setting should reach the HUD');
assert.equal(getElement('#healthText').textContent, '250 / 250', 'custom health should reach the HUD');
assert.equal(typeof rafCallback, 'function', 'test play should request an animation frame');
rafCallback(117);

getElement('#sandboxEdit').dispatch('click');
assert.equal(getElement('#hud').hidden, true, 'returning to edit should hide combat HUD');
assert.equal(getElement('#sandboxPlay').hidden, false, 'test control should return after editing resumes');
assert.equal(getElement('#sandboxSettings').hidden, false, 'settings should unlock when editing resumes');
getElement('#sandboxBack').dispatch('click');
getElement('#multiplayerBtn').dispatch('click');
assert.equal(getElement('#multiplayerMenu').hidden, false, 'multiplayer should open its own mode hub');
getElement('#openDuel').dispatch('click');
assert.equal(getElement('#multiplayerLobby').hidden, false, 'multiplayer mode should open its room lobby');
assert.match(getElement('#duelStatus').textContent, /ROOM|CODE/, 'multiplayer lobby should explain room setup');
getElement('#practiceDifficulty').value = 'nightmare'; getElement('#practiceStart').dispatch('click');
assert.equal(getElement('#duelScore').hidden, false, 'offline practice should show the first-to-five scoreboard');
assert.match(getElement('#sector').textContent, /OFFLINE PRACTICE/, 'practice should identify the selected offline mode');
assert.equal(sandbox.__NEON_TEST_API__.runtimeStats().playerAlpha, 1, 'duel spawn protection should never make the local player blink');
let practiceNow = 134; for (let frame = 0; frame < 180; frame++) { rafCallback(practiceNow); practiceNow += 17; }
const practiceStats = sandbox.__NEON_TEST_API__.runtimeStats();
assert.ok(practiceStats.practiceDecisions < 90, 'practice AI should cache decisions instead of scanning resources every frame');
assert.ok(practiceStats.bullets <= 76, 'practice projectiles should remain within the global performance cap');
const glassChances = sandbox.__NEON_TEST_API__.practiceBreakChances();
assert.ok(glassChances.every((chance, index) => index === 0 || chance > glassChances[index - 1]), 'glass-breaking likelihood should increase with every difficulty');
getElement('#duelQuit').dispatch('click');
assert.equal(getElement('#startScreen').hidden, false, 'leaving practice should return to mode selection');
getElement('#multiplayerBtn').dispatch('click'); getElement('#openBomb').dispatch('click');
assert.equal(getElement('#bombLobby').hidden, false, 'Pass the Bomb should have a five-player lobby');
getElement('#bombBack').dispatch('click'); getElement('#openInfection').dispatch('click');
assert.equal(getElement('#infectionLobby').hidden, false, 'Infection should have its own multiplayer lobby');
getElement('#infectionBack').dispatch('click'); getElement('#multiplayerBack').dispatch('click');
getElement('#startBtn').dispatch('click'); getElement('#deployBtn').dispatch('click');
for (const character of 'diogo is cool') for (const handler of globalListeners.keydown || []) handler({ key: character, repeat: false, preventDefault() {} });
assert.equal(getElement('#cheatTerminal').hidden, false, 'ordered cheat phrase should open the player terminal in Survivor');
getElement('#cheatWeapon').value = 'rail'; getElement('#cheatHealth').value = '75'; getElement('#cheatMaxHealth').value = '120'; getElement('#cheatSpeed').value = '400';
getElement('#cheatDamage').value = '2'; getElement('#cheatFireRate').value = '2'; getElement('#cheatProjectileSpeed').value = '1.5'; getElement('#cheatDashCooldown').value = '2';
getElement('#cheatInvincible').checked = true; getElement('#cheatNoClip').checked = true; getElement('#cheatInfiniteAmmo').checked = true; getElement('#cheatDashEnabled').checked = true;
getElement('#cheatApply').dispatch('click');
assert.equal(getElement('#cheatTerminal').hidden, true, 'applying player overrides should close the terminal');
assert.equal(getElement('#weapon').textContent, 'RAIL LANCE', 'terminal weapon override should update the HUD');
assert.equal(getElement('#healthText').textContent, '75 / 120', 'terminal health override should update the HUD');
console.log('Game interaction smoke test passed');
