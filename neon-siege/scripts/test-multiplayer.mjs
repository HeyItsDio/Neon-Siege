import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const port = 4300 + Math.floor(Math.random() * 500);
const server = spawn(process.execPath, ['scripts/dev.mjs'], { cwd: new URL('..', import.meta.url), env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), NEON_TEST_BOMB_TIMERS: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });

function waitForServer() {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('local duel server did not start')), 5000);
    server.stdout.on('data', chunk => { if (chunk.toString().includes('Neon Siege is live')) { clearTimeout(timer); resolve(); } });
    server.once('exit', code => { clearTimeout(timer); reject(new Error('local duel server exited with ' + code)); });
  });
}

function messageQueue(socket) {
  const messages = [], waiters = [];
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data); messages.push(message);
    for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].type === message.type && waiters[i].predicate(message)) { const waiter = waiters.splice(i, 1)[0]; clearTimeout(waiter.timer); waiter.resolve(message); }
  });
  return {
    wait(type, predicate = () => true) {
      const existing = messages.find(message => message.type === type && predicate(message)); if (existing) return Promise.resolve(existing);
      return new Promise((resolve, reject) => { const waiter = { type, predicate, resolve, timer: setTimeout(() => { const index = waiters.indexOf(waiter); if (index >= 0) waiters.splice(index, 1); reject(new Error('timed out waiting for ' + type)); }, 5000) }; waiters.push(waiter); });
    },
    clear(type) { for (let i = messages.length - 1; i >= 0; i--) if (messages[i].type === type) messages.splice(i, 1); }
  };
}

