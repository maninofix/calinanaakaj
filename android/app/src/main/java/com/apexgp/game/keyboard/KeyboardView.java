package com.apexgp.game.keyboard;

import android.content.Context;
import android.media.AudioManager;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

public final class KeyboardView extends View {
    public interface Listener {
        void onKeyAction(String action, String text);
    }

    private static final class Key {
        final int id;
        final String label;
        final String kind;
        final float width;
        final RectF bounds = new RectF();

        Key(JSONObject object) throws JSONException {
            id = object.getInt("id");
            label = object.getString("label");
            kind = object.getString("kind");
            width = (float) object.getDouble("width");
        }
    }

    private final RustKeyboardEngine engine;
    private final Listener listener;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final List<List<Key>> rows = new ArrayList<>();
    private KeyboardTheme theme = KeyboardTheme.VALUES[0];
    private Key pressedKey;
    private boolean shiftActive;
    private boolean capsActive;
    private boolean soundEnabled;
    private boolean hapticEnabled = true;
    private final float density;

    public KeyboardView(Context context, RustKeyboardEngine engine, Listener listener) {
        super(context);
        this.engine = engine;
        this.listener = listener;
        density = getResources().getDisplayMetrics().density;
        setFocusable(true);
        setClickable(true);
        refresh();
    }

    public void setTheme(KeyboardTheme theme) {
        this.theme = theme;
        invalidate();
    }

    public void setFeedbackEnabled(boolean sound, boolean haptic) {
        soundEnabled = sound;
        hapticEnabled = haptic;
    }

    public void setLayout(int layout) {
        engine.setLayout(layout);
        refresh();
    }

    public void refresh() {
        try {
            JSONObject snapshot = new JSONObject(engine.snapshot());
            shiftActive = snapshot.getBoolean("shift");
            capsActive = snapshot.getBoolean("caps");
            JSONArray jsonRows = snapshot.getJSONArray("rows");
            rows.clear();
            for (int rowIndex = 0; rowIndex < jsonRows.length(); rowIndex++) {
                JSONArray jsonRow = jsonRows.getJSONArray(rowIndex);
                List<Key> row = new ArrayList<>();
                for (int keyIndex = 0; keyIndex < jsonRow.length(); keyIndex++) {
                    row.add(new Key(jsonRow.getJSONObject(keyIndex)));
                }
                rows.add(row);
            }
            layoutKeys();
            invalidate();
        } catch (JSONException | IllegalStateException error) {
            rows.clear();
            invalidate();
        }
    }

    public void close() {
        engine.close();
    }

    @Override
    protected void onMeasure(int widthMeasureSpec, int heightMeasureSpec) {
        int desiredHeight = (int) dp(300);
        int desiredWidth = (int) dp(320);
        setMeasuredDimension(
                resolveSize(desiredWidth, widthMeasureSpec),
                resolveSize(desiredHeight, heightMeasureSpec));
    }

    @Override
    protected void onSizeChanged(int width, int height, int oldWidth, int oldHeight) {
        super.onSizeChanged(width, height, oldWidth, oldHeight);
        layoutKeys();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        canvas.drawColor(theme.background);
        float radius = dp(10);
        for (List<Key> row : rows) {
            for (Key key : row) {
                boolean active = key.kind.equals("shift") && (shiftActive || capsActive);
                int color = key.kind.equals("text") ? theme.key : theme.special;
                if (active) {
                    color = theme.accent;
                }
                if (key == pressedKey) {
                    color = theme.pressed;
                }
                paint.setStyle(Paint.Style.FILL);
                paint.setColor(color);
                canvas.drawRoundRect(key.bounds, radius, radius, paint);
                paint.setColor(active || key == pressedKey ? theme.onAccent : theme.text);
                paint.setTextAlign(Paint.Align.CENTER);
                paint.setTextSize(dp(19));
                float maxWidth = Math.max(1, key.bounds.width() - dp(8));
                float textWidth = paint.measureText(key.label);
                if (textWidth > maxWidth) {
                    paint.setTextSize(dp(19) * maxWidth / textWidth);
                }
                Paint.FontMetrics metrics = paint.getFontMetrics();
                float baseline = key.bounds.centerY() - (metrics.ascent + metrics.descent) / 2;
                canvas.drawText(key.label, key.bounds.centerX(), baseline, paint);
            }
        }
    }

    @Override
    public boolean onTouchEvent(MotionEvent event) {
        switch (event.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                pressedKey = findKey(event.getX(), event.getY());
                invalidate();
                return true;
            case MotionEvent.ACTION_UP:
                Key key = pressedKey;
                pressedKey = null;
                invalidate();
                if (key != null && key.bounds.contains(event.getX(), event.getY())) {
                    performClick();
                    dispatch(key);
                }
                return true;
            case MotionEvent.ACTION_CANCEL:
                pressedKey = null;
                invalidate();
                return true;
            default:
                return true;
        }
    }

    @Override
    public boolean performClick() {
        super.performClick();
        return true;
    }

    private void dispatch(Key key) {
        try {
            JSONObject result = new JSONObject(engine.press(key.id));
            String action = result.getString("action");
            String text = result.getString("text");
            refresh();
            if (hapticEnabled) {
                performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
            }
            if (soundEnabled) {
                AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
                if (audio != null) {
                    audio.playSoundEffect(AudioManager.FX_KEY_CLICK);
                }
            }
            listener.onKeyAction(action, text);
        } catch (JSONException | IllegalStateException error) {
            refresh();
        }
    }

    private Key findKey(float x, float y) {
        for (List<Key> row : rows) {
            for (Key key : row) {
                if (key.bounds.contains(x, y)) {
                    return key;
                }
            }
        }
        return null;
    }

    private void layoutKeys() {
        if (getWidth() == 0 || getHeight() == 0 || rows.isEmpty()) {
            return;
        }
        float padding = dp(6);
        float gap = dp(4);
        float rowHeight = (getHeight() - padding * 2 - gap * (rows.size() - 1)) / rows.size();
        float y = padding;
        for (List<Key> row : rows) {
            float totalWidth = 0;
            for (Key key : row) {
                totalWidth += key.width;
            }
            float availableWidth = getWidth() - padding * 2 - gap * (row.size() - 1);
            float x = padding;
            for (Key key : row) {
                float width = availableWidth * key.width / totalWidth;
                key.bounds.set(x, y, x + width, y + rowHeight);
                x += width + gap;
            }
            y += rowHeight + gap;
        }
    }

    private float dp(float value) {
        return value * density;
    }
}
