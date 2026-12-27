package com.apexgp.game.keyboard;

import com.apexgp.game.R;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.Switch;
import android.widget.TextView;

public final class KeyboardSettingsActivity extends Activity {
    private SharedPreferences preferences;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setTitle(R.string.keyboard_settings_title);
        preferences = getSharedPreferences(KeyboardPreferences.NAME, MODE_PRIVATE);

        ScrollView scroll = new ScrollView(this);
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        int padding = (int) (24 * getResources().getDisplayMetrics().density);
        content.setPadding(padding, padding, padding, padding);
        scroll.addView(content);

        TextView title = new TextView(this);
        title.setText(R.string.keyboard_settings_title);
        title.setTextSize(26);
        content.addView(title);

        TextView description = new TextView(this);
        description.setText(R.string.keyboard_settings_description);
        description.setTextSize(16);
        description.setPadding(0, padding, 0, padding);
        content.addView(description);

        Spinner layout = createSpinner(R.array.keyboard_layout_names);
        layout.setSelection(preferences.getInt(KeyboardPreferences.LAYOUT, 0));
        layout.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                preferences.edit().putInt(KeyboardPreferences.LAYOUT, position).apply();
            }

            @Override
            public void onNothingSelected(AdapterView<?> parent) {}
        });
        content.addView(createLabel(R.string.keyboard_layout_label));
        content.addView(layout);

        Spinner theme = createSpinner(R.array.keyboard_theme_names);
        theme.setSelection(preferences.getInt(KeyboardPreferences.THEME, 0));
        theme.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                preferences.edit().putInt(KeyboardPreferences.THEME, position).apply();
            }

            @Override
            public void onNothingSelected(AdapterView<?> parent) {}
        });
        content.addView(createLabel(R.string.keyboard_theme_label));
        content.addView(theme);

        Switch sound = createSwitch(R.string.keyboard_sound_label);
        sound.setChecked(preferences.getBoolean(KeyboardPreferences.SOUND, false));
        sound.setOnCheckedChangeListener((button, checked) ->
                preferences.edit().putBoolean(KeyboardPreferences.SOUND, checked).apply());
        content.addView(sound);

        Switch haptic = createSwitch(R.string.keyboard_vibration_label);
        haptic.setChecked(preferences.getBoolean(KeyboardPreferences.HAPTIC, true));
        haptic.setOnCheckedChangeListener((button, checked) ->
                preferences.edit().putBoolean(KeyboardPreferences.HAPTIC, checked).apply());
        content.addView(haptic);

        Button systemSettings = new Button(this);
        systemSettings.setText(R.string.keyboard_open_settings);
        systemSettings.setOnClickListener(view ->
                startActivity(new Intent(Settings.ACTION_INPUT_METHOD_SETTINGS)));
        content.addView(systemSettings);

        setContentView(scroll);
    }

    private Spinner createSpinner(int entries) {
        Spinner spinner = new Spinner(this);
        ArrayAdapter<CharSequence> adapter = ArrayAdapter.createFromResource(
                this, entries, android.R.layout.simple_spinner_item);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinner.setAdapter(adapter);
        return spinner;
    }

    private TextView createLabel(int text) {
        TextView label = new TextView(this);
        label.setText(text);
        label.setTextSize(18);
        label.setPadding(0, 32, 0, 8);
        return label;
    }

    private Switch createSwitch(int text) {
        Switch toggle = new Switch(this);
        toggle.setText(text);
        toggle.setTextSize(18);
        toggle.setPadding(0, 24, 0, 24);
        return toggle;
    }
}
