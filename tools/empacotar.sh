#!/bin/sh
# comprime a geometria (meshopt) e gera os lightmaps finais. uso: tools/empacotar.sh <pasta_maquete> <pasta_interior>
export LD_LIBRARY_PATH=$(python3 -c "import bpy,os;print(os.path.dirname(bpy.__file__))")/lib
mkdir -p public/luz
for f in "$1/maquete.glb" "$2/interior.glb"; do [ -f "$f" ] && npx --yes @gltf-transform/cli@4 meshopt "$f" "public/luz/$(basename $f)" --level medium --quantize-generic 14 >/dev/null; done
python3 tools/lightmaps.py "$1" "$2"
ls -la public/luz
