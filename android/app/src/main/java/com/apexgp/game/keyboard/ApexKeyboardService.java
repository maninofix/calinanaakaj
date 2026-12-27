package com.apexgp.game.keyboard;

import android.content.Intent;
import android.content.SharedPreferences;
import android.inputmethodservice.InputMethodService;
import android.view.KeyEvent;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;

public final class ApexKeyboardService extends InputMethodService implements KeyboardView.Listener {
    private SharedPreferences preferences;
    private RustKeyboardEngine engine;
    private KeyboardView keyboardView;
    private int currentLayout = -1;

    @Override
    public void onCreate() {
        super.onCreate();
        preferences = getSharedPreferences(KeyboardPreferences.NAME, MODE_PRIVATE);
    }

    @Override
    public View onCreateInputView() {
        if (keyboardView != null) {
            keyboardView.close();
        }
        currentLayout = preferences.getInt(KeyboardPreferences.LAYOUT, 0);
        engine = new RustKeyboardEngine(currentLayout);
        keyboardView = new KeyboardView(this, engine, this);
        applySettings();
        return keyboardView;
    }

    @Override
    public void onStartInput(EditorInfo attribute, boolean restarting) {
        super.onStartInput(attribute, restarting);
        if (keyboardView != null) {
            applySettings();
        }
    }

    @Override
    public boolean onEvaluateInputViewShown() {
        return true;
    }

    @Override
    public void onKeyAction(String action, String text) {
        InputConnection connection = getCurrentInputConnection();
        if ("settings".equals(action)) {
            Intent intent = new Intent(this, KeyboardSettingsActivity.class);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
            return;
        }
        if ("hide".equals(action)) {
            requestHideSelf(0);
            return;
        }
        if (connection == null) {
            return;
        }
        switch (action) {
            case "text":
            case "space":
                connection.commitText(text, 1);
                break;
            case "backspace":
                if (!connection.deleteSurroundingText(1, 0)) {
                    sendKeyEvent(connection, KeyEvent.KEYCODE_DEL);
                }
                break;
            case "enter":
                sendKeyEvent(connection, KeyEvent.KEYCODE_ENTER);
                break;
            default:
                break;
        }
    }

    private void sendKeyEvent(InputConnection connection, int keyCode) {
        connection.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, keyCode));
        connection.sendKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, keyCode));
    }

    @Override
    public void onDestroy() {
        if (keyboardView != null) {
            keyboardView.close();
            keyboardView = null;
            engine = null;
        }
        super.onDestroy();
    }

    private void applySettings() {
        int layout = preferences.getInt(KeyboardPreferences.LAYOUT, 0);
        if (layout != currentLayout) {
            keyboardView.setLayout(layout);
            currentLayout = layout;
        }
        keyboardView.setTheme(KeyboardTheme.fromId(preferences.getInt(KeyboardPreferences.THEME, 0)));
        keyboardView.setFeedbackEnabled(
                preferences.getBoolean(KeyboardPreferences.SOUND, false),
                preferences.getBoolean(KeyboardPreferences.HAPTIC, true));
    }
}
