#include <motif_common>

attribute vec3 aFrom;
attribute vec3 aTo;
attribute float aAuxFrom;
attribute float aAuxTo;

uniform float uMix;
uniform float uTime;
uniform float uDrift;
uniform float uSize;   // world-space point diameter
uniform float uScale;  // pixels per world unit at distance 1

varying float vAux;

void main() {
  float idx = float(gl_VertexID);
  float t = motifT(uMix, idx);
  vec3 p = mix(aFrom, aTo, t);
  p += motifDrift(p, idx, uTime) * uDrift;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uSize * uScale / max(0.1, -mv.z), 1.5, 28.0);
  vAux = mix(aAuxFrom, aAuxTo, t);
}
