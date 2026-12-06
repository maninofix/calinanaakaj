"""Palette builder: 3 base colors distributed over Telegram theme keys.

The builder returns a dict {theme_key_name: ARGB int}. Every key name is
resolved against Theme at runtime; unknown keys are skipped, so a newer or
older app build cannot break the plugin.
"""

from src.colormath import (
    contrast_on,
    darken,
    lighten,
    mix,
    pack,
    parse_hex,
    perceived_brightness,
    rgb_to_hsv,
    set_saturation,
    with_alpha,
)

STYLE_MONET_DARK = 0
STYLE_AMOLED = 1
STYLE_MONET_LIGHT = 2

DEFAULT_ACCENT = "#4FA3FF"
DEFAULT_SECONDARY = "#3E7BFA"
DEFAULT_TERTIARY = "#16212E"

PRESETS = {
    "ocean": ("#4FA3FF", "#3E7BFA", "#16212E"),
    "sunset": ("#FF7A5C", "#FFB13D", "#2A1B22"),
    "forest": ("#5BD08A", "#2FA36B", "#15221A"),
    "rose": ("#F072A9", "#8E6BFF", "#241A26"),
    "graphite": ("#8FA3BF", "#6E7B8F", "#16181D"),
}

BG_WINDOW = [
    "key_windowBackgroundWhite",
    "key_iv_background",
]

BG_GRAY = [
    "key_windowBackgroundGray",
    "key_iv_backgroundGray",
    "key_iv_navigationBackground",
]

SURFACE = [
    "key_dialogBackground",
    "key_profile_actionBackground",
    "key_chat_inBubble",
    "key_chat_inBubbleShadow",
]

SURFACE_HIGH = [
    "key_dialogTopBackground",
]

SURFACE_LOW = [
    "key_dialogSearchBackground",
    "key_windowBackgroundWhiteInputField",
    "key_dialogInputField",
    "key_checkboxDisabled",
    "key_switchTrack",
    "key_switch2Track",
]

BAR = [
    "key_actionBarDefault",
    "key_actionBarBrowser",
    "key_chat_messagePanelBackground",
    "key_chat_goDownButton",
]

BAR_TEXT = [
    "key_actionBarDefaultIcon",
    "key_actionBarDefaultTitle",
    "key_chat_messagePanelText",
    "key_chat_messagePanelIcons",
    "key_chat_goDownButtonIcon",
]

BAR_SUBTEXT = [
    "key_actionBarDefaultSubtitle",
    "key_chat_messagePanelHint",
]

ACCENT_AREA = [
    "key_windowBackgroundWhiteBlueText",
    "key_windowBackgroundWhiteBlueText2",
    "key_windowBackgroundWhiteBlueText3",
    "key_windowBackgroundWhiteBlueText4",
    "key_windowBackgroundWhiteBlueText5",
    "key_windowBackgroundWhiteBlueText6",
    "key_windowBackgroundWhiteBlueText7",
    "key_windowBackgroundWhiteBlueButton",
    "key_windowBackgroundWhiteBlueHeader",
    "key_windowBackgroundWhiteBlueIcon",
    "key_windowBackgroundWhiteInputFieldActivated",
    "key_windowBackgroundWhiteValueText",
    "key_dialogTextBlue",
    "key_dialogTextBlue2",
    "key_dialogTextLink",
    "key_dialogButton",
    "key_dialogLineProgress",
    "key_actionBarTabActiveText",
    "key_actionBarTabLine",
    "key_switchTrackChecked",
    "key_switch2TrackChecked",
    "key_checkbox",
    "key_radioBackgroundChecked",
    "key_featuredStickers_addButton",
    "key_picker_enabledButton",
    "key_player_progress",
    "key_profile_actionIcon",
    "key_chats_actionBackground",
    "key_chats_onlineCircle",
    "key_fastScrollActive",
    "key_chat_messagePanelSend",
    "key_chat_messagePanelCursor",
    "key_chat_attachIcon",
    "key_chat_attachActiveTab",
]

ACCENT_PRESSED_AREA = [
    "key_featuredStickers_addButtonPressed",
    "key_actionBarActionModeDefaultTop",
    "key_chats_actionPressedBackground",
]

ACCENT_CONTRAST_AREA = [
    "key_checkboxCheck",
    "key_actionBarActionModeDefaultIcon",
    "key_chats_unreadCounterText",
]

