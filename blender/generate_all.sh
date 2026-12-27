#!/usr/bin/env bash
set -euo pipefail
BLENDER_BIN="${BLENDER_BIN:-$HOME/.local/blender-4.2.0-linux-x64/blender}"
if [ -d "$HOME/.local/libs" ]; then
  export LD_LIBRARY_PATH="$HOME/.local/libs:${LD_LIBRARY_PATH:-}"
fi
"$BLENDER_BIN" --background --python blender/build_characters.py
"$BLENDER_BIN" --background --python blender/build_world_assets.py
echo "Duck Detective Blender pipeline finished."
