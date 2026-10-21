"""Arena, car and ball physics."""
import math
import random

from mathutil import Vec3, clamp, basis_from_euler, wrap_angle, rotate_around

# ---------------------------------------------------------------- arena -----
FIELD_W = 30.0      # half width  (x)
FIELD_L = 42.0      # half length (z) - goal lines at +/- FIELD_L
FIELD_H = 18.0      # ceiling height
GOAL_W = 7.5        # goal half width
GOAL_H = 5.5        # goal height
GOAL_D = 6.0        # goal depth behind the goal line

GRAVITY = 13.0

# ------------------------------------------------------------------ car -----
CAR_HALF = Vec3(0.75, 0.36, 1.1)   # half extents of the hitbox
CAR_RADIUS = 1.15                  # rough radius for walls / car-car contacts
MAX_DRIVE_SPEED = 14.0
MAX_CAR_SPEED = 23.0
SUPERSONIC = 20.5
THROTTLE_ACCEL = 17.0
BRAKE_ACCEL = 38.0
COAST_DECEL = 5.0
BOOST_ACCEL = 21.0
BOOST_USAGE = 33.0                 # boost units per second
JUMP_VELOCITY = 6.5
JUMP_HOLD_ACCEL = 20.0
JUMP_HOLD_TIME = 0.2
DOUBLE_JUMP_VELOCITY = 6.5
DODGE_VELOCITY = 9.0
DODGE_WINDOW = 1.4
DODGE_TIME = 0.6
AIR_PITCH_RATE = 4.2
AIR_YAW_RATE = 3.0
AIR_ROLL_RATE = 4.8
GRIP = 11.0
SLIDE_GRIP = 1.6

# ----------------------------------------------------------------- ball -----
BALL_RADIUS = 1.6
BALL_RESTITUTION = 0.62
BALL_MAX_SPEED = 55.0
CAR_MASS = 6.0
BALL_MASS = 1.0


class Controls:
    __slots__ = ("throttle", "steer", "pitch", "yaw", "roll",
                 "jump", "boost", "powerslide")

    def __init__(self):
        self.throttle = 0.0
        self.steer = 0.0
        self.pitch = 0.0
        self.yaw = 0.0
        self.roll = 0.0
        self.jump = False
        self.boost = False
        self.powerslide = False


