const MOOD_PALETTES = {
  calm: { a: [0.04, 0.1, 0.18], b: [0.16, 0.42, 0.65] },
  mystery: { a: [0.06, 0.08, 0.18], b: [0.62, 0.36, 0.12] },
  tension: { a: [0.14, 0.04, 0.09], b: [0.82, 0.16, 0.32] },
  dawn: { a: [0.1, 0.12, 0.22], b: [0.95, 0.62, 0.22] },
};

const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform float uTime;
uniform vec2 uRes;
uniform vec3 uMoodA;
uniform vec3 uMoodB;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float rainLayer(vec2 uv, float scale, float speed) {
  vec2 st = uv * vec2(scale * 1.4, scale * 0.45);
  st.y += uTime * speed;
  vec2 id = floor(st);
  vec2 gv = fract(st) - 0.5;
  float n = hash21(id);
  float x = (n - 0.5) * 0.6;
  float y = sin(uTime * 1.5 + n * 6.28) * 0.25;
  float d = length(gv - vec2(x, y));
  float drop = smoothstep(0.14, 0.02, d);
  float trail = smoothstep(0.11, 0.0, abs(gv.x - x)) * smoothstep(0.45, -0.3, gv.y - y) * 0.35;
  return (drop + trail) * step(0.45, n);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  float gradY = clamp(vUv.y, 0.0, 1.0);
  vec3 col = mix(uMoodA, uMoodA * 1.6 + uMoodB * 0.18, 1.0 - gradY);

  // Moving neon city bokeh lights outside train window
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    float speed = 0.18 + fract(fi * 0.37) * 0.25;
    float bx = fract(fi * 0.19 - uTime * speed) * 2.4 - 1.2;
    float by = sin(fi * 2.1) * 0.32 - 0.05;
    float rad = 0.06 + fract(fi * 0.61) * 0.09;
    float dist = length(uv - vec2(bx, by));
    float bokeh = smoothstep(rad, rad * 0.25, dist) * 0.22;
    vec3 bCol = mix(uMoodB, vec3(0.22, 0.74, 0.97), fract(fi * 0.43));
    col += bCol * bokeh;
  }

  // Subtle window frame silhouettes
  float windowBar = smoothstep(0.015, 0.0, abs(uv.x)) * 0.28;
  col *= (1.0 - windowBar);

  // Rain streaks on glass
  float r1 = rainLayer(uv, 12.0, 0.9);
  float r2 = rainLayer(uv + vec2(0.31, 0.17), 18.0, 1.35);
  float rain = clamp(r1 + r2 * 0.7, 0.0, 1.0);
  col += mix(uMoodB, vec3(0.75, 0.92, 1.0), 0.5) * rain * 0.38;

  // Vignette
  float vig = smoothstep(1.25, 0.3, length(uv));
  col *= mix(0.45, 1.0, vig);

  fragColor = vec4(col, 1.0);
}`;

export function createMoodRenderer(canvas) {
  let targetMood = MOOD_PALETTES.calm;
  const curA = [...MOOD_PALETTES.calm.a];
  const curB = [...MOOD_PALETTES.calm.b];

  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (gl) {
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = vs && fs ? gl.createProgram() : null;
    if (prog) {
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const posLoc = gl.getAttribLocation(prog, 'aPos');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        const uTime = gl.getUniformLocation(prog, 'uTime');
        const uRes = gl.getUniformLocation(prog, 'uRes');
        const uMoodA = gl.getUniformLocation(prog, 'uMoodA');
        const uMoodB = gl.getUniformLocation(prog, 'uMoodB');

        const resize = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = Math.floor(window.innerWidth * dpr);
          canvas.height = Math.floor(window.innerHeight * dpr);
          gl.viewport(0, 0, canvas.width, canvas.height);
        };
        window.addEventListener('resize', resize);
        resize();

        const start = performance.now();
        function frame(now) {
          for (let i = 0; i < 3; i += 1) {
            curA[i] += (targetMood.a[i] - curA[i]) * 0.04;
            curB[i] += (targetMood.b[i] - curB[i]) * 0.04;
          }
          gl.useProgram(prog);
          gl.uniform1f(uTime, (now - start) / 1000);
          gl.uniform2f(uRes, canvas.width, canvas.height);
          gl.uniform3fv(uMoodA, curA);
          gl.uniform3fv(uMoodB, curB);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
        return {
          mode: 'WebGL2 GLSL',
          setMood(key) {
            targetMood = MOOD_PALETTES[key] || MOOD_PALETTES.calm;
          },
        };
      }
    }
  }

  // Canvas 2D fallback if WebGL2 is unavailable
  const ctx = canvas.getContext('2d');
  const drops = Array.from({ length: 40 }, () => ({
    x: Math.random(),
    y: Math.random(),
    len: 14 + Math.random() * 24,
    sp: 0.008 + Math.random() * 0.012,
  }));
  const resize2d = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', resize2d);
  resize2d();

  function frame2d() {
    ctx.fillStyle = '#09111A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.5;
    for (const d of drops) {
      d.y += d.sp;
      if (d.y > 1) d.y = -0.1;
      const px = d.x * canvas.width;
      const py = d.y * canvas.height;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 2, py + d.len);
      ctx.stroke();
    }
    requestAnimationFrame(frame2d);
  }
  requestAnimationFrame(frame2d);
  return {
    mode: 'Canvas 2D Fallback',
    setMood(key) {
      targetMood = MOOD_PALETTES[key] || MOOD_PALETTES.calm;
    },
  };
}
