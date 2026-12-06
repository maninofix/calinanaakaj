from typing import Any, List

from android.graphics import Color
from android.graphics.drawable import GradientDrawable
from android.view import Gravity, View
from android.widget import LinearLayout
from android.widget import TextView

from org.telegram.messenger import AndroidUtilities
from org.telegram.ui.Components import LayoutHelper

from base_plugin import BasePlugin
from elyx import strings
from ui.settings import (
    Custom,
    Divider,
    Header,
    Input,
    Selector,
    SimpleSettingFactory,
    Switch,
    Text,
)

from src.palette import (
    ALL_KEY_NAMES,
    DEFAULT_ACCENT,
    DEFAULT_SECONDARY,
    DEFAULT_TERTIARY,
    PRESETS,
    STYLE_MONET_DARK,
    parse_hex,
)
from src.theme_hook import (
    ACCENT_KEY,
    ENABLED_KEY,
    SECONDARY_KEY,
    STYLE_KEY,
    TERTIARY_KEY,
    ThemeBridge,
)

COLOR_DEFAULTS = {
    ACCENT_KEY: DEFAULT_ACCENT,
    SECONDARY_KEY: DEFAULT_SECONDARY,
    TERTIARY_KEY: DEFAULT_TERTIARY,
}

plugin_ref = None


def create_preview_view(context, list_view, current_account, class_guid, resources_provider):
    layout = LinearLayout(context)
    layout.setOrientation(LinearLayout.HORIZONTAL)
    layout.setGravity(Gravity.CENTER_VERTICAL)
    padding = AndroidUtilities.dp(16)
    layout.setPadding(padding, AndroidUtilities.dp(10), padding, AndroidUtilities.dp(10))
    return layout


def bind_preview_view(view, item, divider, adapter, list_view):
    if plugin_ref is None:
        return
    layout = view
    colors = [
        plugin_ref.get_setting(ACCENT_KEY, DEFAULT_ACCENT),
        plugin_ref.get_setting(SECONDARY_KEY, DEFAULT_SECONDARY),
        plugin_ref.get_setting(TERTIARY_KEY, DEFAULT_TERTIARY),
    ]
    while layout.getChildCount() > 3:
        layout.removeViewAt(layout.getChildCount() - 1)
    if layout.getChildCount() == 0:
        label = TextView(layout.getContext())
        label.setTextSize(14.0)
        layout.addView(
            label,
            LayoutHelper.createLinear(0, -2, 1.0, -2, 0, 0, 12, 0),
        )
        for _ in colors:
            swatch = View(layout.getContext())
            layout.addView(swatch, LayoutHelper.createLinear(28, 28, 0, 4, 0, 4, 0))
    label = layout.getChildAt(0)
    label.setText(strings("preview_label"))
    parsed = [parse_hex(value) for value in colors]
    for index in range(3):
        swatch = layout.getChildAt(index + 1)
        color = parsed[index]
        if color is None:
            color = 0x808080
        drawable = GradientDrawable()
        drawable.setShape(GradientDrawable.OVAL)
        drawable.setColor(Color.rgb((color >> 16) & 0xFF, (color >> 8) & 0xFF, color & 0xFF))
        swatch.setBackground(drawable)


PreviewFactory = SimpleSettingFactory(
    create_preview_view,
    bind_preview_view,
    is_clickable=False,
    is_shadow=False,
)


