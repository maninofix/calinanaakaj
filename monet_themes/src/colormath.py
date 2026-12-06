"""Pure-python color helpers: parsing, mixing, toning, contrast.

All colors are handled as 0xRRGGBB ints unless a name says otherwise.
"""

import re

HEX_RE = re.compile(r"^#?([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$")


def parse_hex(text):
    if not isinstance(text, str):
        return None
    text = text.strip()
    if not HEX_RE.match(text):
        return None
    raw = text.lstrip("#")
    if len(raw) == 3:
        raw = "".join(ch * 2 for ch in raw)
    if len(raw) == 8:
        raw = raw[2:]
    try:
        value = int(raw, 16)
    except ValueError:
        return None
    return value & 0xFFFFFF


def to_hex(rgb):
    return "#{:02X}{:02X}{:02X}".format((rgb >> 16) & 0xFF, (rgb >> 8) & 0xFF, rgb & 0xFF)


def rgb_to_hsv(rgb):
    r = ((rgb >> 16) & 0xFF) / 255.0
    g = ((rgb >> 8) & 0xFF) / 255.0
    b = (rgb & 0xFF) / 255.0
    mx = max(r, g, b)
    mn = min(r, g, b)
    d = mx - mn
    h = 0.0
    if d > 1e-9:
        if mx == r:
            h = ((g - b) / d) % 6.0
        elif mx == g:
            h = (b - r) / d + 2.0
        else:
            h = (r - g) / d + 4.0
        h *= 60.0
    s = 0.0 if mx <= 1e-9 else d / mx
    return h, s, mx


def hsv_to_rgb(h, s, v):
    h = (h % 360.0) / 60.0
    i = int(h)
    f = h - i
    p = v * (1.0 - s)
    q = v * (1.0 - s * f)
    t = v * (1.0 - s * (1.0 - f))
    if i == 0:
        r, g, b = v, t, p
    elif i == 1:
        r, g, b = q, v, p
    elif i == 2:
        r, g, b = p, v, t
    elif i == 3:
        r, g, b = p, q, v
    elif i == 4:
        r, g, b = t, p, v
    else:
        r, g, b = v, p, q
    return (
        min(255, max(0, int(round(r * 255.0)))),
        min(255, max(0, int(round(g * 255.0)))),
        min(255, max(0, int(round(b * 255.0)))),
    )


def pack(r, g, b):
    return (r << 16) | (g << 8) | b


def mix(a, b, t):
    ta = 1.0 - t
    return pack(
        int(round(((a >> 16) & 0xFF) * ta + ((b >> 16) & 0xFF) * t)),
        int(round(((a >> 8) & 0xFF) * ta + ((b >> 8) & 0xFF) * t)),
        int(round((a & 0xFF) * ta + (b & 0xFF) * t)),
    )


def lighten(color, t):
    return mix(color, 0xFFFFFF, t)


def darken(color, t):
    return mix(color, 0x000000, t)


def scale_value(color, factor):
    h, s, v = rgb_to_hsv(color)
    return pack(*hsv_to_rgb(h, s, max(0.0, min(1.0, v * factor))))


def set_saturation(color, s_target):
    h, s, v = rgb_to_hsv(color)
    return pack(*hsv_to_rgb(h, max(0.0, min(1.0, s_target)), v))


def perceived_brightness(color):
    r = (color >> 16) & 0xFF
    g = (color >> 8) & 0xFF
    b = color & 0xFF
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255.0


def contrast_on(color, dark_text=0x0E1013, light_text=0xFFFFFF):
    return dark_text if perceived_brightness(color) > 0.6 else light_text


def with_alpha(rgb, alpha):
    return (alpha << 24) | (rgb & 0xFFFFFF)
