use crate::KeyboardEngine;
use jni::objects::JClass;
use jni::sys::{jint, jlong, jstring};
use jni::JNIEnv;
use std::ptr;

#[no_mangle]
pub extern "system" fn Java_com_apexgp_game_keyboard_RustKeyboardEngine_nativeCreate(
    _env: JNIEnv,
    _class: JClass,
    layout: jint,
) -> jlong {
    Box::into_raw(Box::new(KeyboardEngine::new(layout))) as jlong
}

#[no_mangle]
pub extern "system" fn Java_com_apexgp_game_keyboard_RustKeyboardEngine_nativeSetLayout(
    _env: JNIEnv,
    _class: JClass,
    handle: jlong,
    layout: jint,
) {
    if handle != 0 {
        let engine = unsafe { &mut *(handle as *mut KeyboardEngine) };
        engine.set_layout(layout);
    }
}

#[no_mangle]
pub extern "system" fn Java_com_apexgp_game_keyboard_RustKeyboardEngine_nativeSnapshot(
    env: JNIEnv,
    _class: JClass,
    handle: jlong,
) -> jstring {
    if handle == 0 {
        return ptr::null_mut();
    }
    let engine = unsafe { &*(handle as *const KeyboardEngine) };
    match env.new_string(engine.snapshot_json()) {
        Ok(value) => value.into_raw(),
        Err(_) => ptr::null_mut(),
    }
}

#[no_mangle]
pub extern "system" fn Java_com_apexgp_game_keyboard_RustKeyboardEngine_nativePress(
    env: JNIEnv,
    _class: JClass,
    handle: jlong,
    key_id: jint,
) -> jstring {
    if handle == 0 || key_id < 0 {
        return ptr::null_mut();
    }
    let engine = unsafe { &mut *(handle as *mut KeyboardEngine) };
    match env.new_string(engine.press_json(key_id as u32)) {
        Ok(value) => value.into_raw(),
        Err(_) => ptr::null_mut(),
    }
}

#[no_mangle]
pub extern "system" fn Java_com_apexgp_game_keyboard_RustKeyboardEngine_nativeDestroy(
    _env: JNIEnv,
    _class: JClass,
    handle: jlong,
) {
    if handle != 0 {
        unsafe {
            drop(Box::from_raw(handle as *mut KeyboardEngine));
        }
    }
}