try {
  await waitForServer();
  const room = 'TEST' + Math.floor(Math.random() * 9999);
  const first = new WebSocket('ws://127.0.0.1:' + port + '/multiplayer?room=' + room + '&name=ALPHA');
  const second = new WebSocket('ws://127.0.0.1:' + port + '/multiplayer?room=' + room + '&name=BRAVO');
  const firstMessages = messageQueue(first), secondMessages = messageQueue(second);
  const [firstStart, secondStart] = await Promise.all([firstMessages.wait('match_start'), secondMessages.wait('match_start')]);
  assert.deepEqual(firstStart.names, ['ALPHA', 'BRAVO']);
  assert.deepEqual(secondStart.scores, [0, 0]);
  firstMessages.clear('chat'); secondMessages.clear('chat'); second.send(JSON.stringify({ type: 'chat', text: '  Ready   to duel!  ' }));
  const [duelChatA, duelChatB] = await Promise.all([firstMessages.wait('chat'), secondMessages.wait('chat')]); assert.equal(duelChatA.name, 'BRAVO'); assert.equal(duelChatA.text, 'Ready to duel!'); assert.equal(duelChatB.text, duelChatA.text, '1v1 chat should reach the sender and opponent');
  firstMessages.clear('window_broken'); secondMessages.clear('window_broken'); first.send(JSON.stringify({ type: 'window_hit', window: 0 }));
  const [firstGlass, secondGlass] = await Promise.all([firstMessages.wait('window_broken'), secondMessages.wait('window_broken')]);
  assert.equal(firstGlass.window, 0); assert.equal(secondGlass.window, 0, 'broken duel glass should be synchronized to both players');
  firstMessages.clear('item_collected'); secondMessages.clear('item_collected'); first.send(JSON.stringify({ type: 'item_claim', item: 3 }));
  const [firstPickup, secondPickup] = await Promise.all([firstMessages.wait('item_collected'), secondMessages.wait('item_collected')]);
  assert.equal(firstPickup.item, 3); assert.equal(secondPickup.item, 3, 'a collected duel pickup should disappear for both players');
  secondMessages.clear('item_rejected'); second.send(JSON.stringify({ type: 'item_claim', item: 3 }));
  const rejectedPickup = await secondMessages.wait('item_rejected'); assert.equal(rejectedPickup.item, 3, 'a consumed pickup cannot be collected twice');
  firstMessages.clear('health'); first.send(JSON.stringify({ type: 'cheat', health: 60, maxHealth: 60, invincible: false, damage: 2 }));
  const cheatHealth = await firstMessages.wait('health'); assert.deepEqual(cheatHealth.health, [60, 50], 'only the sender should receive custom multiplayer health');

  secondMessages.clear('state'); first.send(JSON.stringify({ type: 'state', x: .25, y: .5, angle: 1, weapon: 'pulse', armed: true }));
  const relayedState = await secondMessages.wait('state'); assert.equal(relayedState.id, 0); assert.equal(relayedState.x, .25);
  secondMessages.clear('dash'); first.send(JSON.stringify({ type: 'dash', x: .25, y: .5, angle: 1 }));
  const relayedDash = await secondMessages.wait('dash'); assert.equal(relayedDash.id, 0); assert.equal(relayedDash.x, .25, 'duel dash effects should be relayed to the other player');

  for (let round = 1; round <= 5; round++) {
    const terminal = round === 5 ? 'match_over' : 'round_reset'; firstMessages.clear(terminal);
    if (round === 1) {
      firstMessages.clear('health'); first.send(JSON.stringify({ type: 'hit', weapon: 'pulse' }));
      const pulseHit = await firstMessages.wait('health'); assert.equal(pulseHit.health[1], 42, 'the sender-only damage override should multiply Pulse damage');
    }
    for (let hit = 0; hit < 2; hit++) first.send(JSON.stringify({ type: 'hit', weapon: 'rail' }));
    const result = await firstMessages.wait(terminal);
    assert.equal(result.scores[0], round);
  }
  first.close(); second.close();

  const bombRoom = 'BOMB' + Math.floor(Math.random() * 9999), bombSockets = [], bombQueues = [];
  for (let index = 0; index < 5; index++) {
    if (index === 4) bombQueues[0].clear('bomb_lobby');
    const socket = new WebSocket('ws://127.0.0.1:' + port + '/multiplayer?mode=bomb&room=' + bombRoom + '&name=P' + (index + 1));
    const queue = messageQueue(socket); bombSockets.push(socket); bombQueues.push(queue); await queue.wait('bomb_welcome');
  }
  const lobby = await bombQueues[0].wait('bomb_lobby', message => message.players.filter(Boolean).length === 5); assert.equal(lobby.players.filter(Boolean).length, 5, 'Pass the Bomb should accept five players');
  bombQueues[0].clear('chat'); bombQueues[4].clear('chat'); bombSockets[4].send(JSON.stringify({ type: 'chat', text: 'Pass it!' }));
  const [bombChatA, bombChatE] = await Promise.all([bombQueues[0].wait('chat'), bombQueues[4].wait('chat')]); assert.equal(bombChatA.name, 'P5'); assert.equal(bombChatE.text, 'Pass it!', 'Pass the Bomb chat should reach every room member');
  bombSockets[0].send(JSON.stringify({ type: 'bomb_start' }));
  const bombStart = await bombQueues[0].wait('bomb_match_start'); assert.equal(bombStart.players.filter(Boolean).length, 5);
  bombQueues[1].clear('bomb_dash'); bombSockets[0].send(JSON.stringify({ type: 'bomb_dash', x: .2, y: .3, angle: .5 }));
  const bombDash = await bombQueues[1].wait('bomb_dash'); assert.equal(bombDash.id, 0); assert.equal(bombDash.x, .2, 'Pass the Bomb dash effects should be relayed to other players');
  const assigned = await bombQueues[0].wait('bomb_assigned'), holder = assigned.holder, target = holder === 0 ? 1 : 0, snowShooter = holder === 4 ? 3 : 4;
  for (const type of ['bomb_snowball', 'bomb_snowball_hit']) bombQueues[0].clear(type);
  bombSockets[snowShooter].send(JSON.stringify({ type: 'bomb_state', x: .4, y: .5, angle: 0 })); bombSockets[holder].send(JSON.stringify({ type: 'bomb_state', x: .55, y: .5, angle: 0 }));
  await new Promise(resolve => setTimeout(resolve, 25)); bombSockets[snowShooter].send(JSON.stringify({ type: 'bomb_snowball', angle: 0 }));
  const snowball = await bombQueues[0].wait('bomb_snowball'); assert.equal(snowball.target, holder, 'only the bomb holder should be targeted by snowballs'); assert.ok(snowball.readyAt > Date.now(), 'snowballs should start a high cooldown');
  bombSockets[snowShooter].send(JSON.stringify({ type: 'bomb_snowball_hit', id: snowball.id }));
  const slowed = await bombQueues[0].wait('bomb_snowball_hit'); assert.equal(slowed.target, holder); assert.ok(slowed.slowUntil > Date.now(), 'a confirmed snowball hit should apply a timed slow');
  const glassShooter = [0, 1, 2, 3, 4].find(id => id !== holder && id !== snowShooter);
  bombQueues[0].clear('bomb_snowball'); bombSockets[glassShooter].send(JSON.stringify({ type: 'bomb_snowball', angle: 0 }));
  const glassBall = await bombQueues[0].wait('bomb_snowball', message => message.from === glassShooter);
  bombSockets[glassShooter].send(JSON.stringify({ type: 'bomb_snowball_window', id: glassBall.id, window: 0 }));
  const brokenWindow = await bombQueues[0].wait('bomb_window_broken'); assert.equal(brokenWindow.window, 0, 'a valid snowball should break the same window for every player');
  bombQueues[0].clear('bomb_powerup'); bombSockets[0].send(JSON.stringify({ type: 'bomb_powerup_claim', powerup: 0 }));
  const cloak = await bombQueues[0].wait('bomb_powerup'); assert.equal(cloak.kind, 'invisibility'); assert.equal(cloak.player, 0); assert.ok(cloak.until > Date.now(), 'cloak pickups should last three seconds');
  bombQueues[0].clear('bomb_powerup'); bombSockets[1].send(JSON.stringify({ type: 'bomb_powerup_claim', powerup: 1 }));
  const speedBoost = await bombQueues[0].wait('bomb_powerup'); assert.equal(speedBoost.kind, 'speed'); assert.equal(speedBoost.player, 1); assert.ok(speedBoost.until > Date.now(), 'speed pickups should last three seconds');
  const positions = Array.from({ length: 5 }, (_, id) => ({ x: .12 + id * .16, y: .25 + id * .08 }));
  for (let id = 0; id < 5; id++) bombSockets[id].send(JSON.stringify({ type: 'bomb_state', ...positions[id], angle: 0 }));
  await new Promise(resolve => setTimeout(resolve, 30)); bombQueues[0].clear('bomb_powerup'); bombSockets[2].send(JSON.stringify({ type: 'bomb_powerup_claim', powerup: 4 }));
  const swapped = await bombQueues[0].wait('bomb_powerup'); assert.equal(swapped.kind, 'swap'); assert.equal(swapped.player, 2); assert.notEqual(swapped.target, 2);
  assert.equal(swapped.playerX, positions[swapped.target].x, 'the collector should move to the selected player position'); assert.equal(swapped.targetX, positions[2].x, 'the selected player should move to the collector position');
  for (const type of ['bomb_passed', 'bomb_exploded', 'bomb_cooldown', 'bomb_assigned']) bombQueues[0].clear(type);
  bombSockets[holder].send(JSON.stringify({ type: 'bomb_state', x: .5, y: .5, angle: 0 })); bombSockets[target].send(JSON.stringify({ type: 'bomb_state', x: .53, y: .5, angle: 0 }));
  await new Promise(resolve => setTimeout(resolve, 40)); bombSockets[holder].send(JSON.stringify({ type: 'bomb_pass', target }));
  const passed = await bombQueues[0].wait('bomb_passed'); assert.equal(passed.holder, target, 'the holder should pass the bomb to a nearby player'); assert.equal(passed.endAt, assigned.endAt, 'passing must not reset the bomb timer');
  const exploded = await bombQueues[0].wait('bomb_exploded'); assert.equal(exploded.eliminated, target, 'the player still holding the bomb at expiry should be eliminated');
  const cooldown = await bombQueues[0].wait('bomb_cooldown'); assert.ok(cooldown.endAt > Date.now(), 'an elimination should begin the configured cooldown');
  const reassigned = await bombQueues[0].wait('bomb_assigned'); assert.notEqual(reassigned.holder, target, 'the next bomb must be assigned to a surviving player');
  for (const socket of bombSockets) socket.close();

  const infectionRoom = 'WOOD' + Math.floor(Math.random() * 9999);
  const infectionA = new WebSocket('ws://127.0.0.1:' + port + '/multiplayer?mode=infection&room=' + infectionRoom + '&name=ASH');
  const infectionAQ = messageQueue(infectionA); await infectionAQ.wait('infection_welcome');
  const infectionB = new WebSocket('ws://127.0.0.1:' + port + '/multiplayer?mode=infection&room=' + infectionRoom + '&name=BIRCH');
  const infectionBQ = messageQueue(infectionB); await infectionBQ.wait('infection_welcome');
  infectionAQ.clear('chat'); infectionBQ.clear('chat'); infectionA.send(JSON.stringify({ type: 'chat', text: 'Stay together' }));
  const [infectionChatA, infectionChatB] = await Promise.all([infectionAQ.wait('chat'), infectionBQ.wait('chat')]); assert.equal(infectionChatA.name, 'ASH'); assert.equal(infectionChatB.text, 'Stay together', 'Infection chat should reach every room member');
  infectionA.send(JSON.stringify({ type: 'infection_start' })); const infectionStart = await infectionAQ.wait('infection_start');
  assert.equal(infectionStart.players.filter(Boolean).length, 2); assert.equal(infectionStart.players.filter(entry => entry?.infected).length, 1, 'exactly one player should begin infected'); assert.ok(infectionStart.endAt - Date.now() > 299000, 'infection should start a five-minute timer'); assert.ok(infectionStart.releaseAt > Date.now(), 'survivors should receive a server-timed head start');
  const infected = infectionStart.players.find(entry => entry?.infected).id, survivor = 1 - infected, sockets = [infectionA, infectionB], queues = [infectionAQ, infectionBQ];
  queues[survivor].clear('infection_cheat_applied'); sockets[survivor].send(JSON.stringify({ type: 'infection_cheat', invincible: true }));
  const infectionCheat = await queues[survivor].wait('infection_cheat_applied'); assert.equal(infectionCheat.invincible, true, 'Infection cheat settings should apply only to the player who sent them');
  queues[survivor].clear('infection_cheat_applied'); sockets[survivor].send(JSON.stringify({ type: 'infection_cheat', invincible: false })); await queues[survivor].wait('infection_cheat_applied');
  infectionAQ.clear('infection_window_broken'); infectionBQ.clear('infection_window_broken'); sockets[survivor].send(JSON.stringify({ type: 'infection_window_hit', window: 0 }));
  const [infectionGlassA, infectionGlassB] = await Promise.all([infectionAQ.wait('infection_window_broken'), infectionBQ.wait('infection_window_broken')]); assert.equal(infectionGlassA.window, 0); assert.equal(infectionGlassB.window, 0, 'one survivor shot should break cabin glass for every player');
  infectionAQ.clear('infection_powerup'); infectionBQ.clear('infection_powerup'); sockets[survivor].send(JSON.stringify({ type: 'infection_powerup_claim', powerup: 0 }));
  const [nightA, nightB] = await Promise.all([infectionAQ.wait('infection_powerup'), infectionBQ.wait('infection_powerup')]); assert.equal(nightA.kind, 'nightvision'); assert.equal(nightB.powerup, 0, 'infection pickups should disappear for every player'); assert.ok(nightA.until > Date.now() + 29000, 'night vision should last thirty seconds');
  infectionAQ.clear('infection_powerup'); infectionBQ.clear('infection_powerup'); sockets[survivor].send(JSON.stringify({ type: 'infection_powerup_claim', powerup: 1 }));
  const [teleportA, teleportB] = await Promise.all([infectionAQ.wait('infection_powerup'), infectionBQ.wait('infection_powerup')]); assert.equal(teleportA.kind, 'teleport'); assert.equal(teleportA.target, infected, 'a teleport pickup should be able to select an infected player'); assert.equal(teleportA.playerX, infectionStart.players[infected].x); assert.equal(teleportA.targetX, infectionStart.players[survivor].x, 'teleport should exchange both player positions'); assert.equal(teleportB.powerup, 1, 'the teleport pickup should disappear for every player');
  infectionAQ.clear('infection_powerup'); infectionBQ.clear('infection_powerup'); sockets[survivor].send(JSON.stringify({ type: 'infection_powerup_claim', powerup: 4 }));
  const [invisibleA, invisibleB] = await Promise.all([infectionAQ.wait('infection_powerup'), infectionBQ.wait('infection_powerup')]); assert.equal(invisibleA.kind, 'invisibility'); assert.equal(invisibleB.powerup, 4, 'the invisibility pickup should disappear for every player'); assert.ok(invisibleA.until > Date.now() + 2900, 'Infection invisibility should last three seconds');
  await new Promise(resolve => setTimeout(resolve, 25)); sockets[infected].send(JSON.stringify({ type: 'infection_state', x: .5, y: .5, angle: 0 })); sockets[survivor].send(JSON.stringify({ type: 'infection_state', x: .52, y: .5, angle: 0 })); await new Promise(resolve => setTimeout(resolve, 30));
  queues[0].clear('infection_convert'); queues[0].clear('infection_end'); sockets[infected].send(JSON.stringify({ type: 'infection_contact', target: survivor }));
  const converted = await queues[0].wait('infection_convert'); assert.equal(converted.target, survivor, 'infected contact should convert a survivor');
  const infectionEnd = await queues[0].wait('infection_end'); assert.equal(infectionEnd.winner, 'infected', 'infected should win when no survivors remain'); infectionA.close(); infectionB.close();
  console.log('Multiplayer WebSocket integration test passed');
} finally {
  server.kill('SIGTERM');
}