class Ball:
    def __init__(self):
        self.pos = Vec3(0.0, BALL_RADIUS, 0.0)
        self.vel = Vec3()
        self.last_touch = None
        self.prev_touch = None
        # unit points on the surface, rotated as the ball rolls (for visuals)
        t = (1.0 + math.sqrt(5.0)) / 2.0
        pts = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0),
               (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t),
               (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
        self.panels = [Vec3(*p).normalized() for p in pts]
        self.visible = True

    def reset(self):
        self.pos = Vec3(0.0, BALL_RADIUS, 0.0)
        self.vel = Vec3()
        self.last_touch = None
        self.prev_touch = None
        self.visible = True

    def update(self, dt):
        self.vel.y -= GRAVITY * dt
        drag = 1.0 - 0.03 * dt
        self.vel = self.vel * drag
        sp = self.vel.length()
        if sp > BALL_MAX_SPEED:
            self.vel = self.vel * (BALL_MAX_SPEED / sp)
        self.pos = self.pos + self.vel * dt
        bounced = collide_sphere_arena(self.pos, self.vel, BALL_RADIUS, BALL_RESTITUTION)
        # rolling friction
        if self.pos.y <= BALL_RADIUS + 0.02:
            f = 1.0 - 0.35 * dt
            self.vel.x *= f
            self.vel.z *= f
        # spin the visual panels
        hv = self.vel.flat()
        hs = hv.length()
        if hs > 0.05:
            axis = Vec3(0.0, 1.0, 0.0).cross(hv / hs)
            ang = hs / BALL_RADIUS * dt
            self.panels = [rotate_around(p, axis, ang) for p in self.panels]
        return bounced


def collide_sphere_arena(pos, vel, r, rest):
    """Keep a sphere inside the arena (field box + two goal boxes).

    Mutates pos/vel in place. Returns impact speed of the hardest bounce.
    """
    impact = 0.0

    def bounce_axis(axis, limit, sign):
        nonlocal impact
        v = getattr(vel, axis)
        if sign > 0:
            setattr(pos, axis, limit)
            if v < 0:
                impact = max(impact, -v)
                setattr(vel, axis, -v * rest)
        else:
            setattr(pos, axis, limit)
            if v > 0:
                impact = max(impact, v)
                setattr(vel, axis, -v * rest)

    # floor / ceiling
    if pos.y < r:
        bounce_axis("y", r, +1)
    in_goal_zone = abs(pos.z) > FIELD_L
    ceiling = (GOAL_H - r) if in_goal_zone else (FIELD_H - r)
    if pos.y > ceiling:
        bounce_axis("y", ceiling, -1)

    if in_goal_zone:
        # inside a goal box
        if pos.x > GOAL_W - r:
            bounce_axis("x", GOAL_W - r, -1)
        elif pos.x < -GOAL_W + r:
            bounce_axis("x", -GOAL_W + r, +1)
        back = FIELD_L + GOAL_D - r
        if pos.z > back:
            bounce_axis("z", back, -1)
        elif pos.z < -back:
            bounce_axis("z", -back, +1)
    else:
        if pos.x > FIELD_W - r:
            bounce_axis("x", FIELD_W - r, -1)
        elif pos.x < -FIELD_W + r:
            bounce_axis("x", -FIELD_W + r, +1)
        if abs(pos.z) > FIELD_L - r:
            in_mouth = abs(pos.x) < GOAL_W and pos.y < GOAL_H
            if not in_mouth:
                if pos.z > 0:
                    bounce_axis("z", FIELD_L - r, -1)
                else:
                    bounce_axis("z", -FIELD_L + r, +1)

    # corner chamfers (45 degree walls in the four field corners)
    if abs(pos.z) < FIELD_L:
        c = 8.0
        ax, az = abs(pos.x), abs(pos.z)
        n = Vec3(-math.copysign(0.7071, pos.x), 0.0, -math.copysign(0.7071, pos.z))
        # plane: ax + az = FIELD_W + FIELD_L - c, normal points into field
        d = (FIELD_W + FIELD_L - c) - (ax + az) * 0.7071 * 1.41421356
        dist = d * 0.7071
        if dist < r:
            pen = r - dist
            pos.x += n.x * pen
            pos.z += n.z * pen
            vn = vel.dot(n)
            if vn < 0:
                impact = max(impact, -vn)
                vel.x -= n.x * vn * (1.0 + rest)
                vel.z -= n.z * vn * (1.0 + rest)

    # goal posts and crossbars (segments)
    for gz in (FIELD_L, -FIELD_L):
        if abs(pos.z - gz) > r + 0.1:
            continue
        segs = ((Vec3(GOAL_W, 0.0, gz), Vec3(GOAL_W, GOAL_H, gz)),
                (Vec3(-GOAL_W, 0.0, gz), Vec3(-GOAL_W, GOAL_H, gz)),
                (Vec3(-GOAL_W, GOAL_H, gz), Vec3(GOAL_W, GOAL_H, gz)))
        for a, b in segs:
            ab = b - a
            t = clamp((pos - a).dot(ab) / ab.length_sq(), 0.0, 1.0)
            cp = a + ab * t
            diff = pos - cp
            dl = diff.length()
            if 1e-6 < dl < r:
                n = diff / dl
                pen = r - dl
                pos.x += n.x * pen
                pos.y += n.y * pen
                pos.z += n.z * pen
                vn = vel.dot(n)
                if vn < 0:
                    impact = max(impact, -vn)
                    vel.x -= n.x * vn * (1.0 + rest)
                    vel.y -= n.y * vn * (1.0 + rest)
                    vel.z -= n.z * vn * (1.0 + rest)
    return impact


class BoostPad:
    def __init__(self, x, z, big):
        self.pos = Vec3(x, 0.0, z)
        self.big = big
        self.amount = 100.0 if big else 12.0
        self.radius = 1.9 if big else 1.3
        self.respawn = 10.0 if big else 4.0
        self.timer = 0.0

    @property
    def active(self):
        return self.timer <= 0.0


def make_boost_pads():
    pads = []
    bx = FIELD_W - 3.5
    for sx in (-1, 1):
        for z in (-(FIELD_L - 9.0), 0.0, FIELD_L - 9.0):
            pads.append(BoostPad(sx * bx, z, True))
    for sx in (-1, 0, 1):
        for z in (-26.0, -12.0, 12.0, 26.0):
            pads.append(BoostPad(sx * 14.0, z, False))
    for z in (-34.0, 34.0):
        pads.append(BoostPad(0.0, z, False))
    for sx in (-1, 1):
        pads.append(BoostPad(sx * 7.0, 0.0, False))
    return pads


class Car:
    def __init__(self, team, name, is_ai=False):
        self.team = team
        self.name = name
        self.is_ai = is_ai
        self.controls = Controls()
        self.stats = {"goals": 0, "shots": 0, "saves": 0, "touches": 0, "demos": 0}
        self.trail = []
        self.reset(Vec3(0.0, CAR_HALF.y, -30.0), 0.0)

    def reset(self, pos, yaw):
        self.pos = pos.copy()
        self.pos.y = CAR_HALF.y
        self.vel = Vec3()
        self.yaw = yaw
        self.pitch = 0.0
        self.roll = 0.0
        self.on_ground = True
        self.boost = 33.0
        self.jumped = False
        self.double_jumped = False
        self.jump_time = 0.0
        self.jump_hold = 0.0
        self.dodge_timer = 0.0
        self.dodge_pitch = 0.0
        self.dodge_roll = 0.0
        self.prev_jump = False
        self.boosting = False
        self.demolished = False
        self.respawn_timer = 0.0
        self.supersonic = False
        self.wheel_spin = 0.0

    def basis(self):
        return basis_from_euler(self.yaw, self.pitch, self.roll)

    def forward_flat(self):
        return Vec3(math.sin(self.yaw), 0.0, math.cos(self.yaw))

    def right_flat(self):
        return Vec3(math.cos(self.yaw), 0.0, -math.sin(self.yaw))

    def speed(self):
        return self.vel.length()

    # ------------------------------------------------------------------
    def update(self, dt, frozen=False):
        """Integrate one physics step. Returns event strings (e.g. 'jump')."""
        events = []
        if self.demolished:
            return events
        c = self.controls
        if frozen:
            c = Controls()
        jump_pressed = c.jump and not self.prev_jump
        self.prev_jump = c.jump

        # boost
        self.boosting = bool(c.boost and self.boost > 0.0 and not frozen)
        if self.boosting:
            self.boost = max(0.0, self.boost - BOOST_USAGE * dt)

        if self.on_ground:
            self._ground(dt, c, jump_pressed, events)
        else:
            self._air(dt, c, jump_pressed, events)

        sp = self.vel.length()
        if sp > MAX_CAR_SPEED:
            self.vel = self.vel * (MAX_CAR_SPEED / sp)
            sp = MAX_CAR_SPEED
        self.supersonic = sp >= SUPERSONIC
        self.pos = self.pos + self.vel * dt
        self.wheel_spin += self.vel.dot(self.forward_flat()) * dt / 0.35
        self._arena(events)
        return events

    def _ground(self, dt, c, jump_pressed, events):
        f = self.forward_flat()
        r = self.right_flat()
        fs = self.vel.dot(f)
        ls = self.vel.dot(r)

        # steering
        speed_abs = abs(fs)
        turn_rate = (3.1 - 1.7 * min(speed_abs / MAX_CAR_SPEED, 1.0)) * min(speed_abs / 2.5, 1.0)
        if c.powerslide:
            turn_rate *= 1.35
        direction = 1.0 if fs >= 0 else -1.0
        self.yaw = wrap_angle(self.yaw + c.steer * turn_rate * direction * dt)

        # throttle / brake
        if abs(c.throttle) > 0.05:
            if fs * c.throttle < 0:
                fs += c.throttle * BRAKE_ACCEL * dt
            elif abs(fs) < MAX_DRIVE_SPEED:
                accel = THROTTLE_ACCEL * (1.0 - 0.55 * abs(fs) / MAX_DRIVE_SPEED)
                fs += c.throttle * accel * dt
                fs = clamp(fs, -MAX_DRIVE_SPEED, MAX_DRIVE_SPEED) if not self.boosting else fs
        else:
            if abs(fs) < COAST_DECEL * dt:
                fs = 0.0
            else:
                fs -= math.copysign(COAST_DECEL * dt, fs)
        if self.boosting:
            fs += BOOST_ACCEL * dt
        fs = clamp(fs, -MAX_DRIVE_SPEED, MAX_CAR_SPEED)

        grip = SLIDE_GRIP if c.powerslide else GRIP
        ls *= math.exp(-grip * dt)

        f = self.forward_flat()
        r = self.right_flat()
        self.vel = f * fs + r * ls
        self.pitch *= max(0.0, 1.0 - 12.0 * dt)
        self.roll *= max(0.0, 1.0 - 12.0 * dt)

        if jump_pressed:
            self.vel.y = JUMP_VELOCITY
            self.on_ground = False
            self.jumped = True
            self.double_jumped = False
            self.jump_time = 0.0
            self.jump_hold = JUMP_HOLD_TIME
            self.pos.y += 0.05
            events.append("jump")

    def _air(self, dt, c, jump_pressed, events):
        self.jump_time += dt
        self.vel.y -= GRAVITY * dt
        if self.jump_hold > 0.0:
            if c.jump:
                self.vel.y += JUMP_HOLD_ACCEL * dt
                self.jump_hold -= dt
            else:
                self.jump_hold = 0.0

        right, up, fwd = self.basis()
        if self.boosting:
            self.vel = self.vel + fwd * (BOOST_ACCEL * dt)

        if self.dodge_timer > 0.0:
            spin = 2.0 * math.pi / DODGE_TIME * dt
            self.pitch -= self.dodge_pitch * spin
            self.roll += self.dodge_roll * spin
            self.dodge_timer -= dt
            if self.dodge_timer <= 0.0:
                self.pitch = wrap_angle(self.pitch)
                self.roll = wrap_angle(self.roll)
                if abs(self.pitch) < 0.6:
                    self.pitch = 0.0
                if abs(self.roll) < 0.6:
                    self.roll = 0.0
        else:
            # air control (approximate, euler based)
            self.pitch += c.pitch * AIR_PITCH_RATE * dt
            self.yaw = wrap_angle(self.yaw + c.yaw * AIR_YAW_RATE * dt * (1 if math.cos(self.pitch) >= 0 else -1))
            self.roll += c.roll * AIR_ROLL_RATE * dt
            self.pitch = wrap_angle(self.pitch)
            self.roll = wrap_angle(self.roll)

        if jump_pressed and self.jumped and not self.double_jumped and self.jump_time < DODGE_WINDOW:
            self.double_jumped = True
            dx, dy = c.steer, c.throttle
            mag = math.hypot(dx, dy)
            if mag > 0.3:
                dx, dy = dx / mag, dy / mag
                f = self.forward_flat()
                r = self.right_flat()
                d = f * dy + r * dx
                self.vel = self.vel + d * DODGE_VELOCITY
                self.vel.y = max(self.vel.y * 0.2, 0.0) + 1.0
                self.dodge_timer = DODGE_TIME
                self.dodge_pitch = dy
                self.dodge_roll = dx
                self.jump_hold = 0.0
                events.append("dodge")
            else:
                self.vel.y = max(self.vel.y, 0.0) + DOUBLE_JUMP_VELOCITY
                events.append("jump")

    def _arena(self, events):
        p, v = self.pos, self.vel
        r = CAR_RADIUS
        hy = CAR_HALF.y
        # floor
        if p.y <= hy:
            p.y = hy
            if not self.on_ground:
                if v.y < -8.0:
                    events.append("land")
                self._land()
            v.y = 0.0
        # ceiling
        top = GOAL_H - hy if abs(p.z) > FIELD_L + 0.5 else FIELD_H - hy
        if p.y > top:
            p.y = top
            if v.y > 0:
                v.y = -v.y * 0.3
        # walls
        if abs(p.z) > FIELD_L:
            lim = GOAL_W - r
            if abs(p.x) > lim:
                p.x = math.copysign(lim, p.x)
                v.x = -v.x * 0.2
            back = FIELD_L + GOAL_D - r
            if abs(p.z) > back:
                p.z = math.copysign(back, p.z)
                v.z = -v.z * 0.2
        else:
            lim = FIELD_W - r
            if abs(p.x) > lim:
                p.x = math.copysign(lim, p.x)
                v.x = -v.x * 0.2
            if abs(p.z) > FIELD_L - r:
                mouth = abs(p.x) < GOAL_W - r and p.y < GOAL_H - hy
                if not mouth:
                    p.z = math.copysign(FIELD_L - r, p.z)
                    v.z = -v.z * 0.2
            # corner chamfers
            c = 8.0
            ax, az = abs(p.x), abs(p.z)
            dist = ((FIELD_W + FIELD_L - c) - (ax + az)) * 0.7071
            if dist < r:
                n = Vec3(-math.copysign(0.7071, p.x), 0.0, -math.copysign(0.7071, p.z))
                pen = r - dist
                p.x += n.x * pen
                p.z += n.z * pen
                vn = v.dot(n)
                if vn < 0:
                    v.x -= n.x * vn * 1.2
                    v.z -= n.z * vn * 1.2

    def _land(self):
        right, up, fwd = self.basis()
        flat = fwd.flat()
        if flat.length() > 0.2:
            self.yaw = math.atan2(flat.x, flat.z)
        elif up.flat().length() > 0.2:
            # landed nose-down/up: use up vector to pick a heading
            u = up.flat()
            self.yaw = math.atan2(-u.x, -u.z) if fwd.y < 0 else math.atan2(u.x, u.z)
        # keep momentum in the direction we were travelling
        self.pitch = 0.0
        self.roll = 0.0
        self.on_ground = True
        self.jumped = False
        self.double_jumped = False
        self.dodge_timer = 0.0
        self.jump_hold = 0.0


# ------------------------------------------------------------ contacts -----
def collide_car_ball(car, ball):
    """Oriented-box vs sphere. Returns impulse strength (0 if no hit)."""
    if car.demolished or not ball.visible:
        return 0.0
    d = ball.pos - car.pos
    if d.length_sq() > (BALL_RADIUS + 2.0) ** 2:
        return 0.0
    right, up, fwd = car.basis()
    local = Vec3(d.dot(right), d.dot(up), d.dot(fwd))
    cl = Vec3(clamp(local.x, -CAR_HALF.x, CAR_HALF.x),
              clamp(local.y, -CAR_HALF.y, CAR_HALF.y),
              clamp(local.z, -CAR_HALF.z, CAR_HALF.z))
    diff = local - cl
    dist = diff.length()
    if dist >= BALL_RADIUS:
        return 0.0
    if dist < 1e-6:
        nl = Vec3(0.0, 1.0, 0.0)
    else:
        nl = diff / dist
    n = right * nl.x + up * nl.y + fwd * nl.z
    pen = BALL_RADIUS - dist
    ball.pos = ball.pos + n * pen

    rel = ball.vel - car.vel
    vn = rel.dot(n)
    if vn >= 0.0:
        return 0.0
    e = 0.55
    j = -(1.0 + e) * vn / (1.0 / BALL_MASS + 1.0 / CAR_MASS)
    ball.vel = ball.vel + n * (j / BALL_MASS)
    car.vel = car.vel - n * (j / CAR_MASS)
    # Rocket-League style extra "push" along the car->ball direction
    push = d.copy()
    push.y *= 0.35
    push = push.normalized()
    extra = clamp(-vn, 0.0, 40.0) * 0.45
    ball.vel = ball.vel + push * extra
    if ball.last_touch is not car:
        ball.prev_touch = ball.last_touch
    ball.last_touch = car
    return -vn


def collide_cars(a, b):
    """Sphere-ish bump between two cars. Returns 'demo:<victim idx>' style result."""
    if a.demolished or b.demolished:
        return None
    d = b.pos - a.pos
    dist = d.length()
    min_d = CAR_RADIUS * 1.9
    if dist >= min_d or dist < 1e-6:
        return None
    n = d / dist
    # demolition check (enemy only)
    if a.team != b.team:
        if a.supersonic and a.vel.dot(n) > 15.0:
            return ("demo", a, b)
        if b.supersonic and b.vel.dot(-n) > 15.0:
            return ("demo", b, a)
    pen = min_d - dist
    a.pos = a.pos - n * (pen * 0.5)
    b.pos = b.pos + n * (pen * 0.5)
    rel = b.vel - a.vel
    vn = rel.dot(n)
    if vn < 0:
        j = -(1.4) * vn / 2.0
        a.vel = a.vel - n * j
        b.vel = b.vel + n * j
        # little vertical bump
        if abs(vn) > 8.0:
            for c in (a, b):
                if c.on_ground:
                    c.vel.y = min(abs(vn) * 0.15, 4.0)
                    c.on_ground = False
                    c.jumped = True
                    c.double_jumped = True
        return ("bump", a, b)
    return None


def random_kickoff_spots(team_size):
    """Return list of (x, z, yaw) for blue team. Orange mirrors them."""
    spots = [(-14.0, -28.0), (14.0, -28.0), (-3.0, -36.0), (3.0, -36.0), (0.0, -38.0)]
    centre = (0.0, -38.0)
    if team_size == 1:
        choice = random.choice(spots)
        chosen = [choice]
    elif team_size == 2:
        chosen = random.choice([[spots[0], spots[1]], [spots[0], centre], [spots[2], spots[3]]])
    else:
        chosen = [spots[0], spots[1], centre]
    out = []
    for x, z in chosen:
        yaw = math.atan2(-x, -z)  # face the ball at the origin
        out.append((x, z, yaw))
    return out
