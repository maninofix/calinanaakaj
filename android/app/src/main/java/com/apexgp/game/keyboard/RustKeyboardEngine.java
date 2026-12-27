package com.apexgp.game.keyboard;

public final class RustKeyboardEngine implements AutoCloseable {
    static {
        System.loadLibrary("apex_keyboard");
    }

    private long handle;

    public RustKeyboardEngine(int layout) {
        handle = nativeCreate(layout);
        if (handle == 0) {
            throw new IllegalStateException("Unable to create Rust keyboard engine");
        }
    }

    public void setLayout(int layout) {
        nativeSetLayout(handle, layout);
    }

    public String snapshot() {
        String value = nativeSnapshot(handle);
        if (value == null) {
            throw new IllegalStateException("Unable to read Rust keyboard snapshot");
        }
        return value;
    }

    public String press(int keyId) {
        String value = nativePress(handle, keyId);
        if (value == null) {
            throw new IllegalStateException("Unable to process Rust keyboard key");
        }
        return value;
    }

    @Override
    public void close() {
        if (handle != 0) {
            nativeDestroy(handle);
            handle = 0;
        }
    }

    private static native long nativeCreate(int layout);

    private static native void nativeSetLayout(long handle, int layout);

    private static native String nativeSnapshot(long handle);

    private static native String nativePress(long handle, int keyId);

    private static native void nativeDestroy(long handle);
}
