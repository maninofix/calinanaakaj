"""Bridge to org.telegram.ui.ActionBar.Theme.

Strategy: hook Theme.refreshThemeColors(boolean, boolean).

* before_hooked_method  -> inject palette into `currentColorsNoAccent`, so the
  freshly built table already contains our values.
* after_hooked_method   -> force the same values into the published
  `currentColors` table (theme accent pass may hue-shift some of them) and
  re-run the paint application helpers.

Original values are captured once per color table (detected by a content
fingerprint), so the plugin can restore the pristine theme on unload or when
it is disabled.
"""

from hook_utils import find_class, get_method, get_static_private_field

from src.palette import build_palette

THEME_CLASS = "org.telegram.ui.ActionBar.Theme"

STYLE_KEY = "style"
ACCENT_KEY = "accent_color"
SECONDARY_KEY = "secondary_color"
TERTIARY_KEY = "tertiary_color"
ENABLED_KEY = "enabled"

DEFAULT_ACCENT = "#4FA3FF"
DEFAULT_SECONDARY = "#3E7BFA"
DEFAULT_TERTIARY = "#16212E"


class ThemeRefreshHook(object):
    def __init__(self, bridge):
        self.bridge = bridge

    def before_hooked_method(self, param):
        self.bridge.before_refresh()

    def after_hooked_method(self, param):
        self.bridge.after_refresh(bool(param.args[0]) if param.args else False)


class ThemeBridge(object):
    def __init__(self, plugin):
        self.plugin = plugin
        self.theme = find_class(THEME_CLASS)
        self.keys = {}
        self.saved = {}
        self.saved_fingerprint = None
        self.injected_fingerprint = None
        self.palette_cache = None
        self.palette_signature = None
        self.unhook = None

        if self.theme is None:
            self.plugin.logger.error("Theme class not found, bridge disabled")
            return
        for name in self.plugin.get_theme_key_names():
            try:
                value = getattr(self.theme, name, None)
            except Exception:
                value = None
            if value is None:
                continue
            try:
                self.keys[name] = int(value)
            except (TypeError, ValueError):
                continue
        self.plugin.logger.info("Resolved %d theme color keys", len(self.keys))

    # ----- settings -----

    def _setting(self, key, default):
        return self.plugin.get_setting(key, default)

    def is_enabled(self):
        return bool(self._setting(ENABLED_KEY, True))

    def current_signature(self):
        return (
            self._setting(STYLE_KEY, 0),
            self._setting(ACCENT_KEY, DEFAULT_ACCENT),
            self._setting(SECONDARY_KEY, DEFAULT_SECONDARY),
            self._setting(TERTIARY_KEY, DEFAULT_TERTIARY),
        )

    def current_palette(self):
        signature = self.current_signature()
        if self.palette_cache is None or signature != self.palette_signature:
            style = signature[0]
            palette = build_palette(
                signature[1],
                signature[2],
                signature[3],
                style,
            )
            self.palette_cache = {
                name: color
                for name, color in palette.items()
                if name in self.keys
            }
            self.palette_signature = signature
            self.plugin.logger.info(
                "Palette rebuilt: style=%s, %d keys resolved",
                style,
                len(self.palette_cache),
            )
        return self.palette_cache

    # ----- hooks -----

    def install(self):
        if self.theme is None or self.unhook is not None:
            return self.unhook is not None
        method = get_method(THEME_CLASS, "refreshThemeColors", "boolean", "boolean")
        if method is None:
            self.plugin.logger.error("Theme.refreshThemeColors(boolean, boolean) not found")
            return False
        self.unhook = self.plugin.hook_method(method, ThemeRefreshHook(self))
        if self.unhook:
            self.plugin.logger.info("Hooked Theme.refreshThemeColors")
        return bool(self.unhook)

    def uninstall(self):
        if self.unhook:
            try:
                self.plugin.unhook_method(self.unhook)
            except Exception:
                self.plugin.logger.exception("Failed to unhook")
            self.unhook = None

    def before_refresh(self):
        try:
            if self.theme is None or not self.is_enabled():
                return
            palette = self.current_palette()
            table = get_static_private_field(self.theme, "currentColorsNoAccent")
            if table is None:
                return
            fingerprint = self.table_fingerprint(table)
            if fingerprint != self.injected_fingerprint:
                self.capture_originals(table)
                self.saved_fingerprint = fingerprint
            for name, color in palette.items():
                table.put(self.keys[name], color)
            self.injected_fingerprint = self.table_fingerprint(table)
        except Exception:
            self.plugin.logger.exception("before_refresh failed")

    def after_refresh(self, bg):
        try:
            if self.theme is None or not self.is_enabled():
                return
            palette = self.current_palette()
            table = get_static_private_field(self.theme, "currentColors")
            if table is None:
                return
            for name, color in palette.items():
                table.put(self.keys[name], color)
            self.reapply_paints(bg)
        except Exception:
            self.plugin.logger.exception("after_refresh failed")

    def reapply_paints(self, bg):
        for call in (
            lambda: self.theme.applyCommonTheme(),
            lambda: self.theme.applyDialogsTheme(),
            lambda: self.theme.applyProfileTheme(),
            lambda: self.theme.applyChatTheme(False, bg),
        ):
            try:
                call()
            except Exception:
                pass

    # ----- restore -----

    def capture_originals(self, table):
        self.saved = {}
        for name, key in self.keys.items():
            try:
                value = table.get(key, -1)
            except Exception:
                continue
            if value != -1:
                self.saved[name] = value

    def restore(self):
        if not self.saved:
            return
        try:
            table = get_static_private_field(self.theme, "currentColorsNoAccent")
            if table is not None:
                for name, value in self.saved.items():
                    key = self.keys.get(name)
                    if key is not None:
                        table.put(key, value)
            self.saved = {}
            self.saved_fingerprint = None
            self.injected_fingerprint = None
            self.theme.refreshThemeColors()
            self.plugin.logger.info("Original theme colors restored")
        except Exception:
            self.plugin.logger.exception("restore failed")

    def refresh(self):
        try:
            if self.theme is None:
                return False
            self.theme.refreshThemeColors()
            return True
        except Exception:
            self.plugin.logger.exception("refresh failed")
            return False

    # ----- helpers -----

    def table_fingerprint(self, table):
        try:
            parts = [table.size()]
            for key in self.keys.values():
                parts.append(table.get(key, -1))
            return hash(tuple(parts))
        except Exception:
            return None
