BLOOD ?= $(if $(wildcard ../../work/compiler/blood),../../work/compiler/blood,blood)
export BLOOD
export BLOOD_TOOLCHAIN_AUTO=0
export BLOOD_CALLS=off
WASM_LD ?= $(firstword $(wildcard /opt/homebrew/opt/lld*/bin/wasm-ld) wasm-ld)
export WASM_LD
.PHONY: test wasm
test:
	$(BLOOD) check
	$(BLOOD) test --engine native
	$(BLOOD) lint
wasm:
	BLOOD_WASM_LD="$(CURDIR)/mac/wasm-link.sh" $(BLOOD) build finch --emit cdylib --target wasm32-unknown-unknown --dev --opt 3 -o src/finch.wasm
