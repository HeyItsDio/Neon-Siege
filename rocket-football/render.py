"""Software 3D renderer built on pygame 2D drawing primitives."""
import math

import pygame

from mathutil import Vec3, clamp, vlerp
from physics import (FIELD_W, FIELD_L, FIELD_H, GOAL_W, GOAL_H, GOAL_D,
                     BALL_RADIUS, CAR_HALF)
from game import TEAM_COLORS

NEAR = 0.15
LIGHT = Vec3(0.35, 1.0, -0.25).normalized()
BG_TOP = (8, 10, 30)
BG_BOTTOM = (30, 20, 60)


def shade(color, n):
    k = 0.42 + 0.58 * max(0.0, n.dot(LIGHT))
    return (min(255, int(color[0] * k)), min(255, int(color[1] * k)), min(255, int(color[2] * k)))


def mix(a, b, t):
    return (int(a[0] + (b[0] - a[0]) * t), int(a[1] + (b[1] - a[1]) * t), int(a[2] + (b[2] - a[2]) * t))


class Camera:
    def __init__(self, width, height, fov_deg=78.0):
        self.pos = Vec3(0.0, 6.0, -50.0)
        self.target = Vec3(0.0, 0.0, 0.0)
        self.resize(width, height, fov_deg)
        self.update_basis()

    def resize(self, width, height, fov_deg=78.0):
        self.w, self.h = width, height
        self.cx, self.cy = width / 2.0, height / 2.0
        hfov = math.radians(fov_deg)
        self.focal = (width / 2.0) / math.tan(hfov / 2.0)

    def update_basis(self):
        f = (self.target - self.pos).normalized()
        r = Vec3(0.0, 1.0, 0.0).cross(f).normalized()
        if r.length_sq() < 1e-6:
            r = Vec3(1.0, 0.0, 0.0)
        self.fwd = f
        self.right = r
        self.up = f.cross(r)

    def to_cam(self, p):
        dx, dy, dz = p.x - self.pos.x, p.y - self.pos.y, p.z - self.pos.z
        r, u, f = self.right, self.up, self.fwd
        return (dx * r.x + dy * r.y + dz * r.z,
                dx * u.x + dy * u.y + dz * u.z,
                dx * f.x + dy * f.y + dz * f.z)

    def project(self, c):
        x, y, z = c
        return (self.cx + self.focal * x / z, self.cy - self.focal * y / z)


def clip_poly(cam_pts):
    """Clip a polygon (camera space) against the near plane."""
    out = []
    n = len(cam_pts)
    for i in range(n):
        a = cam_pts[i]
        b = cam_pts[(i + 1) % n]
        ain = a[2] >= NEAR
        bin_ = b[2] >= NEAR
        if ain:
            out.append(a)
        if ain != bin_:
            t = (NEAR - a[2]) / (b[2] - a[2])
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR))
    return out


def clip_screen(pts, w, h, m=4.0):
    """Clip a 2D polygon to the screen rectangle (big fills are slow otherwise)."""
    for axis, lim, keep_greater in ((0, -m, True), (0, w + m, False), (1, -m, True), (1, h + m, False)):
        if len(pts) < 3:
            return pts
        out = []
        n = len(pts)
        for i in range(n):
            a = pts[i]
            b = pts[(i + 1) % n]
            ain = (a[axis] >= lim) if keep_greater else (a[axis] <= lim)
            bin_ = (b[axis] >= lim) if keep_greater else (b[axis] <= lim)
            if ain:
                out.append(a)
            if ain != bin_:
                t = (lim - a[axis]) / (b[axis] - a[axis])
                out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        pts = out
    return pts


def box_faces(center, right, up, fwd, hx, hy, hz):
    """Return list of (corner list, outward normal) for an oriented box."""
    rx, uy, fz = right * hx, up * hy, fwd * hz
    c = center
    p = [c - rx - uy - fz, c + rx - uy - fz, c + rx + uy - fz, c - rx + uy - fz,
         c - rx - uy + fz, c + rx - uy + fz, c + rx + uy + fz, c - rx + uy + fz]
    return [
        ((p[4], p[5], p[6], p[7]), fwd),       # front
        ((p[1], p[0], p[3], p[2]), -fwd),      # back
        ((p[3], p[7], p[6], p[2]), up),        # top
        ((p[0], p[1], p[5], p[4]), -up),       # bottom
        ((p[1], p[2], p[6], p[5]), right),     # right
        ((p[0], p[4], p[7], p[3]), -right),    # left
    ]


