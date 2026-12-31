'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { MARGIN } from '@/data/vivas';
import { cn } from '@/lib/utils';

const VERTEX = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
// El video trae fondo negro porque Safari no abre videos con transparencia en este formato. Dentro
// de la obra todo es opaco; fuera, lo oscuro se vuelve transparente y queda solo la luz que se sale.
const FRAGMENT = `precision mediump float;varying vec2 uv;uniform sampler2D v;uniform float half_;
void main(){
  vec3 c=texture2D(v,vec2(uv.x,1.-uv.y)).rgb;
  vec2 d=abs(uv-.5);
  float inside=step(max(d.x,d.y),half_);
  float edge=1.-smoothstep(.42,.5,max(d.x,d.y));
  float light=smoothstep(.03,.4,max(c.r,max(c.g,c.b)));
  float a=mix(light*edge,1.,inside);
  gl_FragColor=vec4(c*a,a);
}`;

function painter(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  gl.uniform1f(gl.getUniformLocation(program, 'half_'), 0.5 / MARGIN);
  return {
    draw(video) {
      if (canvas.width !== video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // Los teléfonos permiten pocos lienzos WebGL a la vez: se devuelve al salir.
    release: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

/** La obra en movimiento, encima de su imagen quieta. Va dentro de un contenedor con la forma de la obra
 *  y se sale de él. Si el video no puede arrancar (ahorro de batería o de datos), se queda la imagen. */
export default function ObraViva({ clip, active = true, className, onLive }) {
  const holder = useRef(null);
  const video = useRef(null);
  const reduced = useReducedMotion();
  const [live, setLive] = useState(false);
  const report = useRef(onLive);
  report.current = onLive;
  const wanted = active && !reduced;
  // Se carga la primera vez que hace falta y luego solo se pausa.
  const [needed, setNeeded] = useState(false);
  useEffect(() => { if (wanted && !navigator.connection?.saveData) setNeeded(true); }, [wanted]);

  useEffect(() => {
    if (!needed) return undefined;
    // El lienzo se crea aquí: uno al que ya se le quitó WebGL no se puede volver a usar.
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    holder.current.append(canvas);
    const paint = painter(canvas);
    if (!paint) { canvas.remove(); return undefined; }
    const el = document.createElement('video');
    Object.assign(el, { muted: true, loop: true, playsInline: true, preload: 'auto', src: clip.src });
    el.setAttribute('playsinline', '');
    video.current = el;
    let stopped = false;
    let request = 0;
    const byFrame = 'requestVideoFrameCallback' in el;
    const next = () => { request = byFrame ? el.requestVideoFrameCallback(step) : requestAnimationFrame(step); };
    const step = () => {
      if (stopped) return;
      if (el.readyState >= 2 && (byFrame || !el.paused)) {
        paint.draw(el);
        setLive(true);
      }
      next();
    };
    next();
    return () => {
      stopped = true;
      if (byFrame) el.cancelVideoFrameCallback(request); else cancelAnimationFrame(request);
      el.pause();
      el.removeAttribute('src');
      el.load();
      video.current = null;
      paint.release();
      canvas.remove();
      setLive(false);
    };
  }, [needed, clip.src]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (wanted) el.play().catch(() => {}); else el.pause();
  }, [wanted, needed, clip.src]);

  useEffect(() => { report.current?.(live); }, [live]);

  const out = `${((MARGIN - 1) / 2) * -100}%`;
  return (
    <span
      ref={holder}
      aria-hidden="true"
      data-viva={live ? 'si' : 'no'}
      className={cn('pointer-events-none absolute transition-opacity duration-500 motion-reduce:transition-none', live ? 'opacity-100' : 'opacity-0', className)}
      style={{ inset: out }}
    />
  );
}
