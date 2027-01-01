// Trae el muestrario de papel a la tienda sin tocar el dibujo ni la animación de las piezas.
// Solo cambia lo que era de su página: botones, campos, música y el ciclo de dibujo.
// Uso: node scripts/traer-papel.mjs ruta/a/muestra.js
import { readFileSync, writeFileSync } from 'node:fs';

let s = readFileSync(process.argv[2], 'utf8');
// Cada cambio debe encontrarse una sola vez: si el muestrario cambió de forma, aquí se detiene.
const swap = (from, to) => {
  const parts = s.split(from);
  if (parts.length !== 2) throw new Error(`Se esperaba una vez, salió ${parts.length - 1}: ${from.slice(0, 70)}`);
  s = parts.join(to);
};
const cut = (from, until, to) => {
  const a = s.indexOf(from);
  const b = s.indexOf(until, a);
  if (a < 0 || b < 0) throw new Error(`No aparece: ${from.slice(0, 70)}`);
  s = s.slice(0, a) + to + s.slice(b);
};

cut('import * as T', "const R=new T.WebGLRenderer", `/* eslint-disable */
// Archivo generado por scripts/traer-papel.mjs desde el muestrario de papel. No editar a mano.
import * as T from 'three';
export function crearPapel(lienzo,{primera,alCambiar=()=>{}}){
// La pieza se abre porque alguien lo pide: no se congela con los efectos de Windows apagados.
const quieto=false, {sin,cos,PI,min,max,sign,abs,exp,hypot,atan2}=Math;
`);
swap('mudo=false,compas=0', 'mudo=true,compas=0');
swap('P=PIEZAS[0],abierto=false', 'P=PIEZAS.find(p=>p.id===primera)||PIEZAS[0],abierto=false');
cut('let textos={}', 'function elegir(p)', "let linea1='',linea2='';\n");
swap("$('abrir').textContent='Darle vida';\n", 'alCambiar(false);\n');
swap('p.hacer();const s=document.body.style;s.setProperty(\'--fondo\',p.fondo);s.setProperty(\'--tinta\',p.tinta);s.setProperty(\'--fuerte\',p.fuerte);', 'p.hacer();');
cut(" $('titulo').textContent=p.t;", ' zoom=1;cx=cy=0;mx=-.2;my=.05;medir();rotular();', '');
cut("document.querySelectorAll('#dock button')", 'function rotular()', '}\n');
cut('function rotular()', 'function abrir()', 'function rotular(){escribir[0]?.(linea1.trim()||P.l1[1]);escribir[1]?.(linea2.trim()||P.l2[1])}\n');
swap("$('abrir').textContent=abierto?'Volver a papel':'Darle vida';encender();", 'alCambiar(abierto);if(!mudo)encender();');
cut("$('abrir').onclick=abrir;", '// ---------- Girar', "const alOcultar=()=>{if(au)document.hidden?au.suspend():au.resume()};document.addEventListener('visibilitychange',alOcultar);\n\n");
// La rueda baja la página; acerca solo con Ctrl, que también es la pinza del panel táctil.
swap("'wheel',e=>{e.preventDefault()", "'wheel',e=>{if(!e.ctrlKey)return;e.preventDefault()");
// Un dedo de arriba a abajo baja la página; solo con la pieza acercada se queda con todo el gesto.
swap('zoom=z;encuadrar()}', "zoom=z;lienzo.style.touchAction=z>1.05?'none':'pan-y';encuadrar()}");
cut("$('mas').onclick", 'const rayo=', "const completo=()=>{zoom=1;cx=cy=0;mx=-.2;my=.05;lienzo.style.touchAction='pan-y'};completo();\n");
swap('if(!d||d.m>8)return;encender();', 'if(!d||d.m>8)return;if(!mudo)encender();');
swap('new ResizeObserver(medir).observe(lienzo);elegir(PIEZAS[0]);', 'const talla=new ResizeObserver(medir);talla.observe(lienzo);elegir(P);');
cut("document.fonts?.load", '// ---------- Movimiento', "// Las letras se dibujan en un lienzo: hay que repetirlas cuando llega su tipografía.\ndocument.fonts?.load('96px Caprasimo').then(()=>{if(!fin)elegir(P)}).catch(()=>{});\n\n");
swap('let antes=0;\n', 'let antes=0,turno=0,fin=false;\n');
swap('function cuadro(ms){requestAnimationFrame(cuadro);', 'function cuadro(ms){turno=requestAnimationFrame(cuadro);');
s = s.trimEnd();
const last = 'requestAnimationFrame(cuadro);';
if (!s.endsWith(last)) throw new Error('El muestrario ya no termina dibujando.');
s = `${s.slice(0, -last.length)}return {
 elegir(id,a,b){linea1=a;linea2=b;const p=PIEZAS.find(x=>x.id===id);completo();if(p)elegir(p)},
 escribir(a,b){linea1=a;linea2=b;rotular()},
 abrir(si=!abierto){if(si!==abierto)abrir()},
 sonar(si){mudo=!si;if(si)encender();if(sal)sal.gain.value=si?.9:0;if(si&&abierto){compas=0;sigue=0}},
 acercar:f=>acercar(f),completo,
 andar(si){cancelAnimationFrame(turno);turno=0;if(si&&!fin){antes=performance.now();turno=requestAnimationFrame(cuadro)}if(au)si?au.resume():au.suspend()},
 soltar(){fin=true;cancelAnimationFrame(turno);talla.disconnect();document.removeEventListener('visibilitychange',alOcultar);au?.close();R.dispose();R.forceContextLoss()},
};
}
`;
if (/\$\(|localStorage|getElementById/.test(s)) throw new Error('Quedó algo de la página anterior.');
writeFileSync(new URL('../src/components/regalos/papel/motor.js', import.meta.url), s);
console.log('motor.js', s.length);
