package com.apexgp.game.keyboard;

import android.graphics.Color;

final class KeyboardTheme {
    static final KeyboardTheme[] VALUES = {
            new KeyboardTheme(
                    Color.rgb(11, 16, 32),
                    Color.rgb(24, 34, 53),
                    Color.rgb(39, 52, 73),
                    Color.rgb(248, 250, 252),
                    Color.rgb(56, 189, 248),
                    Color.rgb(14, 165, 233),
                    Color.rgb(255, 255, 255)),
            new KeyboardTheme(
                    Color.rgb(18, 9, 31),
                    Color.rgb(37, 20, 67),
                    Color.rgb(59, 28, 104),
                    Color.rgb(245, 243, 255),
                    Color.rgb(192, 132, 252),
                    Color.rgb(168, 85, 247),
                    Color.rgb(255, 255, 255)),
            new KeyboardTheme(
                    Color.rgb(42, 18, 21),
                    Color.rgb(73, 35, 42),
                    Color.rgb(99, 49, 58),
                    Color.rgb(255, 247, 237),
                    Color.rgb(251, 146, 60),
                    Color.rgb(249, 115, 22),
                    Color.rgb(255, 255, 255)),
            new KeyboardTheme(
                    Color.rgb(244, 244, 245),
                    Color.rgb(255, 255, 255),
                    Color.rgb(228, 228, 231),
                    Color.rgb(24, 24, 27),
                    Color.rgb(37, 99, 235),
                    Color.rgb(147, 197, 253),
                    Color.rgb(255, 255, 255))
    };

    final int background;
    final int key;
    final int special;
    final int text;
    final int accent;
    final int pressed;
    final int onAccent;

    private KeyboardTheme(
            int background,
            int key,
            int special,
            int text,
            int accent,
            int pressed,
            int onAccent) {
        this.background = background;
        this.key = key;
        this.special = special;
        this.text = text;
        this.accent = accent;
        this.pressed = pressed;
        this.onAccent = onAccent;
    }

    static KeyboardTheme fromId(int id) {
        if (id < 0 || id >= VALUES.length) {
            return VALUES[0];
        }
        return VALUES[id];
    }
}
