uniform vec3 uColor;
uniform float uAlpha;    // theme line alpha
uniform float uFade;     // 0..1 from the mix (old edges out, new edges in)
uniform float uAdditive;

void main() {
  float a = uAlpha * uFade;
  gl_FragColor = vec4(uColor * a, a * (1.0 - uAdditive));
}
