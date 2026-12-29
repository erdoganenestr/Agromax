#!/usr/bin/env bash
set -eu
# Run in vitrin after Cycles bake. Requires gltf-transform CLI and Sharp.
mkdir -p public/draco
cp node_modules/three/examples/jsm/libs/draco/gltf/draco_{wasm_wrapper.js,decoder.wasm,decoder.js} public/draco/
for model in "$@";do
 gltf-transform webp /tmp/studio/$model.glb /tmp/studio/$model-webp.glb --quality 91
 gltf-transform draco /tmp/studio/$model-webp.glb public/$model.glb --quantize-position 16
done
node -e "const sharp=require('sharp');for(const key of ['EMIT','ROUGHNESS','NORMAL'])sharp('/tmp/studio/table'+key+'.png').webp({quality:key==='NORMAL'?87:82}).toFile('public/travertine-'+key+'.webp');"
