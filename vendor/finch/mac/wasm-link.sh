#!/bin/sh
set -eu
exec "${WASM_LD:-wasm-ld}" --allow-undefined "$@"
