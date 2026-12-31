import { ShaderChunk } from "three";

ShaderChunk.packing = `#ifndef PACKED_ONCE\n#define PACKED_ONCE\n${ShaderChunk.packing}\n#endif`;
ShaderChunk.shadowmap_pars_fragment = `#include <packing>\n${ShaderChunk.shadowmap_pars_fragment}`;
ShaderChunk.shadowmap_vertex = ShaderChunk.shadowmap_vertex
  .replaceAll("inverseTransformDirection( transformedNormal, viewMatrix )", "normalize( ( vec4( transformedNormal, 0.0 ) * viewMatrix ).xyz )")
  .replaceAll("worldPosition +", "( inverse( viewMatrix ) * mvPosition ) +");

export const task = { wait: async (): Promise<void> => {} };
