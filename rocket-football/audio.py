"""Procedurally generated sound effects (no asset files needed)."""
import math
import random
from array import array

import pygame

RATE = 22050


class Audio:
    def __init__(self):
        self.enabled = False
        self.sounds = {}
        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(RATE, -16, 1, 512)
            freq, _fmt, channels = pygame.mixer.get_init()
            self.rate = freq
            self.channels = channels
            self._build()
            self.enabled = True
        except Exception:
            self.enabled = False

    def _make(self, samples, volume=0.5):
        data = array("h")
        for s in samples:
            v = int(max(-1.0, min(1.0, s)) * 32767 * volume)
            for _ in range(self.channels):
                data.append(v)
        return pygame.mixer.Sound(buffer=data.tobytes())

    def _build(self):
        r = self.rate

        def env(i, n, attack=0.005):
            t = i / r
            a = min(1.0, t / attack) if attack > 0 else 1.0
            return a * (1.0 - i / n) ** 2

        n = int(r * 0.18)
        self.sounds["hit"] = self._make(
            [env(i, n) * (math.sin(2 * math.pi * 110 * i / r * (1 - i / n * 0.5)) * 0.8 + random.uniform(-0.4, 0.4))
             for i in range(n)], 0.7)
        n = int(r * 0.12)
        self.sounds["bounce"] = self._make(
            [env(i, n) * math.sin(2 * math.pi * 70 * i / r) for i in range(n)], 0.5)
        n = int(r * 0.12)
        self.sounds["jump"] = self._make(
            [env(i, n) * random.uniform(-1, 1) * 0.5 for i in range(n)], 0.25)
        n = int(r * 0.1)
        self.sounds["pad"] = self._make(
            [env(i, n) * math.sin(2 * math.pi * (600 + 900 * i / n) * i / r) for i in range(n)], 0.25)
        n = int(r * 0.25)
        self.sounds["beep"] = self._make(
            [env(i, n, 0.01) * (1 if math.sin(2 * math.pi * 520 * i / r) > 0 else -1) * 0.4 for i in range(n)], 0.3)
        n = int(r * 0.5)
        self.sounds["go"] = self._make(
            [env(i, n, 0.01) * (1 if math.sin(2 * math.pi * 880 * i / r) > 0 else -1) * 0.4 for i in range(n)], 0.3)
        n = int(r * 0.6)
        self.sounds["demo"] = self._make(
            [env(i, n) * (random.uniform(-1, 1) * 0.8 + math.sin(2 * math.pi * 50 * i / r) * 0.5) for i in range(n)], 0.6)
        n = int(r * 1.6)
        horn = []
        for i in range(n):
            t = i / r
            a = min(1.0, t / 0.05) * (1.0 - i / n)
            s = 0.0
            for f in (220, 277, 330, 440):
                ph = (f * t) % 1.0
                s += (2 * ph - 1) * 0.22
            horn.append(a * s + random.uniform(-0.15, 0.15) * a)
        self.sounds["goal"] = self._make(horn, 0.55)

    def play(self, name, volume=1.0):
        if not self.enabled:
            return
        snd = self.sounds.get(name)
        if snd:
            snd.set_volume(max(0.0, min(1.0, volume)))
            snd.play()

    def handle_events(self, events):
        for name, data in events:
            if name == "hit":
                self.play("hit", min(1.0, 0.25 + data / 25.0))
            elif name == "bounce":
                self.play("bounce", min(1.0, data / 25.0))
            elif name == "countdown":
                self.play("beep")
            elif name == "go":
                self.play("go")
            elif name == "goal":
                self.play("goal")
            elif name == "demo":
                self.play("demo")
            elif name == "pad":
                self.play("pad", 0.6 if data else 0.3)
            elif name in ("jump", "dodge"):
                if not getattr(data, "is_ai", True):
                    self.play("jump")