class Renderer:
    def __init__(self, screen):
        self.screen = screen
        self.w, self.h = screen.get_size()
        self.cam = Camera(self.w, self.h)
        self.bg = self._make_bg()
        self.goal_polys, self.static_polys = self._build_static()
        self.net_lines = self._build_net_lines()
        self.static_lines = self._build_lines()
        self.font_small = pygame.font.SysFont("arial", 15, bold=True)
        self.name_cache = {}

    def resize(self, screen):
        self.screen = screen
        self.w, self.h = screen.get_size()
        self.cam.resize(self.w, self.h)
        self.bg = self._make_bg()

    def _make_bg(self):
        surf = pygame.Surface((self.w, self.h))
        for y in range(self.h):
            surf.fill(mix(BG_TOP, BG_BOTTOM, y / self.h), (0, y, self.w, 1))
        return surf

    # ------------------------------------------------------------ static --
    def _build_static(self):
        polys = []
        W, L, H = FIELD_W, FIELD_L, FIELD_H
        C = 8.0  # corner chamfer
        V = Vec3
        # goal interiors (drawn first)
        for side, col in ((-1, TEAM_COLORS[0]), (1, TEAM_COLORS[1])):
            gz, bz = side * L, side * (L + GOAL_D)
            dark = mix(col, (0, 0, 0), 0.65)
            mid = mix(col, (0, 0, 0), 0.45)
            polys.append(([V(-GOAL_W, 0, gz), V(GOAL_W, 0, gz), V(GOAL_W, 0, bz), V(-GOAL_W, 0, bz)], mix(col, (0, 0, 0), 0.75)))
            polys.append(([V(-GOAL_W, 0, bz), V(GOAL_W, 0, bz), V(GOAL_W, GOAL_H, bz), V(-GOAL_W, GOAL_H, bz)], dark))
            polys.append(([V(-GOAL_W, 0, gz), V(-GOAL_W, 0, bz), V(-GOAL_W, GOAL_H, bz), V(-GOAL_W, GOAL_H, gz)], mid))
            polys.append(([V(GOAL_W, 0, gz), V(GOAL_W, 0, bz), V(GOAL_W, GOAL_H, bz), V(GOAL_W, GOAL_H, gz)], mid))
            polys.append(([V(-GOAL_W, GOAL_H, gz), V(GOAL_W, GOAL_H, gz), V(GOAL_W, GOAL_H, bz), V(-GOAL_W, GOAL_H, bz)], mix(col, (0, 0, 0), 0.55)))
        goal_polys, polys = polys, []
        # side walls
        wall = (34, 38, 70)
        wall2 = (44, 48, 86)
        for sx in (-1, 1):
            x = sx * W
            polys.append(([V(x, 0, -(L - C)), V(x, 0, L - C), V(x, H, L - C), V(x, H, -(L - C))], wall))
        # corner chamfers
        for sx in (-1, 1):
            for sz in (-1, 1):
                polys.append(([V(sx * W, 0, sz * (L - C)), V(sx * (W - C), 0, sz * L),
                               V(sx * (W - C), H, sz * L), V(sx * W, H, sz * (L - C))], wall2))
        # end walls with goal openings
        for sz in (-1, 1):
            z = sz * L
            col = mix(TEAM_COLORS[0 if sz < 0 else 1], wall, 0.75)
            polys.append(([V(-(W - C), 0, z), V(-GOAL_W, 0, z), V(-GOAL_W, H, z), V(-(W - C), H, z)], col))
            polys.append(([V(GOAL_W, 0, z), V(W - C, 0, z), V(W - C, H, z), V(GOAL_W, H, z)], col))
            polys.append(([V(-GOAL_W, GOAL_H, z), V(GOAL_W, GOAL_H, z), V(GOAL_W, H, z), V(-GOAL_W, H, z)], col))
        # floor (team halves, split into strips to reduce clipping artifacts)
        strips = 6
        for half, col in ((-1, (22, 70, 40)), (1, (26, 78, 44))):
            for i in range(strips):
                z0 = half * L * i / strips
                z1 = half * L * (i + 1) / strips
                shade_c = mix(col, (0, 0, 0), 0.12) if i % 2 else col
                w0 = W if abs(z0) <= L - C else W - (abs(z0) - (L - C))
                w1 = W if abs(z1) <= L - C else W - (abs(z1) - (L - C))
                polys.append(([V(-w0, 0, z0), V(w0, 0, z0), V(w1, 0, z1), V(-w1, 0, z1)], shade_c))
        return goal_polys, polys

    def _build_lines(self):
        lines = []
        W, L, H = FIELD_W, FIELD_L, FIELD_H
        V = Vec3
        white = (210, 230, 220)
        lines.append((V(-W, 0.02, 0), V(W, 0.02, 0), white, 2))
        n = 32
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            lines.append((V(math.cos(a0) * 7, 0.02, math.sin(a0) * 7),
                          V(math.cos(a1) * 7, 0.02, math.sin(a1) * 7), white, 2))
        for sz in (-1, 1):
            z = sz * L
            bz = sz * (L - 10)
            lines.append((V(-14, 0.02, z), V(-14, 0.02, bz), white, 2))
            lines.append((V(14, 0.02, z), V(14, 0.02, bz), white, 2))
            lines.append((V(-14, 0.02, bz), V(14, 0.02, bz), white, 2))
            lines.append((V(-GOAL_W, 0.02, z), V(GOAL_W, 0.02, z), (255, 255, 255), 3))
        # wall top glow / grid
        glow = (110, 90, 255)
        for sx in (-1, 1):
            lines.append((V(sx * W, H, -(L - 8)), V(sx * W, H, L - 8), glow, 2))
            for k in range(1, 4):
                y = H * k / 4
                lines.append((V(sx * W, y, -(L - 8)), V(sx * W, y, L - 8), (60, 64, 110), 1))
            for z in range(-32, 33, 8):
                lines.append((V(sx * W, 0, z), V(sx * W, H, z), (60, 64, 110), 1))
        for sz in (-1, 1):
            lines.append((V(-(W - 8), H, sz * L), V(-GOAL_W, H, sz * L), glow, 2))
            lines.append((V(GOAL_W, H, sz * L), V(W - 8, H, sz * L), glow, 2))
            lines.append((V(-GOAL_W, H, sz * L), V(GOAL_W, H, sz * L), glow, 2))
        return lines

    def _build_net_lines(self):
        lines = []
        L = FIELD_L
        V = Vec3
        for sz in (-1, 1):
            bz = sz * (L + GOAL_D)
            col = mix(TEAM_COLORS[0 if sz < 0 else 1], (255, 255, 255), 0.3)
            for i in range(-6, 7):
                x = GOAL_W * i / 6
                lines.append((V(x, 0, bz), V(x, GOAL_H, bz), col, 1))
            for j in range(1, 5):
                y = GOAL_H * j / 5
                lines.append((V(-GOAL_W, y, bz), V(GOAL_W, y, bz), col, 1))
        return lines

    # ---------------------------------------------------------- helpers ---
    def _poly(self, pts, color, width=0):
        cam = self.cam
        cp = clip_poly([cam.to_cam(p) for p in pts])
        if len(cp) < 3:
            return None
        sp = clip_screen([cam.project(c) for c in cp], self.w, self.h)
        if len(sp) < 3:
            return None
        pygame.draw.polygon(self.screen, color, sp, width)
        return cp

    def _line(self, a, b, color, width):
        cam = self.cam
        ca, cb = cam.to_cam(a), cam.to_cam(b)
        if ca[2] < NEAR and cb[2] < NEAR:
            return
        if ca[2] < NEAR or cb[2] < NEAR:
            t = (NEAR - ca[2]) / (cb[2] - ca[2])
            c = (ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, NEAR)
            if ca[2] < NEAR:
                ca = c
            else:
                cb = c
        pygame.draw.line(self.screen, color, cam.project(ca), cam.project(cb), width)

    # ------------------------------------------------------------- frame --
    def draw_world(self, game):
        self.screen.blit(self.bg, (0, 0))
        for pts, col in self.goal_polys:
            self._poly(pts, col)
        for a, b, col, w in self.net_lines:
            self._line(a, b, col, w)
        for pts, col in self.static_polys:
            self._poly(pts, col)
        for a, b, col, w in self.static_lines:
            self._line(a, b, col, w)
        self._draw_pads(game)
        self._draw_shadows(game)

        items = []  # (depth, kind, payload)
        self._queue_goal_frames(items)
        for car in game.cars:
            if not car.demolished:
                self._queue_car(items, car, car is game.player)
        if game.ball.visible:
            self._queue_ball(items, game.ball)
        self._queue_pad_orbs(items, game.pads)
        self._queue_particles(items, game.particles)
        items.sort(key=lambda it: -it[0])
        scr = self.screen
        for depth, kind, data in items:
            if kind == "poly":
                pygame.draw.polygon(scr, data[1], data[0])
                if len(data) > 2:
                    pygame.draw.polygon(scr, data[2], data[0], 1)
            elif kind == "circle":
                pygame.draw.circle(scr, data[1], data[0], data[2])
            elif kind == "line":
                pygame.draw.line(scr, data[2], data[0], data[1], data[3])
            elif kind == "group":
                for poly in data:
                    pygame.draw.polygon(scr, poly[1], poly[0])
            elif kind == "ball":
                self._draw_ball(*data)
        self._draw_name_tags(game)

    def _draw_pads(self, game):
        for pad in game.pads:
            r = pad.radius * 0.8
            col = (255, 200, 40) if pad.active else (70, 60, 40)
            pts = [Vec3(pad.pos.x + math.cos(a) * r, 0.03, pad.pos.z + math.sin(a) * r)
                   for a in (i * math.pi / 4 for i in range(8))]
            self._poly(pts, col if pad.big else mix(col, (40, 40, 40), 0.3))

    def _draw_shadows(self, game):
        b = game.ball
        if b.visible:
            r = BALL_RADIUS * clamp(1.0 - b.pos.y / 30.0, 0.35, 1.0)
            pts = [Vec3(b.pos.x + math.cos(a) * r, 0.04, b.pos.z + math.sin(a) * r)
                   for a in (i * math.pi / 8 for i in range(16))]
            self._poly(pts, (12, 36, 20))
        for car in game.cars:
            if car.demolished:
                continue
            f, r = car.forward_flat(), car.right_flat()
            c = Vec3(car.pos.x, 0.04, car.pos.z)
            k = clamp(1.0 - car.pos.y / 20.0, 0.4, 1.0)
            hx, hz = CAR_HALF.x * 1.1 * k, CAR_HALF.z * 1.05 * k
            pts = [c + r * hx + f * hz, c - r * hx + f * hz, c - r * hx - f * hz, c + r * hx - f * hz]
            self._poly(pts, (12, 36, 20))

    def _queue_faces(self, items, faces, color, outline=None):
        cam = self.cam
        for corners, normal in faces:
            # back-face culling
            if (corners[0] - cam.pos).dot(normal) >= 0:
                continue
            cp = clip_poly([cam.to_cam(p) for p in corners])
            if len(cp) < 3:
                continue
            depth = sum(c[2] for c in cp) / len(cp)
            sp = clip_screen([cam.project(c) for c in cp], self.w, self.h)
            if len(sp) < 3:
                continue
            col = shade(color, normal)
            if outline:
                items.append((depth, "poly", (sp, col, outline)))
            else:
                items.append((depth, "poly", (sp, col)))

    def _queue_car(self, items, car, is_player):
        right, up, fwd = car.basis()
        col = TEAM_COLORS[car.team]
        hx, hy, hz = CAR_HALF.x, CAR_HALF.y, CAR_HALF.z
        parts = []
        # wheels first so the body is painted over them
        wr = 0.3
        for sx in (-1, 1):
            for sz in (-1, 1):
                wc = car.pos + right * (sx * (hx + 0.02)) + fwd * (sz * hz * 0.68) - up * (hy * 0.45)
                self._queue_faces(parts, box_faces(wc, right, up, fwd, 0.14, wr, wr), (25, 25, 30))
        parts.sort(key=lambda it: -it[0])
        n_wheel = len(parts)
        body_c = car.pos + up * (-0.05)
        self._queue_faces(parts, box_faces(body_c, right, up, fwd, hx, hy * 0.75, hz), col)
        cab_c = car.pos + up * (hy * 0.75) - fwd * 0.2
        cab_col = mix(col, (230, 240, 255), 0.55)
        self._queue_faces(parts, box_faces(cab_c, right, up, fwd, hx * 0.78, hy * 0.55, hz * 0.5), cab_col)
        sp_c = car.pos + up * (hy * 0.95) - fwd * (hz * 0.9)
        self._queue_faces(parts, box_faces(sp_c, right, up, fwd, hx * 0.95, 0.05, 0.12), mix(col, (0, 0, 0), 0.4))
        cc = self.cam.to_cam(car.pos)
        if parts:
            items.append((cc[2], "group", [p[2] for p in parts[:n_wheel]] + [p[2] for p in parts[n_wheel:]]))
        # player marker
        if is_player:
            top = car.pos + Vec3(0, 1.5, 0)
            c = self.cam.to_cam(top)
            if c[2] > NEAR:
                p = self.cam.project(c)
                s = clamp(140.0 / c[2], 3, 12)
                tri = [(p[0] - s, p[1] - s * 1.4), (p[0] + s, p[1] - s * 1.4), (p[0], p[1])]
                items.append((c[2] - 3, "poly", (tri, (120, 255, 140))))

    def _queue_ball(self, items, ball):
        c = self.cam.to_cam(ball.pos)
        if c[2] < NEAR + BALL_RADIUS * 0.3:
            return
        items.append((c[2], "ball", (ball, c)))

    def _draw_ball(self, ball, c):
        cam = self.cam
        p = cam.project(c)
        r = cam.focal * BALL_RADIUS / c[2]
        if r > 4000:
            return
        scr = self.screen
        ri = max(1, int(r))
        pygame.draw.circle(scr, (90, 95, 110), p, ri)
        pygame.draw.circle(scr, (225, 228, 238), p, max(1, int(r * 0.93)))
        # light highlight toward LIGHT direction (screen space approx)
        lx = LIGHT.dot(cam.right)
        ly = LIGHT.dot(cam.up)
        hp = (p[0] + lx * r * 0.35, p[1] - ly * r * 0.35)
        pygame.draw.circle(scr, (250, 250, 255), hp, max(1, int(r * 0.45)))
        # rolling panels
        to_cam = (cam.pos - ball.pos).normalized()
        for pan in ball.panels:
            facing = pan.dot(to_cam)
            if facing < 0.15:
                continue
            wp = ball.pos + pan * (BALL_RADIUS * 0.92)
            pc = cam.to_cam(wp)
            if pc[2] < NEAR:
                continue
            pp = cam.project(pc)
            pr = max(1, int(r * 0.2 * facing))
            pygame.draw.circle(scr, (70, 75, 95), pp, pr)

    def _queue_goal_frames(self, items):
        cam = self.cam
        for sz in (-1, 1):
            z = sz * FIELD_L
            col = mix(TEAM_COLORS[0 if sz < 0 else 1], (255, 255, 255), 0.4)
            segs = ((Vec3(-GOAL_W, 0, z), Vec3(-GOAL_W, GOAL_H, z)),
                    (Vec3(GOAL_W, 0, z), Vec3(GOAL_W, GOAL_H, z)),
                    (Vec3(-GOAL_W, GOAL_H, z), Vec3(GOAL_W, GOAL_H, z)))
            for a, b in segs:
                ca, cb = cam.to_cam(a), cam.to_cam(b)
                if ca[2] < NEAR or cb[2] < NEAR:
                    continue
                depth = (ca[2] + cb[2]) / 2
                w = int(clamp(25.0 / depth * 4, 2, 10))
                items.append((depth, "line", (cam.project(ca), cam.project(cb), col, w)))

    def _queue_pad_orbs(self, items, pads):
        cam = self.cam
        bob = math.sin(pygame.time.get_ticks() / 300.0) * 0.15
        for pad in pads:
            if not (pad.big and pad.active):
                continue
            c = cam.to_cam(pad.pos + Vec3(0, 1.0 + bob, 0))
            if c[2] < NEAR:
                continue
            r = cam.focal * 0.55 / c[2]
            if r < 1:
                continue
            p = cam.project(c)
            items.append((c[2] + 0.01, "circle", (p, (255, 170, 30), int(r) + 1)))
            items.append((c[2], "circle", (p, (255, 240, 150), int(r * 0.6) + 1)))

    def _queue_particles(self, items, particles):
        cam = self.cam
        for p in particles:
            c = cam.to_cam(p.pos)
            if c[2] < NEAR:
                continue
            t = p.life / p.max_life
            r = cam.focal * p.size * (0.4 + 0.6 * t) / c[2]
            if r < 0.6:
                continue
            col = mix((40, 30, 30), p.color, min(1.0, t * 1.5))
            items.append((c[2], "circle", (cam.project(c), col, min(int(r) + 1, 60))))

    def _draw_name_tags(self, game):
        cam = self.cam
        for car in game.cars:
            if car.demolished or car is game.player:
                continue
            c = cam.to_cam(car.pos + Vec3(0, 1.6, 0))
            if c[2] < NEAR or c[2] > 70:
                continue
            p = cam.project(c)
            key = (car.name, car.team)
            surf = self.name_cache.get(key)
            if surf is None:
                surf = self.font_small.render(car.name, True, mix(TEAM_COLORS[car.team], (255, 255, 255), 0.5))
                self.name_cache[key] = surf
            self.screen.blit(surf, (p[0] - surf.get_width() / 2, p[1] - surf.get_height()))


