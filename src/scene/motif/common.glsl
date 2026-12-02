// Shared by the point and line vertex shaders (registered as ShaderChunk `motif_common`).
// The stagger and drift MUST be identical so line endpoints stay glued to their points.

float motifHash(float n) {
  return fract(sin(n * 12.9898) * 43758.5453);
}

// Per-point morph progress. Each point's mix is offset by up to +-S so the morph flows through
// the lattice instead of popping; still exactly 0 at uMix=0 and exactly 1 at uMix=1.
float motifT(float mixValue, float idx) {
  const float S = 0.15;
  float off = (motifHash(idx) * 2.0 - 1.0) * S;
  return smoothstep(0.0, 1.0, clamp(mixValue * (1.0 + 2.0 * S) - S + off, 0.0, 1.0));
}

// Cheap divergence-free ("curl-like") flow: each component varies along a different axis.
vec3 motifDrift(vec3 p, float idx, float time) {
  float ph = motifHash(idx + 7.0) * 6.2831;
  return vec3(
    sin(p.y * 1.3 + time * 0.35 + ph),
    sin(p.z * 1.1 + time * 0.30 + ph * 1.3),
    sin(p.x * 1.2 + time * 0.40 + ph * 0.7)
  );
}