SECONDARY_AREA = [
    "key_chat_outBubble",
    "key_chat_outBubbleGradient1",
    "key_chat_attachContactBackground",
    "key_chat_attachAudioBackground",
]

TEXT_PRIMARY = [
    "key_windowBackgroundWhiteBlackText",
    "key_dialogTextBlack",
    "key_chat_messageTextIn",
    "key_chats_name",
    "key_chats_menuName",
    "key_dialogSearchText",
    "key_chat_fieldOverlayText",
]

TEXT_SECONDARY = [
    "key_windowBackgroundWhiteGrayText",
    "key_windowBackgroundWhiteGrayText2",
    "key_dialogTextGray2",
    "key_chats_message",
    "key_chats_date",
    "key_graySectionText",
    "key_actionBarDefaultSearchPlaceholder",
    "key_dialogTextGray3",
    "key_actionBarTabUnactiveText",
    "key_windowBackgroundWhiteGrayIcon",
    "key_chat_inReplyNameText",
    "key_chat_inReplyMessageText",
    "key_chat_inForwardedNameText",
    "key_chat_inTimeText",
    "key_chat_inLoader",
    "key_chats_muteIcon",
    "key_chat_attachUnactiveTab",
    "key_chat_attachPermissionText",
    "key_chat_messagePanelVoiceDuration",
]

TEXT_TERTIARY = [
    "key_windowBackgroundWhiteGrayText3",
    "key_dialogSearchHint",
    "key_chat_messagePanelShadow",
]

ACCENT_SOFT_TEXT = [
    "key_chat_inReplyLine",
    "key_chat_inAudioSeekbar",
    "key_chat_inVoiceSeekbar",
]

DIVIDER_AREA = [
    "key_divider",
]

SELECTOR_AREA = [
    "key_listSelector",
    "key_actionBarDefaultSelector",
]

LINK_SELECT = [
    "key_windowBackgroundWhiteLinkSelection",
]

CHAT_SERVICE = [
    "key_chat_serviceBackground",
]

CHAT_SERVICE_TEXT = [
    "key_chat_serviceText",
    "key_chat_serviceLink",
    "key_chat_serviceIcon",
]

CHAT_WALLPAPER = [
    "key_chat_wallpaper",
]

CHAT_WALLPAPER_GRADIENTS = [
    "key_chat_wallpaper_gradient_to1",
    "key_chat_wallpaper_gradient_to2",
    "key_chat_wallpaper_gradient_to3",
]

CHAT_SELECTED = [
    "key_chat_selectedBackground",
]

CHAT_UNREAD = [
    "key_chats_unreadCounter",
]

CHAT_UNREAD_MUTED = [
    "key_chats_unreadCounterMuted",
]

CHAT_OUT_TEXT = [
    "key_chat_messageTextOut",
    "key_chat_outTimeText",
    "key_chat_outForwardedNameText",
    "key_chat_outReplyNameText",
    "key_chat_outReplyMessageText",
    "key_chat_outReplyLine",
    "key_chat_messagePanelVoiceBackground",
    "key_chat_outLoader",
]

CHAT_OUT_SEEKBAR = [
    "key_chat_outAudioSeekbar",
    "key_chat_outVoiceSeekbar",
    "key_chat_outSentCheck",
]

AVATAR_KEYS = [
    "key_avatar_backgroundBlue",
    "key_avatar_backgroundGreen",
    "key_avatar_backgroundGray",
    "key_avatar_backgroundRed",
    "key_avatar_backgroundOrange",
    "key_avatar_backgroundViolet",
    "key_avatar_backgroundPink",
]

AVATAR_ARCHIVED = [
    "key_avatar_backgroundArchived",
]

ATTACH_BG = [
    "key_chat_attachGalleryBackground",
    "key_chat_attachPollBackground",
    "key_chat_attachLocationBackground",
    "key_chat_attachPhotoBackground",
    "key_chat_attachCheckBoxBackground",
]

