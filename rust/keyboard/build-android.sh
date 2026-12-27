#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUTPUT_DIR="${1:-$ROOT/../../android/app/src/main/jniLibs}"
NDK_ROOT="${ANDROID_NDK_ROOT:-${ANDROID_NDK_HOME:-}}"

if [[ -z "$NDK_ROOT" && -n "${ANDROID_HOME:-}" && -d "$ANDROID_HOME/ndk" ]]; then
    NDK_ROOT="$(find "$ANDROID_HOME/ndk" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -n 1)"
fi

if [[ -z "$NDK_ROOT" || ! -d "$NDK_ROOT" ]]; then
    echo "Android NDK not found. Set ANDROID_NDK_ROOT or install an NDK." >&2
    exit 1
fi

HOST_TAG="linux-x86_64"
if [[ "$(uname -s)" == "Darwin" ]]; then
    HOST_TAG="darwin-x86_64"
fi

TOOLCHAIN="$NDK_ROOT/toolchains/llvm/prebuilt/$HOST_TAG"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$ROOT/target}"

build() {
    local abi="$1"
    local target="$2"
    local linker="$3"
    local linker_env="$4"

    rustup target add "$target"
    export "$linker_env=$TOOLCHAIN/bin/$linker"
    cargo build --manifest-path "$ROOT/Cargo.toml" --release --target "$target"
    mkdir -p "$OUTPUT_DIR/$abi"
    cp "$CARGO_TARGET_DIR/$target/release/libapex_keyboard.so" "$OUTPUT_DIR/$abi/"
}

build arm64-v8a aarch64-linux-android aarch64-linux-android22-clang CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER
build armeabi-v7a armv7-linux-androideabi armv7a-linux-androideabi22-clang CARGO_TARGET_ARMV7_LINUX_ANDROIDEABI_LINKER
build x86 i686-linux-android i686-linux-android22-clang CARGO_TARGET_I686_LINUX_ANDROID_LINKER
build x86_64 x86_64-linux-android x86_64-linux-android22-clang CARGO_TARGET_X86_64_LINUX_ANDROID_LINKER
