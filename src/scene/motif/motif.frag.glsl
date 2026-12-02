uniform vec3 uColor;
uniform vec3 uRim;
uniform float uAlpha;
uniform float uAdditive; // 1 = additive (dark theme), 0 = normal alpha (light theme)

varying float vAux;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float sprite = smoothstep(1.0, 0.0, d);
  sprite *= sprite;
  vec3 col = mix(uColor, uRim, smoothstep(0.7, 1.0, vAux) * 0.45);
  float a = sprite * uAlpha * mix(0.3, 1.0, vAux);
  // Premultiplied output: blending is (ONE, ONE_MINUS_SRC_ALPHA); alpha = 0 makes it additive.
  gl_FragColor = vec4(col * a, a * (1.0 - uAdditive));
}