ALL_KEY_NAMES = (
    BG_WINDOW
    + BG_GRAY
    + SURFACE
    + SURFACE_HIGH
    + SURFACE_LOW
    + BAR
    + BAR_TEXT
    + BAR_SUBTEXT
    + ACCENT_AREA
    + ACCENT_PRESSED_AREA
    + ACCENT_CONTRAST_AREA
    + SECONDARY_AREA
    + TEXT_PRIMARY
    + TEXT_SECONDARY
    + TEXT_TERTIARY
    + ACCENT_SOFT_TEXT
    + DIVIDER_AREA
    + SELECTOR_AREA
    + LINK_SELECT
    + CHAT_SERVICE
    + CHAT_SERVICE_TEXT
    + CHAT_WALLPAPER
    + CHAT_WALLPAPER_GRADIENTS
    + CHAT_SELECTED
    + CHAT_UNREAD
    + CHAT_UNREAD_MUTED
    + CHAT_OUT_TEXT
    + CHAT_OUT_SEEKBAR
    + AVATAR_KEYS
    + AVATAR_ARCHIVED
    + ATTACH_BG
    + [
        "key_actionBarActionModeDefault",
        "key_chat_outBubbleGradient2",
        "key_chat_outBubbleGradient3",
        "key_chat_outBubbleSelected",
        "key_chat_inBubbleShadow",
        "key_chat_outBubbleShadow",
        "key_chat_inlineResultIcon",
        "key_player_progressBackground",
    ]
)


