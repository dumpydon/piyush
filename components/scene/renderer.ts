import { glass, lights, vertex } from "./shaders";

type Frame = {
  time: number;
  scroll: number;
  x: number;
  y: number;
  intro: number;
  light: boolean;
  column: number;
};

// The canvas is decorative. If WebGL2 or a renderable framebuffer is
// unavailable the CSS background remains visible and the page stays usable.
export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power",
  });
  if (!gl) return null;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const triangle = compile(gl.VERTEX_SHADER, vertex);
  function link(ctx: WebGL2RenderingContext, source: string) {
    const program = ctx.createProgram()!;
    const fragment = compile(ctx.FRAGMENT_SHADER, source);
    ctx.attachShader(program, triangle);
    ctx.attachShader(program, fragment);
    ctx.linkProgram(program);
    ctx.deleteShader(fragment);
    return program;
  }
  const field = link(gl, lights);
  const lens = link(gl, glass);
  gl.deleteShader(triangle);
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const floatingPoint = !!gl.getExtension("EXT_color_buffer_float");
  const target = gl.createFramebuffer();
  const texture = gl.createTexture();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uniforms = new Map<WebGLProgram, Record<string, WebGLUniformLocation>>();
  let scale = 1, tw = 0, th = 0;
  function resize(ctx: WebGL2RenderingContext, width: number, height: number) {
    scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1_400_000 / (width * height)));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    tw = Math.ceil(canvas.width / 4);
    th = Math.ceil(canvas.height / 4);
    ctx.bindTexture(ctx.TEXTURE_2D, texture);
    ctx.texImage2D(ctx.TEXTURE_2D, 0, floatingPoint ? ctx.RGBA16F : ctx.RGBA8,
      tw, th, 0, ctx.RGBA, floatingPoint ? ctx.HALF_FLOAT : ctx.UNSIGNED_BYTE, null);
    ctx.bindFramebuffer(ctx.FRAMEBUFFER, target);
    ctx.framebufferTexture2D(ctx.FRAMEBUFFER, ctx.COLOR_ATTACHMENT0, ctx.TEXTURE_2D, texture, 0);
    const valid = ctx.checkFramebufferStatus(ctx.FRAMEBUFFER) === ctx.FRAMEBUFFER_COMPLETE;
    ctx.bindFramebuffer(ctx.FRAMEBUFFER, null);
    return valid;
  }

  return {
    ready() {
      if (uniforms.size === 2) return true;
      const programs = [field, lens];
      if (parallel && programs.some(p => !gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) {
        return false;
      }
      for (const program of programs) {
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program) || "WebGL program unavailable");
        }
        const locations: Record<string, WebGLUniformLocation> = {};
        for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
          const name = gl.getActiveUniform(program, i)!.name;
          locations[name] = gl.getUniformLocation(program, name)!;
        }
        uniforms.set(program, locations);
      }
      return true;
    },
    resize: (width: number, height: number) => resize(gl, width, height),
    draw(frame: Frame) {
      const { width, height } = canvas;
      const pass = (program: WebGLProgram, buffer: WebGLFramebuffer | null, w: number, h: number) => {
        const u = uniforms.get(program)!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
        gl.viewport(0, 0, w, h);
        gl.useProgram(program);
        gl.uniform2f(u.view, width, height);
        gl.uniform1f(u.seconds, frame.time);
        gl.uniform1f(u.exposure, floatingPoint ? 1 : .5);
        return u;
      };
      const a = pass(field, target, tw, th);
      gl.uniform1f(a.scroll, frame.scroll * scale);
      gl.uniform2f(a.texSize, tw, th);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const b = pass(lens, null, width, height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(b.colors, 0);
      gl.uniform2f(b.pointer, frame.x * scale, height - frame.y * scale);
      gl.uniform1f(b.scale, scale);
      gl.uniform1f(b.inset, frame.column / 2);
      gl.uniform1f(b.reach, frame.column ? 1 : .36);
      gl.uniform1f(b.fade, frame.intro);
      gl.uniform1i(b.day, frame.light ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      if (gl.isContextLost()) return;
      gl.useProgram(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteProgram(field);
      gl.deleteProgram(lens);
      gl.deleteFramebuffer(target);
      gl.deleteTexture(texture);
      gl.deleteVertexArray(vao);
    },
  };
}