class MonetThemePlugin(BasePlugin):
    def on_plugin_load(self):
        global plugin_ref
        plugin_ref = self
        self.bridge = ThemeBridge(self)
        if self.bridge.install():
            if self.bridge.is_enabled():
                self.bridge.refresh()
        else:
            self.logger.error("Theme bridge installation failed")

    def on_plugin_unload(self):
        try:
            if self.bridge is not None:
                self.bridge.restore()
                self.bridge.uninstall()
        except Exception:
            self.logger.exception("Unload cleanup failed")
        global plugin_ref
        plugin_ref = None

    def get_theme_key_names(self):
        return ALL_KEY_NAMES

    # ----- actions -----

    def _apply_theme(self):
        if self.bridge is not None and self.bridge.is_enabled():
            self.bridge.refresh()

    def _on_enabled_change(self, value):
        self.set_setting(ENABLED_KEY, value)
        if self.bridge is None:
            return
        if value:
            self.bridge.refresh()
        else:
            self.bridge.restore()

    def _on_style_change(self, index):
        self.set_setting(STYLE_KEY, index)
        self._apply_theme()

    def _on_color_change(self, key):
        def handler(value):
            if parse_hex(value) is None:
                return
            self.set_setting(key, value.strip())
            self._apply_theme()

        return handler

    def _on_preset_change(self, index):
        if index <= 0:
            return
        names = list(PRESETS.keys())
        if index > len(names):
            return
        accent, secondary, tertiary = PRESETS[names[index - 1]]
        self.set_setting(ACCENT_KEY, accent)
        self.set_setting(SECONDARY_KEY, secondary)
        self.set_setting(TERTIARY_KEY, tertiary)
        self.set_setting("preset", index, reload_settings=True)
        self._apply_theme()

    def _on_apply_click(self, view):
        if self._apply_theme():
            self._bulletin(strings("applied"))
        else:
            self._bulletin(strings("apply_failed"))

    def _on_reset_click(self, view):
        for key, default in COLOR_DEFAULTS.items():
            self.set_setting(key, default)
        self.set_setting(STYLE_KEY, STYLE_MONET_DARK)
        self.set_setting("preset", 0, reload_settings=True)
        self._apply_theme()

    def _bulletin(self, text):
        try:
            from ui.bulletin import BulletinHelper

            BulletinHelper.show_info(text)
        except Exception:
            self.logger.info(text)

    # ----- settings UI -----

    def create_settings(self) -> List[Any]:
        preset_items = [strings("preset_custom")] + [
            strings("preset_" + name) for name in PRESETS.keys()
        ]

        return [
            Header(text=strings("style_header")),
            Switch(
                key=ENABLED_KEY,
                text=strings("enable"),
                subtext=strings("enable_sub"),
                default=True,
                icon="msg_premium_on",
                on_change=self._on_enabled_change,
            ),
            Selector(
                key=STYLE_KEY,
                text=strings("style"),
                default=STYLE_MONET_DARK,
                items=[
                    strings("style_monet_dark"),
                    strings("style_amoled"),
                    strings("style_monet_light"),
                ],
                icon="msg_theme",
                on_change=self._on_style_change,
            ),
            Custom(factory=PreviewFactory.instance.java),
            Divider(text=strings("colors_hint")),
            Header(text=strings("colors_header")),
            Input(
                key=ACCENT_KEY,
                text=strings("accent"),
                subtext=strings("color_sub"),
                default=DEFAULT_ACCENT,
                icon="msg_color1",
                on_change=self._on_color_change(ACCENT_KEY),
            ),
            Input(
                key=SECONDARY_KEY,
                text=strings("secondary"),
                subtext=strings("color_sub"),
                default=DEFAULT_SECONDARY,
                icon="msg_color2",
                on_change=self._on_color_change(SECONDARY_KEY),
            ),
            Input(
                key=TERTIARY_KEY,
                text=strings("tertiary"),
                subtext=strings("color_sub"),
                default=DEFAULT_TERTIARY,
                icon="msg_color3",
                on_change=self._on_color_change(TERTIARY_KEY),
            ),
            Selector(
                key="preset",
                text=strings("preset"),
                default=0,
                items=preset_items,
                icon="msg_saved",
                on_change=self._on_preset_change,
            ),
            Divider(),
            Text(
                text=strings("apply"),
                icon="msg_check",
                accent=True,
                on_click=self._on_apply_click,
            ),
            Text(
                text=strings("reset"),
                subtext=strings("reset_sub"),
                icon="msg_reset",
                red=True,
                on_click=self._on_reset_click,
            ),
        ]