def build_palette(accent_hex, secondary_hex, tertiary_hex, style):
    accent = parse_hex(accent_hex) or parse_hex(DEFAULT_ACCENT)
    secondary = parse_hex(secondary_hex) or parse_hex(DEFAULT_SECONDARY)
    tertiary = parse_hex(tertiary_hex) or parse_hex(DEFAULT_TERTIARY)

    dark = style != STYLE_MONET_LIGHT
    amoled = style == STYLE_AMOLED

    if perceived_brightness(accent) < 0.18:
        accent = lighten(accent, 0.35)
    if perceived_brightness(secondary) < 0.18:
        secondary = lighten(secondary, 0.35)
    accent = set_saturation(accent, min(1.0, max(0.25, rgb_to_hsv(accent)[1])))

    if amoled:
        bg = 0x000000
        surface = mix(bg, tertiary, 0.10)
        surface_high = mix(bg, tertiary, 0.15)
        surface_low = mix(bg, tertiary, 0.08)
        gray_bg = mix(bg, tertiary, 0.12)
        bar = mix(bg, tertiary, 0.06)
        in_bubble = mix(bg, tertiary, 0.20)
    elif dark:
        base = darken(mix(tertiary, accent, 0.10), 0.45)
        bg = mix(base, tertiary, 0.55)
        surface = lighten(bg, 0.05)
        surface_high = lighten(bg, 0.09)
        surface_low = darken(surface, 0.06)
        gray_bg = darken(bg, 0.06)
        bar = darken(bg, 0.04)
        in_bubble = lighten(bg, 0.09)
    else:
        bg = mix(0xFFFFFF, tertiary, 0.10)
        surface = mix(0xFFFFFF, tertiary, 0.05)
        surface_high = mix(0xFFFFFF, tertiary, 0.02)
        surface_low = mix(0xF2F3F6, tertiary, 0.10)
        gray_bg = mix(0xF0F1F4, tertiary, 0.12)
        bar = mix(0xFFFFFF, tertiary, 0.03)
        in_bubble = mix(0xFFFFFF, tertiary, 0.07)

    text_primary = 0xFFFFFF if dark else 0x0E1013
    text_secondary = mix(text_primary, bg, 0.46)
    text_tertiary = mix(text_primary, bg, 0.62)

    if not dark and perceived_brightness(accent) > 0.72:
        accent = darken(accent, 0.22)
    if not dark and perceived_brightness(secondary) > 0.72:
        secondary = darken(secondary, 0.22)

    accent_pressed = darken(accent, 0.14)
    secondary_pressed = darken(secondary, 0.12)

    palette = {}
    for name in BG_WINDOW:
        palette[name] = bg
    for name in BG_GRAY:
        palette[name] = gray_bg
    for name in SURFACE:
        palette[name] = surface
    for name in SURFACE_HIGH:
        palette[name] = surface_high
    for name in SURFACE_LOW:
        palette[name] = surface_low
    for name in BAR:
        palette[name] = bar
    for name in BAR_TEXT:
        palette[name] = text_primary
    for name in BAR_SUBTEXT:
        palette[name] = text_secondary
    for name in ACCENT_AREA:
        palette[name] = accent
    for name in ACCENT_PRESSED_AREA:
        palette[name] = accent_pressed
    for name in ACCENT_CONTRAST_AREA:
        palette[name] = contrast_on(accent)
    for name in SECONDARY_AREA:
        palette[name] = secondary
    for name in TEXT_PRIMARY:
        palette[name] = text_primary
    for name in TEXT_SECONDARY:
        palette[name] = text_secondary
    for name in TEXT_TERTIARY:
        palette[name] = text_tertiary
    for name in ACCENT_SOFT_TEXT:
        palette[name] = mix(accent, in_bubble, 0.25 if dark else 0.05)
    for name in DIVIDER_AREA:
        palette[name] = mix(bg, text_primary, 0.10) if dark else mix(bg, text_primary, 0.12)
    for name in SELECTOR_AREA:
        palette[name] = with_alpha(text_primary, 0x18)
    for name in LINK_SELECT:
        palette[name] = with_alpha(accent, 0x40)
    for name in CHAT_SERVICE:
        palette[name] = mix(bg, text_primary, 0.16)
    for name in CHAT_SERVICE_TEXT:
        palette[name] = contrast_on(mix(bg, text_primary, 0.16))
    for name in CHAT_SELECTED:
        palette[name] = with_alpha(text_primary, 0x14)
    for name in CHAT_UNREAD:
        palette[name] = accent
    for name in CHAT_UNREAD_MUTED:
        palette[name] = mix(bg, text_secondary, 0.35)
    for name in CHAT_OUT_TEXT:
        palette[name] = contrast_on(secondary)
    for name in CHAT_OUT_SEEKBAR:
        palette[name] = mix(contrast_on(secondary), secondary, 0.45)
    for name in ATTACH_BG:
        palette[name] = secondary

    palette["key_actionBarActionModeDefault"] = accent
    palette["key_chat_outBubbleGradient2"] = mix(secondary, accent, 0.45)
    palette["key_chat_outBubbleGradient3"] = mix(secondary, accent, 0.75)
    palette["key_chat_outBubbleSelected"] = secondary_pressed
    palette["key_chat_outBubbleSelectedOverlay"] = with_alpha(accent, 0x30)
    palette["key_chat_inBubbleSelectedOverlay"] = with_alpha(text_primary, 0x20)
    palette["key_chat_outBubbleShadow"] = with_alpha(0x000000, 0x18) if dark else with_alpha(secondary, 0x30)
    palette["key_chat_inlineResultIcon"] = accent
    palette["key_player_progressBackground"] = mix(bar, text_secondary, 0.30)

    if amoled:
        wallpaper = mix(0x000000, tertiary, 0.14)
        gradients = [
            mix(wallpaper, secondary, 0.30),
            mix(wallpaper, accent, 0.22),
            mix(wallpaper, lighten(tertiary, 0.30), 0.55),
        ]
    elif dark:
        wallpaper = mix(bg, tertiary, 0.55)
        gradients = [
            mix(wallpaper, secondary, 0.38),
            mix(wallpaper, accent, 0.28),
            mix(wallpaper, accent, 0.14),
        ]
    else:
        wallpaper = mix(0xFFFFFF, tertiary, 0.38)
        gradients = [
            mix(wallpaper, secondary, 0.32),
            mix(wallpaper, accent, 0.26),
            mix(wallpaper, tertiary, 0.45),
        ]
    for name in CHAT_WALLPAPER:
        palette[name] = wallpaper
    for i, name in enumerate(CHAT_WALLPAPER_GRADIENTS):
        palette[name] = gradients[i % len(gradients)]

    avatar_colors = [
        accent,
        secondary,
        mix(accent, secondary, 0.5),
        mix(secondary, tertiary, 0.55) if dark else mix(secondary, tertiary, 0.35),
        mix(accent, tertiary, 0.45) if dark else mix(accent, tertiary, 0.25),
        lighten(secondary, 0.14),
        darken(accent, 0.12),
        mix(accent, text_primary, 0.35),
    ]
    for i, name in enumerate(AVATAR_KEYS):
        palette[name] = avatar_colors[i % len(avatar_colors)]
    for name in AVATAR_ARCHIVED:
        palette[name] = mix(text_secondary, bg, 0.55) if dark else mix(text_secondary, bg, 0.35)

    return palette


def normalize_color(value, fallback):
    parsed = parse_hex(value) if isinstance(value, str) else None
    if parsed is None:
        parsed = parse_hex(fallback)
    return parsed if parsed is not None else 0xFFFFFF


def resolve_preset(index):
    names = list(PRESETS.keys())
    if index is None or index < 1 or index > len(names):
        return None
    return PRESETS[names[index - 1]]


