// 启动页 WebGL simplex noise 着色器（移植自 Stitch 设计稿）
// 蓝色渐变背景 + 鼠标视差

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_texCoord;
void main() {
  v_texCoord = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
varying vec2 v_texCoord;

// Simplex 2D noise
vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
           -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
  + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
    dot(x12.zw,x12.zw)), 0.0);
  m = m*m ;
  m = m*m ;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 a0 = x - floor(x + 0.5);
  vec3 m0 = 1.0 - 0.05*a0*a0 ;
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
    vec2 uv = v_texCoord;
    vec2 pos = uv * 2.0 - 1.0;
    pos.x *= u_resolution.x / u_resolution.y;

    // 鼠标视差偏移
    vec2 mouseOffset = (u_mouse / u_resolution - 0.5) * 0.3;
    pos += mouseOffset;

    // 有机运动
    float t = u_time * 0.4;
    float n1 = snoise(pos * 0.8 + t);
    float n2 = snoise(pos * 1.5 - t * 0.5);

    // 空灵渐变基色（浅色模式友好）
    vec3 color1 = vec3(0.98, 0.98, 1.0);  // surface bright
    vec3 color2 = vec3(0.0, 0.48, 1.0);   // 品牌主色 #007AFF
    vec3 color3 = vec3(0.85, 0.92, 1.0);  // 柔和蓝调

    float mixFactor = smoothstep(-1.0, 1.0, n1 + n2 * 0.5);
    vec3 finalColor = mix(color1, color3, mixFactor);
    finalColor = mix(finalColor, color2, smoothstep(0.4, 1.0, n1 * 0.5 + 0.5) * 0.18);

    // 暗角
    float dist = length(pos);
    finalColor *= smoothstep(2.5, 0.8, dist);

    gl_FragColor = vec4(finalColor, 1.0);
}
`;

export interface ShaderController {
  destroy: () => void;
}

/** 初始化 WebGL 着色器背景，返回销毁函数 */
export function initSplashShader(canvas: HTMLCanvasElement): ShaderController {
  const gl = (canvas.getContext("webgl") ||
    canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
  if (!gl) return { destroy: () => {} };

  function compile(type: number, src: string) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }

  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.linkProgram(program);
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );
  const posLoc = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, "u_time");
  const uRes = gl.getUniformLocation(program, "u_resolution");
  const uMouse = gl.getUniformLocation(program, "u_mouse");

  const mouse = { x: 0, y: 0 };
  function syncSize() {
    const w = canvas.clientWidth || 420;
    const h = canvas.clientHeight || 820;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    mouse.x = w / 2;
    mouse.y = h / 2;
  }

  const ro = new ResizeObserver(syncSize);
  ro.observe(canvas);
  syncSize();

  function onMouseMove(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = 1.0 - (e.clientY - rect.top) / rect.height;
    mouse.x = nx * canvas.width;
    mouse.y = ny * canvas.height;
  }
  window.addEventListener("mousemove", onMouseMove);

  let raf = 0;
  function render(t: number) {
    syncSize();
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (uTime) gl.uniform1f(uTime, t * 0.001);
    if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
    if (uMouse) gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = requestAnimationFrame(render);
  }
  raf = requestAnimationFrame(render);

  return {
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("mousemove", onMouseMove);
    },
  };
}
