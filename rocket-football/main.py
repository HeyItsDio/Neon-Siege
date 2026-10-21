"""Rocket Football - a 3D car soccer game in pure pygame.

Run:  python main.py
"""
import math
import sys

import pygame

from mathutil import Vec3, clamp, vlerp
from physics import Controls, FIELD_W, FIELD_L, GOAL_W
from game import Game, TEAM_COLORS, TEAM_NAMES
from render import Renderer, CameraRig, mix
from audio import Audio

WIDTH, HEIGHT = 1280, 720
FPS = 60

MODES = [("1v1", 1), ("2v2", 2), ("3v3", 3)]
DIFFS = ["Rookie", "Pro", "All-Star"]
LENGTHS = [2, 3, 5]

CONTROLS_TEXT = [
    ("W / S  or  Up / Down", "Throttle / reverse  (air: pitch)"),
    ("A / D  or  Left / Right", "Steer  (air: yaw)"),
    ("Space  or  Right mouse", "Jump - press again to double jump"),
    ("Space + direction (in air)", "Dodge / flip into the ball"),
    ("Left Shift  or  Left mouse", "Boost"),
    ("Left Ctrl", "Powerslide  (air: hold to air roll)"),
    ("Q / E", "Air roll left / right"),
    ("C", "Toggle ball cam"),
    ("Esc / P", "Pause"),
    ("Gamepad", "LS steer, RT/LT drive, A jump, B boost, X slide, Y cam"),
]


