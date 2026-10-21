"""Small 3D math helpers (pure Python, no numpy required)."""
import math


class Vec3:
    __slots__ = ("x", "y", "z")

    def __init__(self, x=0.0, y=0.0, z=0.0):
        self.x = float(x)
        self.y = float(y)
        self.z = float(z)

    def __add__(self, o):
        return Vec3(self.x + o.x, self.y + o.y, self.z + o.z)

    def __sub__(self, o):
        return Vec3(self.x - o.x, self.y - o.y, self.z - o.z)

    def __mul__(self, s):
        return Vec3(self.x * s, self.y * s, self.z * s)

    __rmul__ = __mul__

    def __truediv__(self, s):
        return Vec3(self.x / s, self.y / s, self.z / s)

    def __neg__(self):
        return Vec3(-self.x, -self.y, -self.z)

    def __iter__(self):
        yield self.x
        yield self.y
        yield self.z

    def __repr__(self):
        return f"Vec3({self.x:.2f}, {self.y:.2f}, {self.z:.2f})"

    def copy(self):
        return Vec3(self.x, self.y, self.z)

    def dot(self, o):
        return self.x * o.x + self.y * o.y + self.z * o.z

    def cross(self, o):
        return Vec3(self.y * o.z - self.z * o.y,
                    self.z * o.x - self.x * o.z,
                    self.x * o.y - self.y * o.x)

    def length_sq(self):
        return self.x * self.x + self.y * self.y + self.z * self.z

    def length(self):
        return math.sqrt(self.length_sq())

    def normalized(self):
        l = self.length()
        if l < 1e-9:
            return Vec3(0.0, 0.0, 0.0)
        return Vec3(self.x / l, self.y / l, self.z / l)

    def flat(self):
        return Vec3(self.x, 0.0, self.z)


UP = Vec3(0.0, 1.0, 0.0)


def clamp(v, lo, hi):
    return lo if v < lo else hi if v > hi else v


def lerp(a, b, t):
    return a + (b - a) * t


def vlerp(a, b, t):
    return Vec3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t)


def wrap_angle(a):
    return (a + math.pi) % (2.0 * math.pi) - math.pi


def basis_from_euler(yaw, pitch, roll):
    """Return (right, up, forward) unit vectors for the given orientation.

    yaw rotates around world Y (0 = facing +Z, positive turns toward +X),
    pitch raises the nose, roll rotates clockwise as seen from behind.
    """
    cr, sr = math.cos(roll), math.sin(roll)
    cp, sp = math.cos(pitch), math.sin(pitch)
    cy, sy = math.cos(yaw), math.sin(yaw)

    def rot(x, y, z):
        # pitch (around X)
        y, z = y * cp + z * sp, -y * sp + z * cp
        # yaw (around Y)
        x, z = x * cy + z * sy, -x * sy + z * cy
        return Vec3(x, y, z)

    right = rot(cr, -sr, 0.0)
    up = rot(sr, cr, 0.0)
    fwd = rot(0.0, 0.0, 1.0)
    return right, up, fwd


def rotate_around(v, axis, angle):
    """Rodrigues rotation of v around a unit axis."""
    c, s = math.cos(angle), math.sin(angle)
    return v * c + axis.cross(v) * s + axis * (axis.dot(v) * (1.0 - c))
