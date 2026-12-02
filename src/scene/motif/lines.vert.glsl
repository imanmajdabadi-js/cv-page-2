#include <motif_common>

attribute float aIdx;

uniform sampler2D uFromTex;
uniform sampler2D uToTex;
uniform float uMix;
uniform float uTime;
uniform float uDrift;

const int TEX_WIDTH = 256;

void main() {
  int i = int(aIdx + 0.5);
  ivec2 uv = ivec2(i % TEX_WIDTH, i / TEX_WIDTH);
  vec3 a = texelFetch(uFromTex, uv, 0).xyz;
  vec3 b = texelFetch(uToTex, uv, 0).xyz;
  float t = motifT(uMix, aIdx);
  vec3 p = mix(a, b, t);
  p += motifDrift(p, aIdx, uTime) * uDrift;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
