"""Simple bot opponents / teammates."""
import math
import random

from mathutil import Vec3, clamp
from physics import Controls, FIELD_L, FIELD_W, BALL_RADIUS

DIFFICULTY = {
    # name: (aim error, boost willingness, jump skill, reaction time)
    "Rookie": (2.5, 0.35, 0.35, 0.35),
    "Pro": (1.2, 0.75, 0.7, 0.18),
    "All-Star": (0.4, 1.0, 1.0, 0.08),
}


class Bot:
    def __init__(self, car, difficulty="Pro"):
        self.car = car
        self.set_difficulty(difficulty)
        self.role = "attack"
        self.sequence = []      # list of (duration, jump, throttle, steer)
        self.seq_t = 0.0
        self.stuck_t = 0.0
        self.reverse_t = 0.0
        self.think_t = 0.0
        self.noise = Vec3()

    def set_difficulty(self, name):
        self.aim_err, self.boost_will, self.jump_skill, self.reaction = DIFFICULTY[name]

    # ----------------------------------------------------------------
    def update(self, game, dt):
        car = self.car
        c = Controls()
        if car.demolished:
            car.controls = c
            return
        ball = game.ball
        attack = 1.0 if car.team == 0 else -1.0
        own_goal = Vec3(0.0, 0.0, -attack * FIELD_L)
        enemy_goal = Vec3(0.0, 0.0, attack * (FIELD_L + 2.0))

        self.think_t -= dt
        if self.think_t <= 0.0:
            self.think_t = self.reaction
            e = self.aim_err
            self.noise = Vec3(random.uniform(-e, e), 0.0, random.uniform(-e, e))

        to_ball = ball.pos - car.pos
        dist = to_ball.flat().length()
        speed = max(car.speed(), 8.0)
        t = clamp(dist / (speed + 6.0), 0.0, 1.4)
        pred = ball.pos + ball.vel * t
        pred.y = max(pred.y, BALL_RADIUS)
        pred.x = clamp(pred.x, -FIELD_W + 2, FIELD_W - 2)
        pred.z = clamp(pred.z, -FIELD_L - 2, FIELD_L + 2)

        goal_side = (pred.z - car.pos.z) * attack > -1.0
        aim_dir = (enemy_goal - pred).flat().normalized()

        danger = (ball.pos.z - own_goal.z) * attack < 18.0 and abs(ball.pos.x) < 20

        if self.role == "support" and not danger:
            # rotate back: sit between ball and own goal
            target = Vec3(ball.pos.x * 0.45, 0.0,
                          own_goal.z * 0.55 + ball.pos.z * 0.35)
            arrive = True
        elif goal_side:
            offset = 3.2 if dist > 8 else 0.6
            target = pred - aim_dir * (BALL_RADIUS + offset) + self.noise * min(dist / 20.0, 1.0)
            arrive = False
        else:
            # wrong side of the ball: go around it toward our own goal
            side = 1.0 if car.pos.x >= ball.pos.x else -1.0
            target = Vec3(clamp(ball.pos.x + side * 7.0, -FIELD_W + 3, FIELD_W - 3), 0.0,
                          ball.pos.z - attack * 9.0)
            if (car.pos.z - own_goal.z) * attack < 6.0:
                target = Vec3(ball.pos.x, 0.0, ball.pos.z)
            arrive = False

        right = car.right_flat()
        fwd = car.forward_flat()
        local = target - car.pos
        tdist = local.flat().length()
        angle = math.atan2(local.dot(right), local.dot(fwd))
        ball_angle = math.atan2(to_ball.dot(right), to_ball.dot(fwd))

        c.steer = clamp(angle * 2.8, -1.0, 1.0)
        c.throttle = 1.0
        if arrive and tdist < 6.0:
            c.throttle = clamp(tdist / 6.0, 0.0, 1.0) - 0.15
        if car.on_ground and abs(angle) > 1.6 and car.speed() > 9.0:
            c.powerslide = True
        if (abs(angle) < 0.35 and tdist > 10.0 and car.boost > 0
                and random.random() < self.boost_will and not (arrive and tdist < 15)):
            c.boost = True
        if danger and (ball.pos - own_goal).length() < 25 and abs(angle) < 0.6:
            c.boost = car.boost > 0

        # unstick (stuck against a wall)
        if self.reverse_t > 0.0:
            self.reverse_t -= dt
            c.throttle = -1.0
            c.steer = -c.steer
            c.boost = False
        elif car.on_ground and car.speed() < 1.5 and c.throttle > 0.5:
            self.stuck_t += dt
            if self.stuck_t > 1.0:
                self.reverse_t = 0.8
                self.stuck_t = 0.0
        else:
            self.stuck_t = 0.0

        # jumping / dodging toward the ball
        if self.sequence:
            dur, jump, th, st = self.sequence[0]
            c.jump = jump
            if th is not None:
                c.throttle = th
                c.steer = st
                c.boost = False
            self.seq_t += dt
            if self.seq_t >= dur:
                self.sequence.pop(0)
                self.seq_t = 0.0
        elif car.on_ground and not game.frozen:
            d3 = to_ball.length()
            ball_ahead = abs(ball_angle) < 0.45
            facing_goal = (aim_dir.dot(fwd) > 0.2) or danger
            skill_roll = random.random() < self.jump_skill * 0.25
            if ball_ahead and facing_goal and skill_roll:
                if ball.pos.y < 2.6 and d3 < 4.2 + car.speed() * 0.08 and car.speed() > 6.0:
                    # front flip into the ball
                    st = clamp(ball_angle * 2.0, -1.0, 1.0)
                    self.sequence = [(0.08, True, None, 0), (0.05, False, None, 0),
                                     (0.1, True, 1.0, st), (0.5, False, None, 0)]
                elif 2.6 <= ball.pos.y < 7.5 and dist < 2.0 + ball.pos.y * 0.9:
                    # jump (and maybe double jump) to an aerial ball
                    seq = [(0.22, True, None, 0)]
                    if ball.pos.y > 5.0:
                        seq += [(0.05, False, None, 0), (0.1, True, None, 0)]
                    else:
                        seq += [(0.1, False, None, 0), (0.1, True, 1.0, clamp(ball_angle * 2, -1, 1))]
                    seq.append((0.6, False, None, 0))
                    self.sequence = seq

        # air recovery: level the car
        if not car.on_ground and car.dodge_timer <= 0.0:
            c.pitch = clamp(-car.pitch * 2.0, -1.0, 1.0)
            c.roll = clamp(-car.roll * 2.0, -1.0, 1.0)
            c.yaw = clamp(angle * 1.5, -1.0, 1.0)
        car.controls = c


def assign_roles(bots_by_team, game):
    """Closest bot to the ball (that is goal-side) attacks, others support."""
    ball = game.ball
    for team, bots in bots_by_team.items():
        cars = [c for c in game.cars if c.team == team]
        if not bots:
            continue
        attack = 1.0 if team == 0 else -1.0

        def score(car):
            d = (ball.pos - car.pos).flat().length()
            behind = (ball.pos.z - car.pos.z) * attack
            return d - (6.0 if behind > 0 else -6.0) + (40.0 if car.demolished else 0.0)

        best = min(cars, key=score)
        for b in bots:
            b.role = "attack" if b.car is best else "support"
        # in 1-car teams always attack
        if len(cars) == 1:
            bots[0].role = "attack"
