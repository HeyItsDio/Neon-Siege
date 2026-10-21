# Rocket Football

A 3D rocket-powered car soccer game (in the spirit of Rocket League) written in
pure Python with **pygame** — no OpenGL or other dependencies. The 3D world is
drawn by a small software renderer (perspective projection, near-plane and
screen clipping, flat shading, painter's-algorithm sorting).

## Run

```bash
pip install -r requirements.txt
python main.py
```

## Features

- **Driving physics** – throttle, braking, reverse, grip and powerslides,
  boost with a 0–100 meter and supersonic speed.
- **Jumping & aerials** – variable-height jump, double jump, directional
  dodges/flips (front, back, side, diagonal) and air pitch/yaw/roll control.
- **Ball physics** – gravity, bouncing off floor, walls, ceiling, corner
  chamfers, goal posts and crossbar; Rocket-League style car-ball hits.
- **Goals** – the ball must fully cross the goal line; goal explosion,
  shockwave, slow motion, scorer / own-goal credit, then a new kickoff.
- **Match flow** – 3-2-1 kickoff countdown, randomized kickoff spots,
  match clock (2/3/5 min), "ball must touch the ground at 0:00", sudden-death
  **overtime**, and an end-of-match scoreboard (goals, shots, saves, touches,
  demos) with rematch.
- **Boost pads** – 6 big (100) and 16 small (+12) pads with respawn timers.
- **Demolitions** – hit an opponent at supersonic speed to blow them up;
  they respawn after 3 seconds.
- **Bots** – 1v1, 2v2 or 3v3 with Rookie / Pro / All-Star difficulty. Bots
  predict the ball, line up shots toward the enemy goal, rotate back on
  defence, boost, jump, and flip into the ball.
- **Camera** – smoothed chase cam with toggleable ball cam.
- **HUD** – scoreboard & clock, boost meter, speedometer, minimap,
  off-screen ball arrow, event feed.
- Procedurally generated sound effects and basic gamepad support.

## Controls

| Key | Action |
| --- | --- |
| W / S, Up / Down | Throttle / reverse (in the air: pitch) |
| A / D, Left / Right | Steer (in the air: yaw) |
| Space or right mouse | Jump, press again in the air to double jump |
| Space + direction (in air) | Dodge / flip |
| Left Shift or left mouse | Boost |
| Left Ctrl | Powerslide (in the air: hold to turn A/D into air roll) |
| Q / E | Air roll left / right |
| C | Toggle ball cam |
| Esc / P | Pause menu |

Gamepad (XInput layout): left stick steer, RT/LT throttle/reverse, A jump,
B boost, X powerslide, Y ball cam, Start pause.

## Code layout

| File | Purpose |
| --- | --- |
| `main.py` | Window, menus, input, HUD, game loop |
| `game.py` | Match rules: kickoff, goals, clock, overtime, pads, demos, particles |
| `physics.py` | Arena dimensions, car / ball physics and collisions |
| `ai.py` | Bot driving, shooting, defending and role rotation |
| `render.py` | Software 3D renderer and chase / ball camera |
| `audio.py` | Synthesized sound effects |
| `mathutil.py` | Vector math |
