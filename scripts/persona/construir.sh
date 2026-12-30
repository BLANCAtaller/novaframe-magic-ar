#!/bin/sh
# Rehace public/ar/persona/persona.wasm y persona.bin. Solo hace falta si cambia persona.c o el modelo.
# Pide clang con wasm-ld, y python con `pip install tflite numpy`.
set -e
# $1: el modelo .tflite; convertir.py dice de dónde bajarlo.
cd "$(dirname "$0")"
clang --target=wasm32 -msimd128 -O3 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--import-memory -Wl,--strip-all persona.c -o ../../public/ar/persona/persona.wasm
python3 convertir.py "$1"
