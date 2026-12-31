// Una colección en movimiento: cada cuadro corre su animación completa (óleo, entrada, horarios, toque), igual
// que cuando se ve solo, y encima va lo que solo pasa al estar juntos. Contesta a lo mismo que `crearEfecto`,
// así la escena no distingue entre una obra y varias.
import * as THREE from "three";
import { crearEfecto } from "./motor.js";
import { crearPuente, PUENTES } from "./puente.js";

const medidaDe = (i) => [i.naturalWidth ?? i.width, i.naturalHeight ?? i.height];

// `partes`: { imagen, animacion, lugar, recorte } de cada obra; `lugar` es de 0 a 1 dentro del conjunto.
export function crearJuntos({ aspect, imagen, animacion, partes }) {
  const object = new THREE.Group();
  const cuadros = partes.map(({ imagen: suya, animacion: propia, lugar: l, recorte: r }) => {
    const [ancho, alto] = medidaDe(suya), efecto = crearEfecto({ piece: { aspect: alto / ancho }, image: suya, animacion: propia });
    efecto.setArea({ x: r.x, y: r.y, width: r.w, height: r.h });
    efecto.object.scale.setScalar(l.w / r.w);
    efecto.object.position.set(l.x + l.w / 2 - 0.5, (l.y + l.h / 2 - 0.5) * aspect, 0);
    // Primero todas las pinturas: si no, la de al lado taparía lo que sale de esta.
    efecto.object.children[0].renderOrder = -1;
    efecto.alSuceso = (...suceso) => todos.alSuceso?.(...suceso);
    object.add(efecto.object);
    return { efecto, l, r, huella: JSON.stringify(propia) };
  });
  // Lo del conjunto se dibuja sin pintura propia, para no tapar las de abajo.
  // El puente (torii, tragamonedas) no vive en el lienzo del conjunto sino entre los cuadros: se arma con sus posiciones, igual que en la cámara.
  const lugares = partes.map(({ lugar: l }) => ({ aspect: (l.h * aspect) / l.w, matrix: new THREE.Matrix4().makeScale(l.w, l.w, l.w).setPosition(l.x + l.w / 2 - 0.5, (l.y + l.h / 2 - 0.5) * aspect, 0) }));
  let puente = null, seña = "";
  const sinPuente = (a) => ({ ...a, capas: a.capas.filter((c) => !PUENTES.includes(c.tipo)) });
  const armarPuente = (a) => {
    const c = a.capas.find((x) => PUENTES.includes(x.tipo) && x.visible !== false), nueva = c ? JSON.stringify([c.tipo, c.params, a.duracion]) : "";
    if (nueva === seña) return;
    seña = nueva;
    if (puente) { object.remove(puente.object); puente.dispose(); puente = null; }
    if (c) { puente = crearPuente({ tipo: c.tipo, ...c.params }, a.duracion); puente.completa(); object.add(puente.object); }
  };
  armarPuente(animacion);
  const cruza = crearEfecto({ piece: { aspect }, image: imagen, animacion: sinPuente(animacion) });
  cruza.object.children[0].material.visible = false;
  object.add(cruza.object);
  const moverPuente = (s = 0) => puente?.update(s, lugares, cruza.tiempo);
  const cada = (hacer) => { for (const { efecto } of cuadros) hacer(efecto); hacer(cruza); };

  const todos = {
    object,
    alSuceso: null,
    isReady: () => true,
    get tiempo() { return cruza.tiempo; },
    set tiempo(t) { cada((e) => { e.tiempo = t; }); moverPuente(); },
    setAnimacion(nueva, suyas) {
      cruza.setAnimacion(sinPuente(nueva)); armarPuente(nueva); moverPuente();
      suyas.forEach((a, i) => {
        const huella = JSON.stringify(a);
        if (huella !== cuadros[i].huella) { cuadros[i].huella = huella; cuadros[i].efecto.setAnimacion(a); }
      });
    },
    setCalidad(calidad) { cada((e) => e.setCalidad(calidad)); },
    tocar(x, y) {
      const c = cuadros.find(({ l }) => x >= l.x && x <= l.x + l.w && y >= l.y && y <= l.y + l.h);
      return Boolean(c?.efecto.tocar(c.r.x + ((x - c.l.x) / c.l.w) * c.r.w, c.r.y + ((y - c.l.y) / c.l.h) * c.r.h));
    },
    play() { cada((e) => e.play()); },
    pause() { cada((e) => e.pause()); },
    reset() { cada((e) => e.reset()); },
    mostrarCompleto() { cada((e) => e.mostrarCompleto()); },
    update(segundos) { cada((e) => e.update(segundos)); moverPuente(segundos); },
    dispose() { cada((e) => e.dispose()); puente?.dispose(); },
  };
  return todos;
}
