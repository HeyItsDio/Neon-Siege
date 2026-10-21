"""Match logic: kickoffs, goals, timer, overtime, boost pads, particles."""
import math
import random

from mathutil import Vec3
from physics import (Ball, Car, make_boost_pads, collide_car_ball, collide_cars,
                     random_kickoff_spots, FIELD_L, GOAL_W, BALL_RADIUS, CAR_HALF)
from ai import Bot, assign_roles

TEAM_NAMES = ("BLUE", "ORANGE")
TEAM_COLORS = ((45, 125, 255), (255, 135, 30))
BOT_NAMES = ["Rex", "Maverick", "Viper", "Bandit", "Jester", "Sundown",
             "Fury", "Tex", "Goose", "Hound", "Casper", "Marley"]

PHYSICS_DT = 1.0 / 120.0
COUNTDOWN = 3.0
GOAL_PAUSE = 3.2


class Particle:
    __slots__ = ("pos", "vel", "life", "max_life", "color", "size", "gravity")

    def __init__(self, pos, vel, life, color, size, gravity=0.0):
        self.pos = pos
        self.vel = vel
        self.life = life
        self.max_life = life
        self.color = color
        self.size = size
        self.gravity = gravity


class Game:
    def __init__(self, team_size=1, difficulty="Pro", match_minutes=5, human=True):
        self.team_size = team_size
        self.difficulty = difficulty
        self.match_time = match_minutes * 60.0
        self.ball = Ball()
        self.pads = make_boost_pads()
        self.cars = []
        self.bots = []
        self.player = None
        names = BOT_NAMES[:]
        random.shuffle(names)
        for team in (0, 1):
            for i in range(team_size):
                if human and team == 0 and i == 0:
                    car = Car(team, "You", is_ai=False)
                    self.player = car
                else:
                    car = Car(team, names.pop(), is_ai=True)
                    self.bots.append(Bot(car, difficulty))
                self.cars.append(car)
        self.scores = [0, 0]
        self.time_left = self.match_time
        self.overtime = False
        self.overtime_time = 0.0
        self.particles = []
        self.events = []        # (name, data) for audio / ui
        self.feed = []          # [text, ttl]
        self.state = "countdown"
        self.state_t = COUNTDOWN
        self.last_scorer = None
        self.last_goal_team = None
        self.winner = None
        self.time_scale = 1.0
        self.accum = 0.0
        self.end_wait = 0.0
        self.kickoff()

    # -------------------------------------------------------------- state --
    @property
    def frozen(self):
        return self.state == "countdown"

    def kickoff(self):
        self.ball.reset()
        spots = random_kickoff_spots(self.team_size)
        for team in (0, 1):
            cars = [c for c in self.cars if c.team == team]
            for car, (x, z, yaw) in zip(cars, spots):
                if team == 0:
                    car.reset(Vec3(x, 0.0, z), yaw)
                else:
                    car.reset(Vec3(-x, 0.0, -z), yaw + math.pi)
        for pad in self.pads:
            pad.timer = 0.0
        self.state = "countdown"
        self.state_t = COUNTDOWN
        self.time_scale = 1.0
        self.events.append(("countdown", 3))

    def add_feed(self, text):
        self.feed.append([text, 4.0])
        if len(self.feed) > 5:
            self.feed.pop(0)

    # ------------------------------------------------------------- update --
    def update(self, dt):
        """Advance the match by real time dt (seconds)."""
        dt = min(dt, 0.05)
        for f in self.feed:
            f[1] -= dt
        self.feed = [f for f in self.feed if f[1] > 0]

        if self.state == "over":
            self._update_particles(dt)
            return

        for bot in self.bots:
            bot.update(self, dt)
        if self.bots:
            by_team = {0: [b for b in self.bots if b.car.team == 0],
                       1: [b for b in self.bots if b.car.team == 1]}
            assign_roles(by_team, self)

        if self.state == "countdown":
            prev = math.ceil(self.state_t)
            self.state_t -= dt
            now = math.ceil(self.state_t)
            if now != prev and now > 0:
                self.events.append(("countdown", now))
            if self.state_t <= 0.0:
                self.state = "play"
                self.events.append(("go", None))
        elif self.state == "play":
            if self.overtime:
                self.overtime_time += dt
            elif self.time_left > 0.0:
                self.time_left = max(0.0, self.time_left - dt)
            else:
                # time is up: finish when the ball touches the ground
                self.end_wait += dt
                if self.ball.pos.y <= BALL_RADIUS + 0.3 or self.end_wait > 6.0:
                    self._end_regulation()
        elif self.state == "goal":
            self.state_t -= dt
            self.time_scale = 0.35 if self.state_t > GOAL_PAUSE - 1.0 else 1.0
            if self.state_t <= 0.0:
                if self.winner is not None:
                    self.state = "over"
                    self.events.append(("over", self.winner))
                elif self.time_left <= 0.0 and not self.overtime:
                    self._end_regulation()
                else:
                    self.kickoff()

        if self.state == "over":
            return
        self.accum += dt * self.time_scale
        steps = 0
        while self.accum >= PHYSICS_DT and steps < 8:
            self.accum -= PHYSICS_DT
            self._step(PHYSICS_DT)
            steps += 1
        self._update_particles(dt * self.time_scale)

    def _end_regulation(self):
        if self.scores[0] == self.scores[1]:
            if not self.overtime:
                self.overtime = True
                self.add_feed("OVERTIME! Next goal wins")
                self.events.append(("overtime", None))
                self.kickoff()
        else:
            self.winner = 0 if self.scores[0] > self.scores[1] else 1
            self.state = "over"
            self.events.append(("over", self.winner))

    def _step(self, dt):
        frozen = self.frozen
        for car in self.cars:
            if car.demolished:
                car.respawn_timer -= dt
                if car.respawn_timer <= 0.0:
                    self._respawn(car)
                continue
            for ev in car.update(dt, frozen):
                self.events.append((ev, car))
            self._emit_car_particles(car, dt)

        # car vs car
        for i in range(len(self.cars)):
            for j in range(i + 1, len(self.cars)):
                res = collide_cars(self.cars[i], self.cars[j])
                if res and res[0] == "demo":
                    self._demolish(res[1], res[2])
                elif res and res[0] == "bump":
                    self.events.append(("bump", res[1]))

        if self.state == "goal":
            # ball has exploded; nothing else to simulate
            return

        if not frozen:
            impact = self.ball.update(dt)
            if impact > 4.0:
                self.events.append(("bounce", impact))
        for car in self.cars:
            was_heading = self._heading_into_goal(car.team)
            hit = collide_car_ball(car, self.ball)
            if hit > 0.0:
                car.stats["touches"] += 1
                self.events.append(("hit", hit))
                if was_heading and not self._heading_into_goal(car.team):
                    car.stats["saves"] += 1
                    self.add_feed(f"{car.name} made a save!")
                elif self._heading_into_goal(1 - car.team):
                    car.stats["shots"] += 1

        # boost pads
        for pad in self.pads:
            if not pad.active:
                pad.timer -= dt
                continue
            for car in self.cars:
                if car.demolished or car.boost >= 100.0:
                    continue
                d = car.pos - pad.pos
                if d.x * d.x + d.z * d.z < pad.radius * pad.radius and car.pos.y < 2.5:
                    car.boost = min(100.0, car.boost + pad.amount)
                    pad.timer = pad.respawn
                    self.events.append(("pad", pad.big))
                    break

        # goals
        bz = self.ball.pos.z
        if bz > FIELD_L + BALL_RADIUS:
            self._goal(0)
        elif bz < -(FIELD_L + BALL_RADIUS):
            self._goal(1)

    def _heading_into_goal(self, defending_team):
        """Is the ball on course for the goal defended by `defending_team`?"""
        b = self.ball
        gz = -FIELD_L if defending_team == 0 else FIELD_L
        vz = b.vel.z
        if vz == 0.0 or (gz - b.pos.z) / vz <= 0.0:
            return False
        t = (gz - b.pos.z) / vz
        if t > 2.5:
            return False
        x = b.pos.x + b.vel.x * t
        return abs(x) < GOAL_W + 0.5 and b.vel.length() > 6.0

    def _goal(self, team):
        if self.state != "play":
            return
        self.scores[team] += 1
        scorer = self.ball.last_touch
        self.last_goal_team = team
        if scorer is not None and scorer.team == team:
            scorer.stats["goals"] += 1
            text = f"{scorer.name} scored for {TEAM_NAMES[team]}!"
            self.last_scorer = scorer.name
        elif scorer is not None:
            text = f"Own goal by {scorer.name}!"
            self.last_scorer = scorer.name + " (own goal)"
        else:
            text = f"{TEAM_NAMES[team]} scores!"
            self.last_scorer = TEAM_NAMES[team]
        self.add_feed(text)
        self._explosion(self.ball.pos, TEAM_COLORS[team], 160, 28.0)
        # shockwave pushes nearby cars
        for car in self.cars:
            d = car.pos - self.ball.pos
            dist = d.length()
            if dist < 18.0 and dist > 0.01:
                car.vel = car.vel + d.normalized() * (18.0 - dist) * 1.3 + Vec3(0, 4.0, 0)
                car.on_ground = False
                car.jumped = True
                car.double_jumped = True
        self.ball.visible = False
        self.ball.vel = Vec3()
        self.state = "goal"
        self.state_t = GOAL_PAUSE
        self.events.append(("goal", team))
        if self.overtime:
            self.winner = team

    def _demolish(self, attacker, victim):
        victim.demolished = True
        victim.respawn_timer = 3.0
        attacker.stats["demos"] += 1
        self._explosion(victim.pos, (255, 90, 40), 60, 12.0)
        self.events.append(("demo", victim))
        self.add_feed(f"{attacker.name} demolished {victim.name}")

    def _respawn(self, car):
        attack = 1.0 if car.team == 0 else -1.0
        x = random.choice((-1, 1)) * random.uniform(GOAL_W + 2, GOAL_W + 10)
        car.reset(Vec3(x, CAR_HALF.y, -attack * (FIELD_L - 5)), 0.0 if attack > 0 else math.pi)

    # ---------------------------------------------------------- particles --
    def _explosion(self, pos, color, count, speed):
        for _ in range(count):
            d = Vec3(random.uniform(-1, 1), random.uniform(-0.3, 1), random.uniform(-1, 1)).normalized()
            s = random.uniform(0.3, 1.0) * speed
            c = tuple(min(255, int(ch * random.uniform(0.7, 1.3))) for ch in color)
            self.particles.append(Particle(pos.copy(), d * s, random.uniform(0.8, 2.0), c,
                                           random.uniform(0.25, 0.6), gravity=6.0))
        for _ in range(count // 3):
            d = Vec3(random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)).normalized()
            self.particles.append(Particle(pos.copy(), d * speed * 0.5, random.uniform(0.4, 0.9),
                                           (255, 255, 220), 0.5))

    def _emit_car_particles(self, car, dt):
        if not car.boosting or random.random() > 0.8:
            return
        right, up, fwd = car.basis()
        base = car.pos - fwd * (CAR_HALF.z + 0.15) + up * 0.05
        for _ in range(2):
            jitter = right * random.uniform(-0.3, 0.3) + up * random.uniform(-0.15, 0.15)
            vel = car.vel * 0.4 - fwd * random.uniform(6, 10) + jitter * 3
            col = (255, random.randint(150, 230), 60) if car.team == 1 else (120, random.randint(190, 240), 255)
            self.particles.append(Particle(base + jitter, vel, random.uniform(0.18, 0.35), col, 0.15))

    def _update_particles(self, dt):
        alive = []
        for p in self.particles:
            p.life -= dt
            if p.life <= 0:
                continue
            p.vel.y -= p.gravity * dt
            p.pos = p.pos + p.vel * dt
            if p.pos.y < 0.05:
                p.pos.y = 0.05
                p.vel.y = -p.vel.y * 0.3
            alive.append(p)
        if len(alive) > 900:
            alive = alive[-900:]
        self.particles = alive

    # --------------------------------------------------------------- misc --
    def clock_text(self):
        if self.overtime:
            t = int(self.overtime_time)
            return f"+{t // 60}:{t % 60:02d}"
        t = math.ceil(self.time_left)
        return f"{t // 60}:{t % 60:02d}"