class App:
    def __init__(self):
        pygame.mixer.pre_init(22050, -16, 1, 512)
        pygame.init()
        pygame.display.set_caption("Rocket Football")
        self.screen = pygame.display.set_mode((WIDTH, HEIGHT))
        self.clock = pygame.time.Clock()
        self.renderer = Renderer(self.screen)
        self.rig = CameraRig(self.renderer.cam)
        self.audio = Audio()
        self.f_big = pygame.font.SysFont("arial", 86, bold=True)
        self.f_med = pygame.font.SysFont("arial", 40, bold=True)
        self.f_small = pygame.font.SysFont("arial", 22, bold=True)
        self.f_tiny = pygame.font.SysFont("arial", 16)
        self.joy = None
        self.panel_cache = {}
        self._init_joystick()

        self.mode_i, self.diff_i, self.len_i = 0, 1, 2
        self.menu_i = 0
        self.state = "menu"
        self.pause_i = 0
        self.show_controls = False
        self.game = None
        self.demo = Game(team_size=2, difficulty="Pro", match_minutes=99, human=False)
        self.demo_angle = 0.0
        self.hint_t = 0.0
        self.running = True

    def _init_joystick(self):
        try:
            pygame.joystick.init()
            if pygame.joystick.get_count() > 0:
                self.joy = pygame.joystick.Joystick(0)
                self.joy.init()
        except Exception:
            self.joy = None

    # --------------------------------------------------------- lifecycle --
    def start_match(self):
        size = MODES[self.mode_i][1]
        self.game = Game(team_size=size, difficulty=DIFFS[self.diff_i],
                         match_minutes=LENGTHS[self.len_i], human=True)
        self.rig.ball_cam = True
        self.rig.snap(self.game.player, self.game.ball)
        self.state = "play"
        self.hint_t = 9.0

    def run(self):
        while self.running:
            dt = self.clock.tick(FPS) / 1000.0
            for ev in pygame.event.get():
                self.handle_event(ev)
            self.update(dt)
            self.draw()
            pygame.display.flip()
        pygame.quit()

    # ------------------------------------------------------------- input --
    def handle_event(self, ev):
        if ev.type == pygame.QUIT:
            self.running = False
            return
        if ev.type == pygame.JOYDEVICEADDED and self.joy is None:
            self._init_joystick()
        key = None
        if ev.type == pygame.KEYDOWN:
            key = ev.key
        elif ev.type == pygame.JOYBUTTONDOWN:
            key = {0: pygame.K_RETURN, 1: pygame.K_ESCAPE, 3: pygame.K_c, 7: pygame.K_ESCAPE}.get(ev.button)
            if self.state == "play" and ev.button in (0, 1):
                key = None
        elif ev.type == pygame.JOYHATMOTION:
            hx, hy = ev.value
            key = {(0, 1): pygame.K_UP, (0, -1): pygame.K_DOWN,
                   (-1, 0): pygame.K_LEFT, (1, 0): pygame.K_RIGHT}.get((hx, hy))
        if key is None:
            return

        if self.state == "menu":
            self.menu_key(key)
        elif self.state == "play":
            if key in (pygame.K_ESCAPE, pygame.K_p):
                self.state = "pause"
                self.pause_i = 0
            elif key == pygame.K_c:
                self.rig.ball_cam = not self.rig.ball_cam
        elif self.state == "pause":
            self.pause_key(key)
        elif self.state == "results":
            if key in (pygame.K_RETURN, pygame.K_SPACE):
                self.state = "menu"
            elif key == pygame.K_r:
                self.start_match()
            elif key == pygame.K_ESCAPE:
                self.state = "menu"

    def menu_key(self, key):
        if self.show_controls:
            if key in (pygame.K_RETURN, pygame.K_ESCAPE, pygame.K_SPACE):
                self.show_controls = False
            return
        items = 6
        if key in (pygame.K_UP, pygame.K_w):
            self.menu_i = (self.menu_i - 1) % items
        elif key in (pygame.K_DOWN, pygame.K_s):
            self.menu_i = (self.menu_i + 1) % items
        elif key in (pygame.K_LEFT, pygame.K_RIGHT, pygame.K_a, pygame.K_d):
            d = 1 if key in (pygame.K_RIGHT, pygame.K_d) else -1
            if self.menu_i == 1:
                self.mode_i = (self.mode_i + d) % len(MODES)
            elif self.menu_i == 2:
                self.diff_i = (self.diff_i + d) % len(DIFFS)
            elif self.menu_i == 3:
                self.len_i = (self.len_i + d) % len(LENGTHS)
        elif key in (pygame.K_RETURN, pygame.K_SPACE):
            if self.menu_i == 0:
                self.start_match()
            elif self.menu_i == 1:
                self.mode_i = (self.mode_i + 1) % len(MODES)
            elif self.menu_i == 2:
                self.diff_i = (self.diff_i + 1) % len(DIFFS)
            elif self.menu_i == 3:
                self.len_i = (self.len_i + 1) % len(LENGTHS)
            elif self.menu_i == 4:
                self.show_controls = True
            elif self.menu_i == 5:
                self.running = False
        elif key == pygame.K_ESCAPE:
            self.running = False

    def pause_key(self, key):
        if key in (pygame.K_UP, pygame.K_w):
            self.pause_i = (self.pause_i - 1) % 4
        elif key in (pygame.K_DOWN, pygame.K_s):
            self.pause_i = (self.pause_i + 1) % 4
        elif key in (pygame.K_ESCAPE, pygame.K_p):
            self.state = "play"
        elif key in (pygame.K_RETURN, pygame.K_SPACE):
            if self.pause_i == 0:
                self.state = "play"
            elif self.pause_i == 1:
                self.start_match()
            elif self.pause_i == 2:
                self.state = "menu"
            else:
                self.running = False

    def read_player_controls(self):
        k = pygame.key.get_pressed()
        mb = pygame.mouse.get_pressed()
        c = Controls()
        fwd = (k[pygame.K_w] or k[pygame.K_UP]) - (k[pygame.K_s] or k[pygame.K_DOWN])
        st = (k[pygame.K_d] or k[pygame.K_RIGHT]) - (k[pygame.K_a] or k[pygame.K_LEFT])
        c.throttle = float(fwd)
        c.steer = float(st)
        c.jump = bool(k[pygame.K_SPACE] or mb[2])
        c.boost = bool(k[pygame.K_LSHIFT] or k[pygame.K_RSHIFT] or mb[0])
        slide = bool(k[pygame.K_LCTRL] or k[pygame.K_RCTRL])
        roll = float(k[pygame.K_e] - k[pygame.K_q])
        if self.joy is not None:
            try:
                ax = self.joy.get_axis(0)
                ay = self.joy.get_axis(1)
                if abs(ax) > 0.15:
                    c.steer = clamp(ax, -1.0, 1.0)
                n = self.joy.get_numaxes()
                if n >= 6:
                    rt = (self.joy.get_axis(5) + 1) / 2
                    lt = (self.joy.get_axis(4) + 1) / 2
                    if rt > 0.1 or lt > 0.1:
                        c.throttle = clamp(rt - lt, -1.0, 1.0)
                air_pitch = -ay if abs(ay) > 0.15 else 0.0
                if self.joy.get_button(0):
                    c.jump = True
                if self.joy.get_button(1):
                    c.boost = True
                if self.joy.get_button(2):
                    slide = True
                if not self.game.player.on_ground and abs(ay) > 0.15:
                    c.throttle = air_pitch
            except Exception:
                pass
        c.powerslide = slide
        # air controls: W = nose down (like Rocket League)
        c.pitch = -c.throttle
        if slide:
            c.roll = c.steer
            c.yaw = 0.0
        else:
            c.yaw = c.steer
            c.roll = roll
        if roll:
            c.roll = roll
        return c

    # ------------------------------------------------------------ update --
    def update(self, dt):
        if self.state == "menu":
            self.demo.update(dt)
            self.demo.events.clear()
            if self.demo.state == "over":
                self.demo = Game(team_size=2, difficulty="Pro", match_minutes=99, human=False)
            self.demo_angle += dt * 0.12
            b = self.demo.ball.pos
            cam = self.renderer.cam
            want = Vec3(math.sin(self.demo_angle) * 26, 13.0, math.cos(self.demo_angle) * 34)
            cam.pos = vlerp(cam.pos, want, 1 - math.exp(-dt * 2))
            cam.target = vlerp(cam.target, b, 1 - math.exp(-dt * 3))
            cam.update_basis()
            return
        if self.state == "pause" or self.game is None:
            return
        g = self.game
        self.hint_t = max(0.0, self.hint_t - dt)
        g.player.controls = self.read_player_controls()
        g.update(dt)
        self.audio.handle_events(g.events)
        g.events.clear()
        self.rig.update(g.player, g.ball, dt)
        if g.state == "over" and self.state == "play":
            self.state = "results"

    # -------------------------------------------------------------- draw --
    def text(self, font, s, color, pos, anchor="center", shadow=True):
        surf = font.render(s, True, color)
        rect = surf.get_rect(**{anchor: pos})
        if shadow:
            sh = font.render(s, True, (0, 0, 0))
            self.screen.blit(sh, rect.move(2, 2))
        self.screen.blit(surf, rect)
        return rect

    def panel(self, rect, color=(0, 0, 0), alpha=160, radius=12):
        key = (rect[2], rect[3], color, alpha, radius)
        s = self.panel_cache.get(key)
        if s is None:
            s = pygame.Surface((rect[2], rect[3]), pygame.SRCALPHA)
            pygame.draw.rect(s, (*color, alpha), (0, 0, rect[2], rect[3]), border_radius=radius)
            if len(self.panel_cache) > 64:
                self.panel_cache.clear()
            self.panel_cache[key] = s
        self.screen.blit(s, (rect[0], rect[1]))

    def draw(self):
        if self.state == "menu":
            self.renderer.draw_world(self.demo)
            self.draw_menu()
            return
        g = self.game
        self.renderer.draw_world(g)
        self.draw_hud(g)
        if self.state == "pause":
            self.draw_pause()
        elif self.state == "results":
            self.draw_results(g)

    def draw_menu(self):
        self.panel((0, 0, WIDTH, HEIGHT), alpha=110, radius=0)
        self.text(self.f_big, "ROCKET FOOTBALL", (255, 255, 255), (WIDTH // 2, 120))
        self.text(self.f_small, "3D car soccer  -  drive, jump, boost and score!", (190, 200, 255), (WIDTH // 2, 185))
        if self.show_controls:
            self.draw_controls()
            return
        items = ["PLAY",
                 f"MODE:  < {MODES[self.mode_i][0]} >",
                 f"BOTS:  < {DIFFS[self.diff_i]} >",
                 f"TIME:  < {LENGTHS[self.len_i]} min >",
                 "CONTROLS",
                 "QUIT"]
        y0 = 280
        for i, s in enumerate(items):
            sel = i == self.menu_i
            col = (255, 220, 80) if sel else (220, 220, 230)
            if sel:
                self.panel((WIDTH // 2 - 200, y0 + i * 58 - 24, 400, 48), color=(40, 60, 160), alpha=170)
            self.text(self.f_med if i == 0 else self.f_small, s, col, (WIDTH // 2, y0 + i * 58))
        self.text(self.f_tiny, "Up/Down to select   Left/Right to change   Enter to confirm",
                  (180, 180, 200), (WIDTH // 2, HEIGHT - 30))

    def draw_controls(self):
        self.panel((WIDTH // 2 - 420, 230, 840, 430), alpha=190)
        y = 262
        for k, d in CONTROLS_TEXT:
            self.text(self.f_small, k, (255, 220, 80), (WIDTH // 2 - 30, y), anchor="midright")
            self.text(self.f_small, d, (230, 230, 240), (WIDTH // 2 + 10, y), anchor="midleft")
            y += 38
        self.text(self.f_tiny, "Press Enter to go back", (180, 180, 200), (WIDTH // 2, 640))

    def draw_hud(self, g):
        W = WIDTH
        # scoreboard
        self.panel((W // 2 - 190, 10, 380, 64), alpha=170)
        pygame.draw.rect(self.screen, TEAM_COLORS[0], (W // 2 - 190, 10, 100, 64), border_radius=12)
        pygame.draw.rect(self.screen, TEAM_COLORS[1], (W // 2 + 90, 10, 100, 64), border_radius=12)
        self.text(self.f_med, str(g.scores[0]), (255, 255, 255), (W // 2 - 140, 42))
        self.text(self.f_med, str(g.scores[1]), (255, 255, 255), (W // 2 + 140, 42))
        clock_col = (255, 120, 120) if (not g.overtime and g.time_left < 30) else (255, 255, 255)
        self.text(self.f_med, g.clock_text(), clock_col, (W // 2, 42))
        if g.overtime:
            self.text(self.f_tiny, "OVERTIME", (255, 200, 80), (W // 2, 86))
        elif g.time_left <= 0 and g.state == "play":
            self.text(self.f_tiny, "0:00 - waiting for ball to touch ground", (255, 200, 80), (W // 2, 86))

        p = g.player
        # boost meter
        cx, cy, r = W - 95, HEIGHT - 95, 70
        pygame.draw.circle(self.screen, (15, 15, 30), (cx, cy), r)
        pygame.draw.circle(self.screen, (60, 60, 90), (cx, cy), r, 3)
        frac = p.boost / 100.0
        if frac > 0:
            rect = pygame.Rect(cx - r + 6, cy - r + 6, 2 * r - 12, 2 * r - 12)
            start = math.pi * 1.25 - frac * math.pi * 1.5
            col = (255, 170, 40) if frac < 1 else (255, 230, 90)
            pygame.draw.arc(self.screen, col, rect, start, math.pi * 1.25, 12)
        self.text(self.f_med, str(int(p.boost)), (255, 255, 255), (cx, cy - 4))
        self.text(self.f_tiny, "BOOST", (200, 200, 220), (cx, cy + 30))
        sp = p.speed()
        self.text(self.f_tiny, f"{sp * 10:.0f} km/h", (220, 220, 230), (cx, cy - r - 14))
        if p.supersonic:
            self.text(self.f_small, "SUPERSONIC", (120, 230, 255), (cx, cy - r - 40))
        self.text(self.f_tiny, "BALL CAM: " + ("ON" if self.rig.ball_cam else "OFF") + "  (C)",
                  (200, 200, 220), (W - 20, HEIGHT - 12), anchor="bottomright")

        self.draw_minimap(g)
        self.draw_ball_indicator(g)

        # feed
        y = 90
        for text, ttl in g.feed:
            a = clamp(ttl, 0, 1)
            col = mix((60, 60, 60), (255, 255, 255), a)
            self.text(self.f_tiny, text, col, (W - 20, y), anchor="topright")
            y += 22

        # big center messages
        if g.state == "countdown":
            n = math.ceil(g.state_t)
            self.text(self.f_big, str(n), (255, 255, 255), (W // 2, HEIGHT // 2 - 80))
            if g.overtime:
                self.text(self.f_med, "OVERTIME", (255, 200, 80), (W // 2, HEIGHT // 2 - 160))
        elif g.state == "play" and g.time_left > 0 and g.match_time - g.time_left < 0.8 and not g.overtime:
            self.text(self.f_big, "GO!", (120, 255, 140), (W // 2, HEIGHT // 2 - 80))
        elif g.state == "goal":
            col = TEAM_COLORS[g.last_goal_team]
            pulse = 1.0 + 0.06 * math.sin(pygame.time.get_ticks() / 80.0)
            surf = self.f_big.render("GOAL!", True, col)
            surf = pygame.transform.rotozoom(surf, 0, 1.3 * pulse)
            self.screen.blit(surf, surf.get_rect(center=(W // 2, HEIGHT // 2 - 100)))
            if g.last_scorer:
                self.text(self.f_small, g.last_scorer, (255, 255, 255), (W // 2, HEIGHT // 2 - 20))
        if p.demolished:
            self.text(self.f_med, f"DEMOLISHED - respawn in {max(0.0, p.respawn_timer):.1f}",
                      (255, 120, 80), (W // 2, HEIGHT // 2 + 60))

        if self.hint_t > 0:
            a = int(clamp(self.hint_t, 0, 1) * 170)
            self.panel((20, HEIGHT - 120, 480, 100), alpha=a)
            lines = ["W/S drive  A/D steer  SPACE jump/flip",
                     "SHIFT boost  CTRL powerslide  Q/E air roll",
                     "C ball cam   ESC pause"]
            for i, s in enumerate(lines):
                self.text(self.f_tiny, s, (230, 230, 240), (36, HEIGHT - 108 + i * 28), anchor="topleft")

    def draw_minimap(self, g):
        mw, mh = 120, 168
        x0, y0 = 20, 20
        self.panel((x0 - 6, y0 - 6, mw + 12, mh + 12), alpha=150, radius=8)
        sx = mw / (2 * FIELD_W)
        sz = mh / (2 * FIELD_L)

        def m(p):
            # blue goal at the bottom
            return (x0 + (p.x + FIELD_W) * sx, y0 + (FIELD_L - p.z) * sz)

        pygame.draw.rect(self.screen, (30, 80, 45), (x0, y0, mw, mh))
        pygame.draw.line(self.screen, (200, 220, 200), (x0, y0 + mh / 2), (x0 + mw, y0 + mh / 2), 1)
        gw = GOAL_W * 2 * sx
        pygame.draw.rect(self.screen, TEAM_COLORS[1], (x0 + mw / 2 - gw / 2, y0 - 4, gw, 4))
        pygame.draw.rect(self.screen, TEAM_COLORS[0], (x0 + mw / 2 - gw / 2, y0 + mh, gw, 4))
        for pad in g.pads:
            if pad.active and pad.big:
                pygame.draw.circle(self.screen, (255, 200, 40), m(pad.pos), 2)
        for car in g.cars:
            if car.demolished:
                continue
            c = m(car.pos)
            f = car.forward_flat()
            r = car.right_flat()
            tip = (c[0] + f.x * 6, c[1] - f.z * 6)
            l = (c[0] + r.x * 3.5 - f.x * 3, c[1] - r.z * 3.5 + f.z * 3)
            rr = (c[0] - r.x * 3.5 - f.x * 3, c[1] + r.z * 3.5 + f.z * 3)
            col = TEAM_COLORS[car.team]
            pygame.draw.polygon(self.screen, col, [tip, l, rr])
            if car is g.player:
                pygame.draw.circle(self.screen, (120, 255, 140), c, 6, 1)
        if g.ball.visible:
            pygame.draw.circle(self.screen, (255, 255, 255), m(g.ball.pos), 3)

    def draw_ball_indicator(self, g):
        if not g.ball.visible:
            return
        cam = self.renderer.cam
        c = cam.to_cam(g.ball.pos)
        if c[2] > 0.5:
            sx, sy = cam.project(c)
            if 0 <= sx <= WIDTH and 0 <= sy <= HEIGHT:
                return
        ang = math.atan2(-c[1], c[0])
        cx, cy = WIDTH / 2, HEIGHT / 2
        rad = min(WIDTH, HEIGHT) * 0.42
        px, py = cx + math.cos(ang) * rad, cy + math.sin(ang) * rad
        tip = (px + math.cos(ang) * 16, py + math.sin(ang) * 16)
        l = (px + math.cos(ang + 2.4) * 12, py + math.sin(ang + 2.4) * 12)
        r = (px + math.cos(ang - 2.4) * 12, py + math.sin(ang - 2.4) * 12)
        pygame.draw.polygon(self.screen, (255, 255, 255), [tip, l, r])
        pygame.draw.polygon(self.screen, (0, 0, 0), [tip, l, r], 2)

    def draw_pause(self):
        self.panel((0, 0, WIDTH, HEIGHT), alpha=140, radius=0)
        self.text(self.f_big, "PAUSED", (255, 255, 255), (WIDTH // 2, 200))
        for i, s in enumerate(["RESUME", "RESTART", "MAIN MENU", "QUIT"]):
            sel = i == self.pause_i
            if sel:
                self.panel((WIDTH // 2 - 160, 300 + i * 60 - 24, 320, 48), color=(40, 60, 160), alpha=180)
            self.text(self.f_small, s, (255, 220, 80) if sel else (230, 230, 240), (WIDTH // 2, 300 + i * 60))

    def draw_results(self, g):
        self.panel((0, 0, WIDTH, HEIGHT), alpha=150, radius=0)
        w = g.winner
        if w is None:
            title, col = "DRAW", (255, 255, 255)
        else:
            title = f"{TEAM_NAMES[w]} WINS!"
            col = TEAM_COLORS[w]
        self.text(self.f_big, title, col, (WIDTH // 2, 110))
        if w is not None:
            sub = "VICTORY" if w == g.player.team else "DEFEAT"
            self.text(self.f_med, sub, (255, 255, 255), (WIDTH // 2, 180))
        self.text(self.f_med, f"{g.scores[0]}  -  {g.scores[1]}", (255, 255, 255), (WIDTH // 2, 235))
        cols = ["PLAYER", "GOALS", "SHOTS", "SAVES", "TOUCHES", "DEMOS"]
        xs = [WIDTH // 2 - 300, WIDTH // 2 - 110, WIDTH // 2 - 10, WIDTH // 2 + 90, WIDTH // 2 + 200, WIDTH // 2 + 310]
        y = 300
        self.panel((WIDTH // 2 - 380, y - 24, 760, 50 + 36 * len(g.cars)), alpha=170)
        for x, cname in zip(xs, cols):
            self.text(self.f_tiny, cname, (200, 200, 220), (x, y))
        y += 36
        for car in sorted(g.cars, key=lambda c: c.team):
            col = mix(TEAM_COLORS[car.team], (255, 255, 255), 0.35)
            vals = [car.name, car.stats["goals"], car.stats["shots"], car.stats["saves"],
                    car.stats["touches"], car.stats["demos"]]
            for x, v in zip(xs, vals):
                self.text(self.f_small, str(v), col, (x, y))
            y += 36
        self.text(self.f_small, "Enter - main menu      R - rematch", (230, 230, 240), (WIDTH // 2, HEIGHT - 50))


def main():
    App().run()


if __name__ == "__main__":
    sys.exit(main())