class CameraRig:
    """Chase camera with optional ball cam, smoothed."""

    def __init__(self, cam):
        self.cam = cam
        self.ball_cam = True
        self.pos = Vec3(0, 5, -50)
        self.look = Vec3(0, 0, 0)
        self.distance = 8.5
        self.height = 3.3

    def snap(self, car, ball):
        self.update(car, ball, 1.0, snap=True)

    def update(self, car, ball, dt, snap=False):
        if car.demolished:
            want_look = ball.pos
            want_pos = self.pos
        else:
            if self.ball_cam and ball.visible:
                d = (ball.pos - car.pos)
                dflat = d.flat()
                if dflat.length() < 0.5:
                    dflat = car.forward_flat()
                dirv = dflat.normalized()
                want_pos = car.pos - dirv * self.distance + Vec3(0, self.height, 0)
                # raise camera a bit when the ball is high
                want_pos.y += clamp(d.y * 0.15, 0, 3.5)
                # look between car and ball, but keep the car inside the view
                car_dir = (car.pos - want_pos).normalized()
                t = 0.4
                for _ in range(8):
                    want_look = vlerp(car.pos + Vec3(0, 1.6, 0), ball.pos, t)
                    if (want_look - want_pos).normalized().dot(car_dir) > 0.94:
                        break
                    t *= 0.7
            else:
                f = car.vel.flat()
                if f.length() < 3.0 or not car.on_ground:
                    f = car.forward_flat()
                f = f.normalized()
                want_pos = car.pos - f * self.distance + Vec3(0, self.height, 0)
                want_look = car.pos + f * 4.0 + Vec3(0, 1.0, 0)
        k = 1.0 if snap else 1.0 - math.exp(-dt * 9.0)
        kl = 1.0 if snap else 1.0 - math.exp(-dt * 14.0)
        self.pos = vlerp(self.pos, want_pos, k)
        self.look = vlerp(self.look, want_look, kl)
        # keep camera in the arena
        p = self.pos
        in_goal = abs(p.z) > FIELD_L - 0.5 and abs(p.x) < GOAL_W - 0.5 and p.y < GOAL_H - 0.3
        p.x = clamp(p.x, -FIELD_W + 0.5, FIELD_W - 0.5)
        p.y = clamp(p.y, 0.6, FIELD_H - 0.5)
        zl = FIELD_L + GOAL_D - 0.5 if in_goal else FIELD_L - 0.5
        p.z = clamp(p.z, -zl, zl)
        # chamfered corners
        lim = FIELD_W + FIELD_L - 8.0 - 0.8
        excess = abs(p.x) + abs(p.z) - lim
        if excess > 0 and abs(p.z) < FIELD_L:
            p.x -= math.copysign(excess / 2, p.x)
            p.z -= math.copysign(excess / 2, p.z)
        self.cam.pos = p
        self.cam.target = self.look
        self.cam.update_basis()
