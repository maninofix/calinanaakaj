#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Layout {
    Qwerty,
    Azerty,
    Qwertz,
    Russian,
}

impl Layout {
    fn from_id(id: i32) -> Self {
        match id {
            1 => Self::Azerty,
            2 => Self::Qwertz,
            3 => Self::Russian,
            _ => Self::Qwerty,
        }
    }

    fn next(self) -> Self {
        match self {
            Self::Qwerty => Self::Azerty,
            Self::Azerty => Self::Qwertz,
            Self::Qwertz => Self::Russian,
            Self::Russian => Self::Qwerty,
        }
    }

    fn name(self) -> &'static str {
        match self {
            Self::Qwerty => "qwerty",
            Self::Azerty => "azerty",
            Self::Qwertz => "qwertz",
            Self::Russian => "russian",
        }
    }

    fn letter_rows(self) -> [&'static str; 3] {
        match self {
            Self::Qwerty => ["qwertyuiop", "asdfghjkl", "zxcvbnm"],
            Self::Azerty => ["azertyuiop", "qsdfghjklm", "wxcvbn"],
            Self::Qwertz => ["qwertzuiop", "asdfghjkl", "yxcvbnm"],
            Self::Russian => ["йцукенгшщзхъ", "фывапролджэ", "ячсмитьбю"],
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum KeyKind {
    Text,
    Backspace,
    Enter,
    Space,
    Shift,
    Layout,
    Symbols,
    Settings,
    Hide,
}

impl KeyKind {
    fn as_str(self) -> &'static str {
        match self {
            Self::Text => "text",
            Self::Backspace => "backspace",
            Self::Enter => "enter",
            Self::Space => "space",
            Self::Shift => "shift",
            Self::Layout => "layout",
            Self::Symbols => "symbols",
            Self::Settings => "settings",
            Self::Hide => "hide",
        }
    }
}

#[derive(Clone, Debug)]
struct Key {
    id: u32,
    label: String,
    kind: KeyKind,
    text: String,
    width: f32,
}

pub struct KeyboardEngine {
    layout: Layout,
    shift: bool,
    caps: bool,
    symbols: bool,
}

impl KeyboardEngine {
    pub fn new(layout_id: i32) -> Self {
        Self {
            layout: Layout::from_id(layout_id),
            shift: false,
            caps: false,
            symbols: false,
        }
    }

    pub fn set_layout(&mut self, layout_id: i32) {
        self.layout = Layout::from_id(layout_id);
        self.shift = false;
        self.caps = false;
        self.symbols = false;
    }

    pub fn snapshot_json(&self) -> String {
        let rows = self.rows();
        let mut json = String::from("{\"layout\":");
        push_json_string(&mut json, self.layout.name());
        json.push_str(",\"shift\":");
        json.push_str(if self.shift { "true" } else { "false" });
        json.push_str(",\"caps\":");
        json.push_str(if self.caps { "true" } else { "false" });
        json.push_str(",\"rows\":[");
        for (row_index, row) in rows.iter().enumerate() {
            if row_index > 0 {
                json.push(',');
            }
            json.push('[');
            for (key_index, key) in row.iter().enumerate() {
                if key_index > 0 {
                    json.push(',');
                }
                json.push_str("{\"id\":");
                json.push_str(&key.id.to_string());
                json.push_str(",\"label\":");
                push_json_string(&mut json, &key.label);
                json.push_str(",\"kind\":");
                push_json_string(&mut json, key.kind.as_str());
                json.push_str(",\"text\":");
                push_json_string(&mut json, &key.text);
                json.push_str(",\"width\":");
                json.push_str(&key.width.to_string());
                json.push('}');
            }
            json.push(']');
        }
        json.push_str("]}");
        json
    }

    pub fn press_json(&mut self, key_id: u32) -> String {
        let key = self
            .rows()
            .into_iter()
            .flatten()
            .find(|key| key.id == key_id);
        let (action, text) = match key {
            Some(key) => match key.kind {
                KeyKind::Text => {
                    if self.shift {
                        self.shift = false;
                    }
                    ("text", key.text)
                }
                KeyKind::Space => {
                    self.shift = false;
                    ("space", " ".to_string())
                }
                KeyKind::Shift => {
                    if self.caps {
                        self.caps = false;
                        self.shift = false;
                    } else if self.shift {
                        self.shift = false;
                        self.caps = true;
                    } else {
                        self.shift = true;
                    }
                    ("shift", String::new())
                }
                KeyKind::Layout => {
                    self.layout = self.layout.next();
                    self.shift = false;
                    self.caps = false;
                    self.symbols = false;
                    ("layout", String::new())
                }
                KeyKind::Symbols => {
                    self.symbols = !self.symbols;
                    self.shift = false;
                    ("symbols", String::new())
                }
                KeyKind::Backspace => ("backspace", String::new()),
                KeyKind::Enter => ("enter", String::new()),
                KeyKind::Settings => ("settings", String::new()),
                KeyKind::Hide => ("hide", String::new()),
            },
            None => ("none", String::new()),
        };
        let mut json = String::from("{\"action\":");
        push_json_string(&mut json, action);
        json.push_str(",\"text\":");
        push_json_string(&mut json, &text);
        json.push('}');
        json
    }

    fn rows(&self) -> Vec<Vec<Key>> {
        if self.symbols {
            self.symbol_rows()
        } else {
            self.letter_rows()
        }
    }

    fn letter_rows(&self) -> Vec<Vec<Key>> {
        let letters = self.layout.letter_rows();
        let mut rows = Vec::new();

        let mut number_row = Vec::new();
        self.push_text_row(
            0,
            0,
            "1234567890",
            Some("!@#$%^&*()"),
            1.0,
            &mut number_row,
        );
        number_row.push(self.special_key(0, 10, KeyKind::Backspace, "⌫", 1.5));
        rows.push(number_row);

        let mut first_letter_row = Vec::new();
        self.push_text_row(1, 0, letters[0], None, 1.0, &mut first_letter_row);
        rows.push(first_letter_row);

        let mut second_letter_row = vec![self.special_key(
            2,
            0,
            KeyKind::Shift,
            if self.caps { "⇪" } else { "⇧" },
            1.5,
        )];
        self.push_text_row(2, 1, letters[1], None, 1.0, &mut second_letter_row);
        second_letter_row.push(self.special_key(
            2,
            letters[1].chars().count() + 1,
            KeyKind::Enter,
            "↵",
            1.5,
        ));
        rows.push(second_letter_row);

        let mut third_letter_row = vec![self.special_key(
            3,
            0,
            KeyKind::Symbols,
            "?123",
            1.5,
        )];
        self.push_text_row(3, 1, letters[2], None, 1.0, &mut third_letter_row);
        let punctuation_start = letters[2].chars().count() + 1;
        self.push_text_row(
            3,
            punctuation_start,
            ".,",
            None,
            1.0,
            &mut third_letter_row,
        );
        rows.push(third_letter_row);

        rows.push(self.bottom_row());
        rows
    }

    fn symbol_rows(&self) -> Vec<Vec<Key>> {
        let symbol_rows = ["-/:;()$&@\"", "+=*!?',.[]", "_-\\/<>", "#%^&*()"];
        let mut rows = Vec::new();

        let mut first_row = Vec::new();
        self.push_text_row(0, 0, symbol_rows[0], None, 1.0, &mut first_row);
        first_row.push(self.special_key(
            0,
            symbol_rows[0].chars().count(),
            KeyKind::Backspace,
            "⌫",
            1.5,
        ));
        rows.push(first_row);

        let mut second_row = Vec::new();
        self.push_text_row(1, 0, symbol_rows[1], None, 1.0, &mut second_row);
        rows.push(second_row);

        let mut third_row = vec![self.special_key(
            2,
            0,
            KeyKind::Shift,
            if self.caps { "⇪" } else { "⇧" },
            1.5,
        )];
        self.push_text_row(2, 1, symbol_rows[2], None, 1.0, &mut third_row);
        third_row.push(self.special_key(
            2,
            symbol_rows[2].chars().count() + 1,
            KeyKind::Enter,
            "↵",
            1.5,
        ));
        rows.push(third_row);

        let mut fourth_row = vec![self.special_key(
            3,
            0,
            KeyKind::Symbols,
            "ABC",
            1.5,
        )];
        self.push_text_row(3, 1, symbol_rows[3], None, 1.0, &mut fourth_row);
        rows.push(fourth_row);

        rows.push(self.bottom_row());
        rows
    }

    fn bottom_row(&self) -> Vec<Key> {
        vec![
            self.special_key(4, 0, KeyKind::Layout, "LAY", 1.5),
            self.special_key(4, 1, KeyKind::Space, "space", 6.0),
            self.special_key(4, 2, KeyKind::Settings, "SET", 1.5),
            self.special_key(4, 3, KeyKind::Hide, "HIDE", 1.5),
        ]
    }

    fn push_text_row(
        &self,
        row: usize,
        start_column: usize,
        chars: &str,
        shifted_chars: Option<&str>,
        width: f32,
        output: &mut Vec<Key>,
    ) {
        for (offset, character) in chars.chars().enumerate() {
            let shifted = shifted_chars.and_then(|chars| chars.chars().nth(offset));
            output.push(self.text_key(
                row,
                start_column + offset,
                character,
                shifted,
                width,
            ));
        }
    }

    fn text_key(
        &self,
        row: usize,
        column: usize,
        character: char,
        shifted: Option<char>,
        width: f32,
    ) -> Key {
        let uppercase = character.to_uppercase().collect::<String>();
        let use_shifted = match shifted {
            Some(_) => self.shift,
            None => self.shift != self.caps,
        };
        let text = if use_shifted {
            shifted.map(|value| value.to_string()).unwrap_or(uppercase)
        } else {
            character.to_string()
        };
        Key {
            id: key_id(row, column),
            label: text.clone(),
            kind: KeyKind::Text,
            text,
            width,
        }
    }

    fn special_key(
        &self,
        row: usize,
        column: usize,
        kind: KeyKind,
        label: &str,
        width: f32,
    ) -> Key {
        Key {
            id: key_id(row, column),
            label: label.to_string(),
            kind,
            text: String::new(),
            width,
        }
    }
}

fn key_id(row: usize, column: usize) -> u32 {
    (row * 100 + column) as u32
}

fn push_json_string(output: &mut String, value: &str) {
    output.push('"');
    for character in value.chars() {
        match character {
            '"' => output.push_str("\\\""),
            '\\' => output.push_str("\\\\"),
            '\n' => output.push_str("\\n"),
            '\r' => output.push_str("\\r"),
            '\t' => output.push_str("\\t"),
            character if character <= '\u{1f}' => {
                use std::fmt::Write;
                let _ = write!(output, "\\u{:04x}", character as u32);
            }
            character => output.push(character),
        }
    }
    output.push('"');
}

#[cfg(target_os = "android")]
mod jni;

#[cfg(test)]
mod tests {
    use super::{KeyKind, KeyboardEngine};

    #[test]
    fn snapshot_contains_five_rows_and_number_keys() {
        let engine = KeyboardEngine::new(0);
        let json = engine.snapshot_json();
        assert!(json.contains("\"layout\":\"qwerty\""));
        assert!(json.contains("\"label\":\"1\""));
        assert_eq!(engine.rows().len(), 5);
        assert_eq!(engine.rows()[0].len(), 11);
    }

    #[test]
    fn shift_is_consumed_after_text() {
        let mut engine = KeyboardEngine::new(0);
        let shift_id = engine.rows()[2][0].id;
        assert_eq!(engine.press_json(shift_id), "{\"action\":\"shift\",\"text\":\"\"}");
        let q_id = engine.rows()[1][0].id;
        assert_eq!(engine.rows()[1][0].text, "Q");
        assert_eq!(engine.press_json(q_id), "{\"action\":\"text\",\"text\":\"Q\"}");
        assert!(!engine.shift);
        assert_eq!(engine.rows()[1][0].text, "q");
    }

    #[test]
    fn second_shift_press_enables_caps() {
        let mut engine = KeyboardEngine::new(0);
        let shift_id = engine.rows()[2][0].id;
        engine.press_json(shift_id);
        engine.press_json(shift_id);
        assert!(engine.caps);
        assert!(!engine.shift);
        assert_eq!(engine.rows()[1][0].text, "Q");
        engine.press_json(engine.rows()[1][0].id);
        assert!(engine.caps);
    }

    #[test]
    fn layout_and_symbol_keys_change_snapshot() {
        let mut engine = KeyboardEngine::new(0);
        let layout_id = engine.rows()[4][0].id;
        engine.press_json(layout_id);
        assert!(engine.snapshot_json().contains("\"layout\":\"azerty\""));
        let symbols_id = engine.rows()[3][0].id;
        engine.press_json(symbols_id);
        assert!(engine.snapshot_json().contains("\"label\":\"ABC\""));
        let back_id = engine.rows()[3][0].id;
        engine.press_json(back_id);
        assert!(engine.snapshot_json().contains("\"layout\":\"azerty\""));
        assert!(!engine.symbols);
    }

    #[test]
    fn russian_layout_uses_cyrillic() {
        let engine = KeyboardEngine::new(3);
        assert!(engine.snapshot_json().contains("й"));
        assert_eq!(engine.rows()[1][0].kind, KeyKind::Text);
    }

    #[test]
    fn unknown_key_is_ignored() {
        let mut engine = KeyboardEngine::new(0);
        assert_eq!(engine.press_json(9999), "{\"action\":\"none\",\"text\":\"\"}");
    }
}
