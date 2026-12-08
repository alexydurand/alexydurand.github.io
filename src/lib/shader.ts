const VERTEX = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

/**
 * A canvas painted by one fragment shader, given `resolution` (the canvas's width and height attributes)
 * and `time` in seconds. Returns null without WebGL. Where the browser can, the shader compiles aside:
 * the page doesn't wait for it, and nothing is drawn until it is ready.
 */
export function createShader(canvas: HTMLCanvasElement, fragment: string) {
  const gl = canvas.getContext('webgl');
  if (!gl) return null;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');

  const program = gl.createProgram();
  const attach = (type: GLenum, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  attach(gl.VERTEX_SHADER, VERTEX);
  attach(gl.FRAGMENT_SHADER, fragment);
  // A fixed slot: asking the program for it would wait for the compiler
  gl.bindAttribLocation(program, 0, 'position');
  gl.linkProgram(program);

  // One triangle covering the whole canvas
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  let linked = false;
  let resolution: WebGLUniformLocation | null = null;
  let time: WebGLUniformLocation | null = null;
  const ready = () => {
    if (!linked && (!parallel || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) {
      linked = true;
      resolution = gl.getUniformLocation(program, 'resolution');
      time = gl.getUniformLocation(program, 'time');
    }
    return linked;
  };
  // Without the extension this waits here, once, as it always did
  ready();

  return {
    gl,
    program,
    ready,
    /** Draws, unless the shader is still compiling; says whether it drew. */
    draw(seconds: number) {
      if (!ready()) return false;
      // Every time: the canvas may have been resized, another program may have been used
      gl.useProgram(program);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(resolution, canvas.width, canvas.height);
      gl.uniform1f(time, seconds);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
