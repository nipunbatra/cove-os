BLOOD ?= $(if $(wildcard ../../work/compiler/blood),../../work/compiler/blood,blood)
export BLOOD
export BLOOD_WASM_LD ?= $(firstword $(wildcard /opt/homebrew/opt/lld*/bin/wasm-ld) wasm-ld)
export BLOOD_CALLS=off
export BLOOD_TOOLCHAIN_AUTO=0
.PHONY: all wasm web app test
all: app
wasm:
	$(BLOOD) build cove --release --target wasm32-unknown-unknown --emit cdylib -o src/cove.wasm
web: wasm
	python3 build.py
app: web
	sh mac/build.sh
test:
	$(BLOOD) check
	$(BLOOD) test --engine native
	$(BLOOD) lint
