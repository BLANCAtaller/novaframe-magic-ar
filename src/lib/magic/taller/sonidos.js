// Sonidos de los cuadros, hechos solo con código (Web Audio): sin archivos ni licencias de terceros.
// Un sonido es un fondo continuo más sucesos sueltos que se programan por tramos. Así el mismo código
// suena en vivo o se graba en un OfflineAudioContext, y se puede llevar al AR.

import { CON_MUSICA, crearMusica } from "./musica.js";

const ESCALA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]; // do mayor pentatónica
const entre = (a, b) => a + Math.random() * (b - a);
const alguno = (lista) => lista[Math.floor(Math.random() * lista.length)];

function crearRuido(ctx, segundos, forma) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * segundos), ctx.sampleRate);
  const datos = buffer.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = forma(i / datos.length);
  return buffer;
}

// Arma los nodos de un tipo de sonido. `programar(desde, hasta)` agrega los sucesos de ese tramo.
// Con `soloEntrada` calla el fondo y los sucesos: el resto lo pone la pista de un video.
// Con `sinMusica` deja solo el ambiente: cuando se ven varios cuadros, la música la lleva uno.
export function montarSonido(ctx, destino, tipo, { soloEntrada = false, sinMusica = false } = {}) {
  const salida = ctx.createGain();
  salida.connect(destino);
  const eco = ctx.createConvolver();
  eco.buffer = crearRuido(ctx, 1.8, (t) => (Math.random() * 2 - 1) * (1 - t) ** 3);
  const nivelEco = ctx.createGain();
  nivelEco.gain.value = 0.35;
  eco.connect(nivelEco).connect(salida);
  const ruido = crearRuido(ctx, 3, () => Math.random() * 2 - 1);
  const continuos = [];

  const envolvente = (t, volumen, ataque, caida) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volumen, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
    g.connect(salida);
    return g;
  };
  const tono = (t, hz, hasta, volumen, ataque, caida, conEco) => {
    const o = ctx.createOscillator(), g = envolvente(t, volumen, ataque, caida);
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(hasta, t + ataque + caida);
    if (conEco) g.connect(eco);
    o.connect(g);
    o.start(t);
    o.stop(t + ataque + caida + 0.02);
  };
  const soplo = (t, hz, q, volumen, ataque, caida) => {
    const fuente = ctx.createBufferSource(), filtro = ctx.createBiquadFilter();
    fuente.buffer = ruido;
    filtro.type = "bandpass";
    filtro.frequency.value = hz;
    filtro.Q.value = q;
    fuente.connect(filtro).connect(envolvente(t, volumen, ataque, caida));
    fuente.start(t, entre(0, 1));
    fuente.stop(t + ataque + caida + 0.02);
  };
  const fondo = (hz, volumen, vaiven) => {
    const fuente = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ctx.createGain();
    const lento = ctx.createOscillator(), cuanto = ctx.createGain();
    fuente.buffer = ruido;
    fuente.loop = true;
    filtro.type = "lowpass";
    filtro.frequency.value = hz;
    g.gain.value = volumen;
    lento.frequency.value = vaiven;
    cuanto.gain.value = volumen * 0.6;
    lento.connect(cuanto).connect(g.gain);
    fuente.connect(filtro).connect(g).connect(salida);
    fuente.start();
    lento.start();
    continuos.push(fuente, lento);
  };

  // Una burbuja suena como un tono que sube de golpe al cerrarse.
  const burbuja = (t) => { const hz = entre(320, 1100); tono(t, hz, hz * entre(1.6, 2.3), entre(0.08, 0.22), 0.008, entre(0.05, 0.12), Math.random() < 0.4); };
  // El segundo tono, fuera de escala, es lo que hace que suene a campana y no a silbato.
  const campana = (t, hz, volumen) => { tono(t, hz, hz, volumen, 0.004, 1.5, true); tono(t, hz * 2.76, hz * 2.76, volumen * 0.3, 0.003, 0.5, true); };
  const ladrillo = (t, volumen) => { soplo(t, entre(2200, 4200), 3, volumen, 0.001, 0.03); tono(t, entre(190, 280), 120, volumen * 0.5, 0.002, 0.04); };

  const TIPOS = {
    burbujas: {
      inicio: () => fondo(420, 0.16, 0.12),
      paso: () => entre(0.08, 0.6),
      suceso: burbuja,
      entrada: (t) => { soplo(t, 700, 0.8, 0.25, 0.5, 0.9); for (let i = 0; i < 22; i++) burbuja(t + 1.6 * Math.random()); },
    },
    magia: {
      inicio: () => fondo(260, 0.07, 0.08),
      paso: () => entre(0.35, 1.3),
      suceso: (t) => campana(t, alguno(ESCALA), entre(0.05, 0.14)),
      entrada: (t) => ESCALA.forEach((hz, i) => campana(t + i * 0.14, hz, 0.12)),
    },
    mecanico: {
      inicio: () => fondo(180, 0.12, 0.25),
      // El reloj del conejo: tic y tac alternados cada medio segundo.
      paso: () => 0.5,
      suceso: (t, n) => {
        soplo(t, n % 2 ? 2600 : 3400, 9, 0.5, 0.001, 0.025);
        if (Math.random() < 0.3) ladrillo(t + entre(0.1, 0.4), entre(0.12, 0.3));
        if (n % 4 === 0) campana(t, alguno(ESCALA) * 2, 0.05);
      },
      entrada: (t) => { for (let i = 0; i < 46; i++) ladrillo(t + 1.6 * Math.sqrt(i / 46) + entre(0, 0.03), entre(0.12, 0.4)); },
    },
    lluvia: {
      inicio: () => { fondo(2600, 0.1, 0.09); fondo(500, 0.1, 0.05); },
      paso: () => entre(0.03, 0.2),
      suceso: (t) => soplo(t, entre(2500, 6000), 6, entre(0.03, 0.12), 0.001, 0.03),
      entrada: (t) => soplo(t, 200, 0.7, 0.5, 0.3, 1.6),
    },
    fuego: {
      inicio: () => { fondo(300, 0.22, 0.4); fondo(900, 0.05, 1.1); },
      paso: () => entre(0.04, 0.5),
      suceso: (t) => soplo(t, entre(900, 3800), 4, entre(0.08, 0.4), 0.001, entre(0.01, 0.05)),
      entrada: (t) => soplo(t, 500, 0.6, 0.4, 0.4, 1),
    },
    viento: {
      inicio: () => { fondo(380, 0.24, 0.1); fondo(750, 0.08, 0.17); },
      paso: () => entre(2, 4.5),
      suceso: (t) => soplo(t, entre(350, 800), 2.5, entre(0.08, 0.2), 1.1, 1.5),
      entrada: (t) => soplo(t, 600, 1, 0.25, 0.8, 1.2),
    },
    corazon: {
      inicio: () => {},
      paso: () => 0.95,
      suceso: (t) => { tono(t, 95, 45, 0.7, 0.01, 0.16); tono(t + 0.28, 80, 40, 0.45, 0.01, 0.2); },
      entrada: () => {},
    },
  };
  Object.assign(TIPOS, {
    mar: {
      inicio: () => { fondo(420, 0.3, 0.11); fondo(1400, 0.07, 0.13); },
      paso: () => entre(3.5, 6),
      // Una ola: el golpe grave y luego la espuma, que tarda en irse.
      suceso: (t) => { soplo(t, 260, 0.7, 0.35, 1.2, 1.8); soplo(t + 1, 2600, 0.6, 0.12, 0.6, 2.4); },
      entrada: (t) => { soplo(t, 240, 0.6, 0.5, 0.7, 2); soplo(t + 0.6, 2800, 0.5, 0.2, 0.3, 2.4); },
    },
    cohetes: {
      inicio: () => fondo(240, 0.07, 0.07),
      paso: () => entre(1.2, 3),
      suceso: (t) => {
        const lejos = entre(0.3, 1);
        tono(t, 500, 1500, 0.03 * lejos, 0.1, 0.6);
        tono(t + 0.7, 110, 38, 0.6 * lejos, 0.005, 0.5, true);
        soplo(t + 0.7, 500, 0.5, 0.35 * lejos, 0.004, 0.5);
        for (let i = 0; i < 14; i++) soplo(t + 0.9 + entre(0, 1), entre(2500, 6000), 5, entre(0.03, 0.12) * lejos, 0.001, 0.02);
      },
      entrada: (t) => { tono(t, 90, 35, 0.6, 0.005, 0.6, true); soplo(t, 500, 0.5, 0.35, 0.004, 0.6); },
    },
  });
  // Noche en el campo: viento bajo y grillos, cada uno con su tono y su distancia.
  const grillo = (t) => { const hz = entre(4100, 4900), lejos = entre(0.25, 1); for (let i = 0; i < 4; i++) tono(t + i * 0.05, hz, hz * 0.98, 0.022 * lejos, 0.008, 0.026); };
  TIPOS.noche = {
    inicio: () => { fondo(320, 0.2, 0.08); fondo(620, 0.05, 0.13); },
    paso: () => entre(0.3, 0.9),
    suceso: (t, n) => { grillo(t); if (n % 8 === 0) soplo(t, entre(300, 600), 2, entre(0.05, 0.12), 1.4, 2); },
    entrada: (t) => soplo(t, 420, 1, 0.2, 1.2, 2.4),
  };
  // Río de noche: corriente baja, chapoteos suaves contra la orilla y algún grillo lejano.
  TIPOS.rio = {
    inicio: () => { fondo(480, 0.17, 0.14); fondo(1500, 0.03, 0.23); },
    paso: () => entre(0.25, 1.1),
    suceso: (t, n) => {
      for (let i = 0, veces = entre(1, 4); i < veces; i++) { const hz = entre(260, 620); tono(t + i * entre(0.06, 0.13), hz, hz * entre(1.15, 1.5), entre(0.015, 0.05), 0.02, entre(0.06, 0.14), true); }
      if (n % 3 === 0) soplo(t, entre(500, 1100), 0.9, entre(0.05, 0.12), 0.5, 1.1);
      if (n % 5 === 0) grillo(t + 0.3);
    },
    entrada: (t) => { soplo(t, 420, 0.7, 0.22, 0.9, 2); soplo(t + 0.7, 1300, 0.7, 0.07, 0.5, 1.8); },
  };
  // Cada estrella silba al caer y suena como campana mojada al tocar el agua; luego suben los faroles.
  TIPOS.rio.astros = (t, dura, cuantas = 12) => {
    soplo(t, 240, 0.6, 0.25, 0.8, 2.4);
    for (let k = 0; k < Math.min(12, cuantas); k++) {
      const cae = t + dura * (0.45 + (0.55 * k) / cuantas), hz = ESCALA[(k * 3) % 8];
      tono(cae - 0.55, hz * 3, hz * 1.2, 0.02, 0.3, 0.25, true);
      campana(cae, hz, 0.13);
      tono(cae + 0.02, 300, 520, 0.12, 0.01, 0.16, true);
      soplo(cae, 1700, 0.8, 0.09, 0.01, 0.5);
    }
  };
  // Las estrellas dan vueltas: campanitas que suben y bajan con ellas.
  TIPOS.rio.ronda = (t, dura) => { soplo(t, 500, 0.6, 0.16, 1, dura * 0.7); for (let k = 0; k < 18; k++) campana(t + 0.4 + (k / 18) * (dura - 1), 2 * ESCALA[Math.round(3.5 + 3.5 * Math.sin(k * 0.8))], 0.05); };
  TIPOS.rio.farolillos = (t) => [[261.6, 329.6, 392], [220, 329.6, 440], [349.2, 440, 523.3], [392, 493.9, 587.3]].forEach((acorde, i) => acorde.forEach((hz) => { tono(t + i * 1.3, hz, hz, 0.05, 0.7, 1.4, true); tono(t + i * 1.3, hz * 2.003, hz * 2.003, 0.018, 0.9, 1.1, true); }));
  TIPOS.rio.golpe = (t) => { campana(t, alguno(ESCALA), 0.14); tono(t + 0.02, 280, 540, 0.14, 0.01, 0.16, true); soplo(t, 1500, 0.8, 0.12, 0.01, 0.5); };
  // Terraza de café: voces que no se entienden (ruido con forma de sílabas), copas y platos.
  const voz = (t) => {
    const grave = entre(280, 520), lejos = entre(0.3, 1);
    for (let i = 0, silabas = Math.floor(entre(3, 9)), cuando = t; i < silabas; i++) { soplo(cuando, grave * entre(0.8, 1.5), 5, 0.16 * lejos, 0.03, entre(0.07, 0.16)); soplo(cuando, grave * entre(2.6, 3.8), 6, 0.035 * lejos, 0.03, 0.08); cuando += entre(0.13, 0.24); }
  };
  const copa = (t) => { const hz = entre(2100, 3300), fuerte = entre(0.012, 0.035); tono(t, hz, hz, fuerte, 0.002, 0.7, true); tono(t, hz * 2.4, hz * 2.4, fuerte * 0.4, 0.002, 0.3, true); };
  TIPOS.cafe = {
    inicio: () => { fondo(380, 0.13, 0.21); fondo(900, 0.035, 0.33); },
    paso: () => entre(0.12, 0.5),
    suceso: (t, n) => { voz(t); if (Math.random() < 0.16) { copa(t); if (Math.random() < 0.5) copa(t + 0.09); } if (n % 17 === 0) soplo(t, 3200, 4, 0.06, 0.002, 0.05); },
    entrada: (t) => { copa(t + 0.2); copa(t + 0.32); soplo(t, 420, 0.8, 0.14, 1, 1.6); },
  };
  TIPOS.cafe.ronda = TIPOS.rio.ronda;
  // Al encenderse la guirnalda, un acordeón toca un vals corto, compuesto para esta obra.
  const acordeon = (t, hz, dura, volumen) => {
    const g = ctx.createGain(), filtro = ctx.createBiquadFilter();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volumen, t + 0.04);
    g.gain.setValueAtTime(volumen, t + dura * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    filtro.type = "lowpass";
    filtro.frequency.value = 2100;
    filtro.connect(g).connect(salida);
    g.connect(eco);
    for (const desafina of [-7, 6]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz; o.detune.value = desafina; o.connect(filtro); o.start(t); o.stop(t + dura + 0.02); }
  };
  TIPOS.cafe.guirnalda = (t, dura) => {
    for (let i = 0; i < 15; i++) tono(t + i * 0.13, 1400 + 60 * i, 1400 + 60 * i, 0.02, 0.003, 0.25, true);
    const pulso = (dura - 0.8) / 21, la = 440, nota = (n) => la * 2 ** (n / 12);
    const bajos = [-24, -17, -24, -19, -17, -24, -24], melodia = [[0, 3, 7], [8, 7, 4], [3, 7, 12], [10, 8, 5], [7, 4, 2], [3, 2, -1], [0]];
    melodia.forEach((compas, c) => {
      const cuando = t + 0.5 + c * 3 * pulso;
      acordeon(cuando, nota(bajos[c]), pulso * 0.9, 0.09);
      if (c < 6) for (const k of [1, 2]) for (const n of [12, 15, 19]) acordeon(cuando + k * pulso, nota(bajos[c] + n), pulso * 0.45, 0.018);
      compas.forEach((n, k) => acordeon(cuando + k * pulso, nota(n), compas.length === 1 ? pulso * 2.6 : pulso * 0.95, 0.055));
    });
  };
  TIPOS.cafe.golpe = (t) => { copa(t); copa(t + 0.08); tono(t, 1320, 1320, 0.04, 0.003, 0.6, true); };
  // La gran ola: mar bajito, y el golpe solo cuando el cuadro avisa que va a romper.
  const gota = (t, volumen) => { const hz = entre(500, 1500); tono(t, hz, hz * entre(1.3, 1.9), volumen * entre(0.3, 1), 0.006, entre(0.03, 0.09), true); };
  // Tambor grande: golpe de madera, cuero que baja de tono y sala que resuena.
  const tambor = (t, volumen) => { tono(t, 118, 46, volumen, 0.004, 0.55, true); tono(t, 62, 38, volumen * 0.7, 0.006, 0.9); soplo(t, 1100, 0.8, volumen * 0.22, 0.002, 0.05); };
  // Trueno: el chasquido llega con la luz y luego rueda por el cielo.
  const trueno = (t, cerca) => {
    soplo(t, 3600, 0.5, 0.6 * cerca, 0.003, 0.09);
    soplo(t + 0.05, 1500, 0.5, 0.6 * cerca, 0.004, 0.22);
    tono(t + 0.03, 92, 30, 0.7 * cerca, 0.01, 1.1, true);
    soplo(t + 0.1, 130, 0.5, 0.95 * cerca, 0.06, 2.6);
    for (let i = 0; i < 5; i++) soplo(t + 0.45 + i * entre(0.28, 0.42), entre(90, 210), 0.7, entre(0.25, 0.55) * cerca, 0.09, entre(0.5, 1));
  };
  TIPOS.ola = {
    inicio: () => { fondo(360, 0.26, 0.09); fondo(1300, 0.05, 0.13); fondo(620, 0.09, 0.21); },
    paso: () => entre(1.2, 2.6),
    suceso: (t) => { soplo(t, entre(400, 900), 1.4, entre(0.08, 0.18), 0.7, 1.3); soplo(t + 0.4, 2300, 0.6, entre(0.02, 0.05), 0.5, 1.2); },
    entrada: (t) => soplo(t, 300, 0.7, 0.2, 1.2, 2.2),
    // Mientras la ola sube, los tambores se aprietan y crecen hasta que rompe.
    sube: (t, dura) => {
      for (let x = 0.12; x < 0.97; x += 0.125 - 0.085 * x) tambor(t + x * dura, 0.1 + 0.42 * x * x);
      soplo(t + dura * 0.35, 260, 0.8, 0.5, dura * 0.6, 0.5);
      soplo(t + dura * 0.5, 900, 1.2, 0.16, dura * 0.46, 0.5);
    },
    ola: (t) => {
      soplo(t - 1.7, 170, 0.7, 0.7, 1.6, 1.4); // el agua que sube
      tambor(t, 0.9);
      tono(t, 70, 26, 0.85, 0.01, 2, true);
      soplo(t, 230, 0.5, 1, 0.03, 2.4);
      soplo(t + 0.05, 1100, 0.4, 0.4, 0.04, 1.6);
      soplo(t + 0.12, 2400, 0.4, 0.3, 0.12, 3.6); // la espuma que tarda en irse
      for (let i = 0; i < 26; i++) gota(t + 0.5 + 2.8 * Math.random() ** 1.5, 0.07);
    },
    rayos: (t, dura, cuantas = 1) => { for (let k = 0; k < cuantas; k++) trueno(t + ((dura - 0.8) * k) / Math.max(1, cuantas - 1), cuantas > 3 ? entre(0.6, 0.95) : entre(0.4, 0.6)); },
    golpe: (t) => { soplo(t, 900, 0.6, 0.45, 0.01, 0.4); soplo(t + 0.03, 3000, 0.6, 0.16, 0.02, 0.6); for (let i = 0; i < 12; i++) gota(t + entre(0.1, 0.9), 0.1); },
  };
  TIPOS.mar.golpe = TIPOS.ola.golpe;
  // Espacio profundo: un zumbido que se siente más de lo que se oye, y estelas que pasan de largo.
  const nota = (t, hz, volumen, dura) => { tono(t, hz, hz * 1.003, volumen, dura * 0.4, dura * 0.6, true); tono(t, hz * 1.507, hz * 1.5, volumen * 0.5, dura * 0.5, dura * 0.5, true); };
  const pasa = (t, volumen) => { const hz = entre(500, 1100); soplo(t, hz, 1.6, volumen, 0.5, 0.35); soplo(t + 0.35, hz * 0.6, 1.4, volumen * 0.8, 0.12, 1); };
  TIPOS.vacio = {
    inicio: () => { fondo(140, 0.5, 0.07); fondo(420, 0.09, 0.12); },
    paso: () => entre(0.9, 2),
    suceso: (t, n) => { if (n % 2) pasa(t, entre(0.08, 0.2)); else nota(t, alguno([110, 146.8, 164.8, 220]), 0.06, entre(3, 4.5)); if (n % 5 === 0) campana(t + 0.4, alguno(ESCALA) * 2, 0.03); },
    entrada: (t) => { tono(t, 46, 92, 0.4, 1.2, 1.8, true); soplo(t, 500, 0.7, 0.2, 1.4, 1.8); },
    // El agujero se abre: el tono sube con la espiral, un golpe hondo y luego un acorde que se queda.
    espiral: (t, dura) => {
      tono(t, 48, 190, 0.32, 1.7, 0.5, true);
      soplo(t, 380, 0.8, 0.4, 1.8, 0.5);
      soplo(t + 0.6, 1600, 1, 0.16, 1.3, 0.4);
      tono(t + 2, 74, 27, 0.9, 0.01, 2.2, true);
      soplo(t + 2, 200, 0.5, 0.8, 0.02, 2);
      [110, 164.8, 220, 277.2].forEach((hz, i) => nota(t + 2.2 + i * 0.25, hz, 0.09, dura * 0.6));
    },
    // El túnel se abre como la espiral y se queda abierto: un pulso hondo que se acelera y vuelve a calmarse.
    portal: (t, dura) => {
      TIPOS.vacio.espiral(t, dura);
      for (let x = 2.4, k = 0; x < dura - 1; k++) { const cerca = Math.sin((Math.PI * x) / dura); tono(t + x, 82, 34, 0.3 + 0.35 * cerca, 0.008, 0.45, true); x += 1.05 - 0.5 * cerca; }
      tono(t + dura - 1.6, 190, 44, 0.3, 1.4, 0.5, true);
      soplo(t + dura - 1.6, 900, 0.8, 0.3, 1.3, 0.5);
    },
    anillos: (t, dura) => { for (let x = 0; x < dura - 1; x += 1.7) { pasa(t + x, 0.22); campana(t + x + 0.3, alguno(ESCALA) * 1.5, 0.045); } },
    rayos: (t, dura, cuantas = 1) => { for (let k = 0; k < cuantas; k++) { const x = t + ((dura - 0.6) * k) / Math.max(1, cuantas - 1); soplo(x, 3200, 0.8, 0.28, 0.003, 0.12); tono(x, 1400, 120, 0.1, 0.004, 0.4, true); soplo(x + 0.05, 180, 0.6, 0.4, 0.02, 0.9); } },
    ronda: TIPOS.rio.ronda,
    golpe: (t) => { tono(t, 180, 60, 0.4, 0.005, 0.7, true); campana(t, alguno(ESCALA) * 1.5, 0.1); soplo(t, 1200, 0.8, 0.14, 0.01, 0.5); },
  };
  // Entre nubes: aire tibio, acordes largos que cambian despacio y un arpa que sube.
  const arpa = (t, hz, volumen) => { tono(t, hz, hz, volumen, 0.005, 1.3, true); tono(t, hz * 2, hz * 2, volumen * 0.35, 0.004, 0.6, true); };
  const CIELOS = [[174.6, 261.6, 329.6, 392], [146.8, 220, 293.7, 440], [196, 293.7, 370, 440], [164.8, 246.9, 329.6, 493.9]];
  const colchon = (t, k, volumen, dura) => CIELOS[k % 4].forEach((hz, i) => { nota(t + i * 0.12, hz, volumen, dura); tono(t, hz * 0.998, hz * 1.002, volumen * 0.7, dura * 0.45, dura * 0.55); });
  TIPOS.sueno = {
    inicio: () => { fondo(520, 0.13, 0.08); fondo(1500, 0.022, 0.13); },
    paso: () => 0.62,
    suceso: (t, n) => { if (n % 6 === 0) colchon(t, Math.floor(n / 6), 0.05, 4.6); if (n % 6 !== 5) arpa(t, CIELOS[Math.floor(n / 6) % 4][[0, 2, 3, 1, 3][n % 6]] * (n % 12 > 5 ? 4 : 2), 0.05); if (n % 7 === 3) soplo(t, entre(500, 900), 1.2, 0.1, 1.2, 1.6); },
    entrada: (t) => { soplo(t, 600, 0.7, 0.25, 1.1, 1.8); for (let i = 0; i < 12; i++) arpa(t + 0.2 + i * 0.09, CIELOS[0][i % 4] * 2 ** (1 + Math.floor(i / 4)), 0.055); },
    // Las nubes se desbordan: un soplo ancho que crece y él que despega.
    nubes: (t) => { soplo(t, 260, 0.6, 0.6, 1.5, 1.8); soplo(t + 0.4, 1100, 0.7, 0.2, 1.2, 1.8); tono(t, 65, 131, 0.4, 1.6, 1, true); },
    planeta: (t) => { tono(t, 55, 110, 0.4, 1.9, 1.8, true); for (let i = 0; i < 16; i++) arpa(t + 0.7 + i * 0.1, CIELOS[2][i % 4] * 2 ** Math.floor(1 + i / 4) * 0.75, 0.05); tambor(t + 2.2, 0.5); colchon(t + 2.2, 2, 0.08, 4); },
    rayos: (t, dura, cuantas = 1) => { for (let k = 0; k < cuantas; k++) trueno(t + ((dura - 0.8) * k) / Math.max(1, cuantas - 1), 0.38); },
    ronda: TIPOS.rio.ronda,
    golpe: (t) => { [0, 1, 2, 3].forEach((i) => arpa(t + i * 0.06, CIELOS[0][i] * 4, 0.1)); soplo(t, 800, 0.8, 0.12, 0.02, 0.6); },
  };
  // Ritmo de audífonos: bombo, tarola, platillo, bajo y un teclado suave. Cada compás llega del motor, en sincronía.
  const bombo = (t, v) => { tono(t, 150, 44, v, 0.003, 0.34); soplo(t, 2200, 0.8, v * 0.12, 0.001, 0.02); };
  const palma = (t, v) => { [0, 0.012, 0.026].forEach((x) => soplo(t + x, 1700, 1.1, v, 0.001, 0.05)); soplo(t + 0.03, 1500, 0.8, v * 0.8, 0.002, 0.16); };
  const platillo = (t, v, largo = 0.035) => soplo(t, 8200, 1.6, v, 0.001, largo);
  const bajo = (t, hz, dura, v) => { tono(t, hz, hz * 0.995, v, 0.008, dura); tono(t, hz * 2, hz * 2, v * 0.35, 0.006, dura * 0.7); tono(t, hz * 3, hz * 3, v * 0.12, 0.004, dura * 0.3); };
  const ACORDES = [[220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 392], [164.8, 207.7, 246.9, 293.7]], BAJOS = [55, 43.65, 49, 41.2];
  TIPOS.chicle = {
    inicio: () => fondo(300, 0.03, 0.2),
    paso: () => 5,
    suceso: () => {},
    entrada: (t) => { soplo(t, 900, 0.8, 0.12, 0.9, 0.3); [0, 1, 2, 3].forEach((i) => arpa(t + i * 0.08, ACORDES[0][i] * 2, 0.06)); },
    // La canción completa son seis compases: tres mientras se infla, y tres de fiesta después de que truena.
    compas: (t, dura, n) => {
      const k = n % 6, p = dura / 16, fiesta = k >= 3, acorde = ACORDES[k % 4], raiz = BAJOS[k % 4];
      for (const i of k === 0 ? [0, 8] : k === 2 ? [0, 6, 8] : fiesta ? [0, 3, 8, 10, 14] : [0, 6, 8]) bombo(t + i * p, fiesta ? 0.85 : 0.6);
      if (k) for (const i of k === 2 ? [4] : [4, 12]) palma(t + i * p, fiesta ? 0.34 : 0.22);
      for (let i = 0; i < (k === 2 ? 12 : 16); i += fiesta ? 1 : 2) platillo(t + i * p + (i % 2 ? p * 0.14 : 0), (i % 4 === 2 ? 0.12 : 0.06) * (fiesta ? 1.25 : 1), i % 8 === 6 ? 0.12 : 0.035);
      for (const [i, m, largo] of fiesta ? [[0, 1, 2.4], [3, 1, 1], [6, 2, 1], [8, 1, 2], [10, 1.5, 1.2], [14, 2, 1.4]] : k === 2 ? [[0, 1, 4], [6, 1, 2]] : [[0, 1, 4], [6, 1, 2], [10, 1.5, 3]]) bajo(t + i * p, raiz * m, p * largo, fiesta ? 0.42 : 0.3);
      for (const i of fiesta ? [0, 3, 6, 11] : [0, 6]) acorde.forEach((hz) => tono(t + i * p, hz, hz, fiesta ? 0.05 : 0.035, 0.008, fiesta ? 0.36 : 0.8, true));
      if (fiesta) [7, 4, 12, 9, 7, 4, 2, 0].forEach((semi, i) => { if ((i + k) % 5 !== 3) arpa(t + i * 2 * p, 440 * 2 ** (semi / 12), 0.055); });
    },
    // Tres soplidos de goma que rechina y sube; al tronar, un chasquido seco y el golpe.
    goma: (t, dura) => {
      [[0.02, 0.13, 95, 150], [0.18, 0.29, 130, 215], [0.335, 0.49, 170, 420]].forEach(([a, b, de, a2], k) => {
        const x = t + a * dura, largo = (b - a) * dura;
        soplo(x, 700 + 250 * k, 1.1, 0.26, largo * 0.6, largo * 0.4);
        tono(x, de, a2, 0.2, largo * 0.8, largo * 0.2, true);
        for (let i = 0; i < 5 + 3 * k; i++) tono(x + largo * Math.random(), de * entre(5, 7), a2 * entre(5, 8), 0.022, 0.03, 0.06);
      });
      const pum = t + 0.5 * dura;
      soplo(pum - 0.5, 2400, 0.7, 0.2, 0.46, 0.04);
      soplo(pum, 3400, 0.5, 1, 0.001, 0.07); soplo(pum, 900, 0.6, 0.8, 0.002, 0.2);
      tono(pum, 620, 90, 0.6, 0.001, 0.14, true); tono(pum, 70, 32, 0.8, 0.004, 0.9, true);
      for (let i = 0; i < 12; i++) burbuja(pum + 0.12 + i * entre(0.05, 0.09));
      platillo(pum, 0.35, 0.9);
    },
    rayos: (t, dura, cuantas = 1) => { for (let k = 0; k < cuantas; k++) { const x = t + ((dura - 0.6) * k) / Math.max(1, cuantas - 1); tono(x, 1800, 160, 0.09, 0.003, 0.28, true); soplo(x, 3000, 0.9, 0.12, 0.002, 0.12); } },
    ronda: TIPOS.rio.ronda,
    golpe: (t) => { burbuja(t); burbuja(t + 0.07); tono(t, 520, 130, 0.35, 0.002, 0.14, true); palma(t, 0.15); },
  };
  // Obras con música propia: encima de ella quedan, más bajos, el ambiente y los momentos de la obra, afinados a su tono.
  const campanitas = (escala) => (t, dura) => { for (let k = 0; k < 16; k++) campana(t + 0.4 + (k / 16) * (dura - 1), escala[Math.round((escala.length - 1) * (0.5 + 0.5 * Math.sin(k * 0.8)))], 0.028); };
  const toque = (escala) => (t) => [0, 1, 2].forEach((k) => campana(t + k * 0.07, escala[k + 1], 0.12 - k * 0.02));
  const LA_MENOR = [440, 523.25, 659.25, 880, 1046.5, 1318.5], RE_MAYOR = [587.33, 739.99, 880, 1174.7, 1480, 1760], MI_MENOR = [493.88, 659.25, 784, 987.77, 1318.5, 1568], DO_MAYOR = [523.25, 659.25, 784, 1046.5, 1318.5, 1568];
  const bajito = (otro, escala, cambios = {}) => ({ entrada: otro.entrada, inicio: () => {}, paso: () => 2, suceso: () => {}, ronda: campanitas(escala), golpe: toque(escala), ...cambios });
  const caen = (escala) => (t, dura, cuantas = 12) => { for (let k = 0; k < Math.min(12, cuantas); k++) { const cae = t + dura * (0.45 + (0.55 * k) / cuantas); campana(cae, escala[(k * 2) % escala.length], 0.06); soplo(cae, 1700, 0.8, 0.05, 0.01, 0.5); } };
  TIPOS.elisa = bajito(TIPOS.noche, LA_MENOR, { inicio: () => fondo(320, 0.07, 0.08), paso: () => entre(1.2, 3), suceso: (t) => grillo(t) });
  TIPOS.danubio = bajito(TIPOS.rio, RE_MAYOR, { inicio: () => fondo(480, 0.08, 0.14), astros: caen(RE_MAYOR) });
  TIPOS.musette = bajito(TIPOS.cafe, LA_MENOR, { inicio: () => fondo(380, 0.06, 0.21), paso: () => entre(0.5, 1.4), suceso: (t) => { voz(t); if (Math.random() < 0.2) copa(t); }, golpe: TIPOS.cafe.golpe });
  TIPOS.sakura = { ...TIPOS.ola, inicio: () => { fondo(360, 0.12, 0.09); fondo(1300, 0.025, 0.13); }, paso: () => entre(3, 5), sube: (t, dura) => { soplo(t + dura * 0.35, 260, 0.8, 0.35, dura * 0.6, 0.5); soplo(t + dura * 0.5, 900, 1.2, 0.12, dura * 0.46, 0.5); } };
  TIPOS.canon = bajito(TIPOS.noche, RE_MAYOR);
  TIPOS.cosmos = bajito(TIPOS.vacio, MI_MENOR, { inicio: () => fondo(140, 0.2, 0.07), rayos: TIPOS.vacio.rayos, portal: (t, dura) => { tono(t, 41, 82, 0.3, 1.7, 0.5, true); soplo(t, 380, 0.8, 0.3, 1.8, 0.5); tono(t + 2, 82, 41, 0.6, 0.01, 1.8, true); soplo(t + 2, 200, 0.5, 0.5, 0.02, 1.6); soplo(t + dura - 1.6, 900, 0.8, 0.2, 1.3, 0.5); }, anillos: (t, dura) => { for (let x = 0; x < dura - 1; x += 1.875) pasa(t + x, 0.12); } });
  TIPOS.nubes = bajito(TIPOS.sueno, DO_MAYOR, { inicio: () => fondo(520, 0.05, 0.08), entrada: (t) => soplo(t, 600, 0.7, 0.2, 1.1, 1.8), nubes: (t) => { soplo(t, 260, 0.6, 0.35, 1.5, 1.8); soplo(t + 0.4, 1100, 0.7, 0.12, 1.2, 1.8); }, planeta: (t) => { tono(t, 65.4, 130.8, 0.25, 1.9, 1.4, true); campanitas(DO_MAYOR)(t + 0.6, 3); }, rayos: (t, dura, cuantas = 1) => { for (let k = 0; k < cuantas; k++) trueno(t + ((dura - 0.8) * k) / Math.max(1, cuantas - 1), 0.2); } });
  // Estreno de cine: obturadores que caen en el compás, telón que corre, aplausos y un beso que truena.
  const flash = (t, v) => { soplo(t, 5200, 1.4, 0.3 * v, 0.001, 0.025); soplo(t + 0.055, 3300, 1.6, 0.24 * v, 0.001, 0.03); tono(t + 0.03, 2600, 7200, 0.012 * v, 0.1, 0.5); };
  const aplausos = (t, dura, v) => { for (let i = 0; i < dura * 38; i++) { const x = Math.random(); soplo(t + x * dura, entre(900, 2300), 1.3, v * entre(0.3, 1) * Math.sin(Math.PI * Math.min(1, x + 0.08)), 0.001, 0.035); } };
  TIPOS.estreno = bajito(TIPOS.magia, DO_MAYOR, {
    entrada: (t) => soplo(t, 700, 0.6, 0.16, 0.7, 0.5),
    telon: (t, dura) => { soplo(t, 520, 0.7, 0.2, dura * 0.5, dura * 0.5); soplo(t + 0.1, 2600, 0.8, 0.05, dura * 0.4, dura * 0.4); for (let i = 0; i < 14; i++) tono(t + i * 0.12, 2100 + 90 * i, 2000 + 90 * i, 0.008, 0.002, 0.05); aplausos(t + 0.3, 2, 0.1); },
    // Pasa el metro por debajo y el aire sube a ráfagas.
    rejilla: (t, dura) => { tono(t, 38, 46, 0.35, 1.2, 2.6, true); soplo(t, 130, 0.7, 0.5, 1.3, 2.4); for (let x = 0; x < dura - 1.5; x += 3.75) { soplo(t + x, 520, 0.8, 0.26, 1.1, 1.7); soplo(t + x + 0.3, 1700, 1.1, 0.08, 1, 1.4); } },
    seda: (t, dura) => { for (let x = 0; x < dura - 1; x += 0.9) soplo(t + x, entre(1800, 3000), 1.4, 0.05, 0.35, 0.5); },
    camaras: (t, dura) => { for (let x = 0, k = 0; x < dura - 0.4; x += 0.625, k++) flash(t + x, k % 8 === 7 ? 1 : 0.55); },
    diamantes: (t, dura) => { for (let i = 0; i < 18; i++) campana(t + 0.1 + i * 0.09, DO_MAYOR[i % 6] * (i % 4 > 1 ? 2 : 1), 0.022); campanitas(DO_MAYOR)(t + 1.8, dura - 2); },
    beso: (t, dura) => {
      const pum = t + 0.36 * dura;
      tono(t, 330, 660, 0.05, 0.25, 0.3, true);
      soplo(pum - 0.26, 1500, 2.5, 0.14, 0.2, 0.05); tono(pum - 0.2, 240, 520, 0.16, 0.17, 0.03); // se frunce
      soplo(pum, 2400, 1, 0.55, 0.001, 0.05); tono(pum, 900, 260, 0.3, 0.001, 0.12, true); tono(pum + 0.02, 420, 190, 0.14, 0.03, 0.3, true);
      for (let i = 0; i < 10; i++) campana(pum + 0.12 + i * 0.07, DO_MAYOR[i % 6] * 2, 0.03);
      aplausos(pum + 0.3, 1.8, 0.09);
    },
    golpe: (t) => { flash(t, 1.3); toque(DO_MAYOR)(t + 0.06); },
  });
  // Relojería: la música va en musica.js; aquí, el golpe de lata, las monedas que tintinean y el vidrio.
  const tintineo = (t, v) => { const hz = entre(2300, 3900); tono(t, hz, hz, v, 0.001, 0.32); tono(t, hz * 1.52, hz * 1.52, v * 0.5, 0.001, 0.2); tono(t, hz * 2.31, hz * 2.31, v * 0.3, 0.001, 0.1); };
  TIPOS.juego = bajito(TIPOS.magia, DO_MAYOR, {
    entrada: (t) => { for (let i = 0; i < 9; i++) soplo(t + i * 0.085, 2600 + 120 * i, 3, 0.16, 0.001, 0.025); tono(t + 0.8, 180, 90, 0.2, 0.003, 0.2, true); },
    engranes: (t, dura) => { for (let x = 0, k = 0; x < dura - 0.4; x += 0.625, k++) { soplo(t + x, k % 2 ? 1900 : 2700, 4, 0.1, 0.001, 0.03); tono(t + x, k % 2 ? 620 : 840, k % 2 ? 600 : 820, 0.03, 0.001, 0.05); } },
    bloque: (t, _, k) => {
      const fuerte = k === 3, v = fuerte ? 1 : 0.7;
      tono(t, 210, 62, 0.62 * v, 0.002, fuerte ? 0.7 : 0.22, true); soplo(t, 900, 1.4, 0.4 * v, 0.001, 0.07);
      [431, 677, 1093].forEach((hz) => tono(t, hz, hz * 0.99, 0.085 * v, 0.001, fuerte ? 0.6 : 0.28));
      for (let i = 0; i < (fuerte ? 26 : 8); i++) tintineo(t + 0.08 + entre(0, fuerte ? 1.7 : 0.7), entre(0.012, 0.035));
    },
    vidrios: (t, dura) => {
      soplo(t, 5200, 0.8, 0.38, 0.001, 0.3); soplo(t + 0.03, 7600, 1.2, 0.22, 0.002, 0.6);
      for (let i = 0; i < 22; i++) tintineo(t + 0.9 * Math.random() ** 2, entre(0.01, 0.03));
      for (let i = 0; i < 14; i++) tintineo(t + dura * entre(0.75, 0.97), entre(0.008, 0.02)); // vuelven a su lugar
    },
    golpe: (t) => { tono(t, 520, 300, 0.12, 0.002, 0.12); for (let i = 0; i < 6; i++) tintineo(t + i * 0.05, 0.04); },
  });
  // Barrio: la música va en musica.js; aquí, la bolita de la lata, el aerosol, la pintura que revienta y el neón.
  const sonaja = (t, veces) => { for (let i = 0; i < veces; i++) { const x = t + i * 0.085 + entre(0, 0.015); tono(x, entre(2300, 2900), 2100, 0.05, 0.001, 0.035); soplo(x, 3600, 3, 0.12, 0.001, 0.02); } };
  const aerosol = (t, dura, v = 1) => { soplo(t, 6200, 0.7, 0.13 * v, 0.03, dura); soplo(t, 3400, 1.1, 0.06 * v, 0.02, dura * 0.8); };
  TIPOS.grafiti = bajito(TIPOS.magia, DO_MAYOR, {
    entrada: (t) => { sonaja(t, 7); aerosol(t + 0.75, 0.7); },
    latas: (t, dura) => { sonaja(t + 0.8, 15); for (let x = 2.6; x < dura - 0.8; x += 1.65) aerosol(t + x, entre(0.5, 0.9), 0.8); },
    manchas: (t, _, k) => {
      const v = k === 3 ? 1 : 0.65;
      tono(t, 170, 48, 0.6 * v, 0.002, k === 3 ? 0.8 : 0.25, true); soplo(t, 700, 0.9, 0.5 * v, 0.002, 0.13); soplo(t + 0.03, 2100, 1.2, 0.25 * v, 0.004, 0.2);
      for (let i = 0; i < (k === 3 ? 16 : 6); i++) { const x = t + 0.12 + entre(0, 0.8), f = entre(500, 1100); tono(x, f, f * 1.7, 0.04 * v, 0.003, 0.05); }
    },
    neones: (t) => { for (let k = 0; k < 6; k++) { const x = t + 0.38 * k; for (let i = 0; i < 4; i++) soplo(x + 0.2 + i * 0.13 + entre(0, 0.05), 4200, 4, 0.10, 0.001, 0.03); tono(x + 0.3, 120, 120, 0.035, 0.02, 0.9); tono(x + 0.3, 240, 240, 0.018, 0.02, 0.9); } },
    golpe: (t) => { aerosol(t, 0.35); tono(t, 420, 160, 0.14, 0.002, 0.12); },
  });
  // Lujo: la música va en musica.js; aquí, la caja registradora, el corcho, la espuma, los lingotes y la corona.
  const registradora = (t, v) => { soplo(t, 1900, 3, 0.3 * v, 0.001, 0.03); soplo(t + 0.07, 900, 2, 0.3 * v, 0.001, 0.06); for (const f of [2093, 2637, 4186]) tono(t + 0.12, f, f, 0.075 * v, 0.001, 0.75); };
  TIPOS.lujo = bajito(TIPOS.magia, DO_MAYOR, {
    entrada: (t) => registradora(t + 0.2, 1),
    ojos: (t, _, k) => { const v = k === 3 ? 1 : 0.7; tono(t, 240, 980, 0.14 * v, 0.004, 0.22); registradora(t + 0.05, v); for (let i = 0; i < (k === 3 ? 26 : 9); i++) tintineo(t + 0.25 + entre(0, k === 3 ? 1.8 : 0.8), entre(0.012, 0.03)); },
    champana: (t, _, k) => { if (k === 0 || k === 3) { tono(t, 620, 110, 0.6, 0.001, 0.11, true); soplo(t, 1300, 1.2, 0.5, 0.001, 0.05); } soplo(t + 0.03, 5200, 0.6, k === 3 ? 0.26 : 0.16, 0.02, k === 3 ? 1.9 : 0.7); for (let i = 0; i < 12; i++) { const f = entre(1500, 3600); tono(t + entre(0.2, 1.4), f, f * 1.4, 0.012, 0.002, 0.03); } },
    lingotes: (t) => { for (let i = 0; i < 15; i++) { const x = t + 0.42 + i * 0.3125; tono(x, 170, 90, 0.16, 0.001, 0.07, true); [1180, 1777, 2930].forEach((f, j) => tono(x, f * (1 + 0.02 * (i % 4)), f, 0.035 / (j + 1), 0.001, 0.34)); } },
    coronaoro: (t) => { for (let i = 0; i < 5; i++) tintineo(t + 0.42 + i * 0.05, 0.03); },
    golpe: (t) => registradora(t, 0.9),
  });
  // Tinta: la música va en musica.js; aquí, el papel que se abre, los farolillos que prenden y el dragón.
  TIPOS.tinta = bajito(TIPOS.magia, DO_MAYOR, {
    sombrilla: (t) => { for (let i = 0; i < 9; i++) soplo(t + 0.4 + i * 0.05, 1500 + i * 130, 2, 0.05 + i * 0.012, 0.002, 0.04); soplo(t + 0.9, 420, 0.7, 0.5, 0.01, 0.35); tono(t + 0.9, 130, 60, 0.25, 0.003, 0.3, true); },
    faroles: (t) => { for (let i = 0; i < 9; i++) { soplo(t + 1.6 + i * 0.32, 2400, 1.2, 0.07, 0.01, 0.16); tono(t + 1.6 + i * 0.32, 180, 90, 0.05, 0.003, 0.1, true); } },
    dragon: (t, _, k) => {
      if (_ !== 1) return;
      if (k < 3) { soplo(t, 300 + k * 90, 0.8, 0.3, 0.25, 0.7); tono(t, 62, 48, 0.2, 0.1, 0.6, true); return; }
      // Rugido: tres voces graves desafinadas, aire que raspa y un golpe al arranque.
      tono(t, 105, 34, 0.6, 0.004, 0.9, true); for (const f of [74, 79, 111]) tono(t, f * 1.5, f * 0.62, 0.22, 0.09, 1.7, true); for (let i = 0; i < 22; i++) soplo(t + i * 0.062, entre(240, 520), 1.6, 0.24 * (1 - i / 26), 0.004, 0.07);
      soplo(t, 700, 0.5, 0.5, 0.12, 1.7); for (let i = 0; i < 14; i++) soplo(t + 0.3 + entre(0, 1.8), entre(1400, 3600), 3, 0.06, 0.002, 0.03);
    },
    golpe: (t) => { tono(t, 150, 55, 0.4, 0.003, 0.5, true); soplo(t, 600, 0.8, 0.2, 0.003, 0.3); },
  });
  // Filo: aire que se corta, acero que canta y, en el tajo fuerte, un silencio de golpe y el estallido.
  TIPOS.filo = bajito(TIPOS.magia, DO_MAYOR, {
    solrojo: (t) => { soplo(t, 180, 0.6, 0.35, 0.6, 1.2); tono(t, 48, 72, 0.25, 0.5, 1.4, true); },
    estrellas4: (t) => { for (let i = 0; i < 7; i++) { soplo(t + 0.2 + i * 0.18, 5200, 4, 0.05, 0.02, 0.10); tono(t + 0.3 + i * 0.18, 3100 + i * 160, 3000, 0.02, 0.002, 0.25); } },
    katana: (t, _, k) => {
      if (_ !== 1) return; const f = k === 3 ? 1.5 : 1;
      for (let i = 0; i < 8; i++) soplo(Math.max(t - 0.02, t + i * 0.016), 900 + i * 620, 1.8, 0.20 * f, 0.004, 0.05); for (const h of [2637, 3951, 5274, 7040]) tono(t + 0.05, h, h * 0.995, 0.035 * f, 0.002, 0.9 * f);
      if (k === 3) { tono(t, 120, 30, 0.75, 0.003, 1.3, true); soplo(t, 340, 0.5, 0.55, 0.003, 1.1); for (let i = 0; i < 12; i++) soplo(t + 0.15 + entre(0, 1.2), entre(2200, 6000), 5, 0.05, 0.002, 0.04); }
    },
    golpe: (t) => { tono(t, 3520, 3490, 0.05, 0.002, 0.6); soplo(t, 3200, 1.4, 0.2, 0.004, 0.12); },
  });
  // Baño: agua que burbujea, pompas que truenan y patitos que rechinan; el fuerte es un chapuzón.
  const cuac = (t, f = 1, v = 0.10) => { tono(t, 620 * f, 1050 * f, v, 0.03, 0.06, true); tono(t + 0.09, 980 * f, 560 * f, v * 0.8, 0.02, 0.09, true); };
  TIPOS.bano = bajito(TIPOS.magia, DO_MAYOR, {
    inicio: () => { fondo(520, 0.025, 0.05); },
    suceso: burbuja,
    desborde: (t) => { soplo(t, 900, 0.6, 0.20, 1.4, 1.6); for (let i = 0; i < 16; i++) burbuja(t + entre(0.2, 3)); },
    aroshumo: (t) => { for (let i = 0; i < 3; i++) soplo(t + 1.2 + 1.25 * i, 1300, 0.8, 0.07, 0.10, 0.28); },
    patitos: (t, _, k) => {
      if (_ !== 1) return; soplo(t, 1500, 0.6, k === 3 ? 0.42 : 0.18, 0.005, k === 3 ? 0.9 : 0.35); for (let i = 0; i < (k === 3 ? 16 : 6); i++) burbuja(t + 0.05 + i * entre(0.04, 0.08)); cuac(t + 0.10, 1 + 0.12 * k); if (k === 3) { tono(t, 130, 42, 0.45, 0.003, 0.5, true); cuac(t + 0.5, 1.3, 0.13); cuac(t + 0.75, 1.45, 0.09); }
    },
    golpe: (t) => { cuac(t); burbuja(t + 0.08); burbuja(t + 0.15); },
  });
  // Ambición: moneda que tintinea al salir volando, cohetes que silban y truenan arriba, y tierra que se abre con la huerta.
  const tin = (t, f = 1, v = 0.07) => { for (const h of [2093, 3322, 5274]) tono(t, h * f, h * f * 0.997, v * (2093 / h), 0.002, 0.7); };
  const silba = (t, v = 0.05) => { tono(t, 520, 2300, v, 0.25, 1.25, true); soplo(t, 700, 0.6, v * 4, 0.05, 1.4); const x = t + 1.55; tono(x, 170, 52, v * 5, 0.003, 0.4, true); soplo(x, 1500, 0.5, v * 5, 0.003, 0.5); for (let i = 0; i < 14; i++) soplo(x + entre(0.1, 1), entre(3000, 7000), 4, v * 0.8, 0.002, 0.03); };
  TIPOS.ambicion = bajito(TIPOS.magia, DO_MAYOR, {
    inicio: () => {},
    volado: (t, _, k) => { if (_ !== 1) return; tin(t, 1 + 0.06 * k, k === 3 ? 0.1 : 0.07); if (k === 3) { tono(t, 110, 36, 0.6, 0.003, 1.1, true); soplo(t, 420, 0.5, 0.35, 0.003, 0.9); for (let i = 0; i < 18; i++) tin(t + 0.3 + entre(0, 1.6), entre(0.8, 1.4), 0.022); } else tin(t + 1.12, 0.94, 0.05); },
    zanahorias: (t, _, k) => { if (_ !== 1) return; for (let i = 0; i < (k === 3 ? 5 : 2); i++) silba(t + 0.16 * i, k === 3 ? 0.04 : 0.045); },
    huerta: (t) => { for (let i = 0; i < 7; i++) { tono(t + 0.4 + 0.11 * i, 150 + 30 * i, 330 + 50 * i, 0.09, 0.01, 0.09, true); soplo(t + 0.4 + 0.11 * i, 700, 1, 0.07, 0.003, 0.05); } },
    golpe: (t) => { tin(t); silba(t, 0.03); },
  });
  // Cielo: viento alto, un coro de aire, aves que despegan y el trueno de luz en cada golpe.
  TIPOS.cielo = bajito(TIPOS.magia, DO_MAYOR, {
    inicio: () => { fondo(420, 0.07, 0.09); fondo(1500, 0.015, 0.05); },
    portalcielo: (t) => { soplo(t, 240, 0.6, 0.35, 1.8, 1.8); soplo(t + 0.5, 1100, 0.7, 0.10, 1.6, 1.6); tono(t, 36.7, 73.4, 0.22, 2, 1.6, true); },
    bandada: (t) => { for (let i = 0; i < 34; i++) { const x = t + 0.7 + entre(0, 3.2); soplo(x, entre(900, 1700), 1.5, 0.06, 0.012, 0.05); } for (let i = 0; i < 9; i++) { const x = t + 1.2 + entre(0, 6), f = entre(2300, 3100); tono(x, f, f * 0.82, 0.018, 0.02, 0.18, true); } },
    islas: (t) => { soplo(t + 0.5, 130, 0.7, 0.40, 1.2, 1.6); for (let i = 0; i < 8; i++) soplo(t + 0.8 + entre(0, 2.4), entre(400, 900), 2, 0.07, 0.003, 0.09); },
    columna: (t, _, k) => {
      if (_ !== 1) return; const f = k === 3 ? 1.6 : 0.8;
      tono(t, 110, 36.7, 0.42 * f, 0.004, k === 3 ? 2.2 : 0.8, true); soplo(t, 520, 0.6, 0.30 * f, 0.006, k === 3 ? 2 : 0.6); soplo(t, 3800, 0.7, 0.07 * f, 0.01, k === 3 ? 1.8 : 0.5); for (const h of [1174.66, 1760, 2349.3]) tono(t + 0.03, h, h, 0.022 * f, 0.01, 1.2 * f, true);
      if (k === 2) soplo(t + 0.75, 900, 0.8, 0.26, 1.7, 0.05);
    },
    golpe: (t) => { tono(t, 98, 49, 0.35, 0.004, 0.7, true); [587.33, 880, 1174.66].forEach((h, i) => tono(t + 0.05 * i, h, h, 0.05, 0.004, 0.9, true)); },
  });
  // Destino: lo que suena cuando la Geisha y el guerrero se ven juntos.
  // Premio mayor: la palanca truena, los rodillos se clavan con campana y al final cae el dinero.
  TIPOS.fortuna = bajito(TIPOS.magia, DO_MAYOR, { golpe: (t, _, k) => { tin(t, 1.12); tono(t, 90, 44, 0.35, 0.003, 0.5, true); if (k === 3) for (let i = 0; i < 34; i++) tin(t + entre(0, 2.6), entre(0.8, 1.5), 0.024); } });
  TIPOS.destino = bajito(TIPOS.magia, DO_MAYOR, { golpe: (t) => { tono(t, 70, 38, 0.4, 0.003, 0.9, true); soplo(t, 900, 0.7, 0.16, 0.004, 0.5); } });
  // Abismo: la música va en musica.js; aquí, el rugido del agujero, el paso del cometa y el estallido.
  const bip = (t, f, v, largo = 0.09) => tono(t, f, f, v, 0.003, largo);
  TIPOS.abismo = bajito(TIPOS.magia, DO_MAYOR, {
    inicio: () => fondo(90, 0.15, 0.05),
    agujero: (t, _, k) => {
      if (_ !== 1) { tono(t, 28, 52, 0.42, 2.2, 1.6, true); soplo(t, 150, 0.6, 0.35, 2, 1.6); return; }
      if (k < 3) { tono(t, 95, 36, 0.4, 0.004, 0.9, true); soplo(t, 380, 0.7, 0.3, 0.004, 0.6); if (k === 2) { soplo(t + 0.4, 700, 0.9, 0.34, 1.95, 0.06); tono(t + 0.4, 60, 340, 0.16, 1.95, 0.05); } }
      else { tono(t, 82, 24, 0.8, 0.004, 2.8, true); soplo(t, 190, 0.5, 0.95, 0.008, 2.8); soplo(t, 2200, 0.5, 0.34, 0.004, 1.3); for (let i = 0; i < 12; i++) soplo(t + 0.15 + entre(0, 1.6), entre(500, 1600), 2.5, 0.12, 0.002, entre(0.05, 0.16)); }
    },
    cometa: (t) => { soplo(t + 0.4, 620, 0.8, 0.5, 1.4, 1.5); soplo(t + 0.7, 2600, 0.7, 0.2, 1.1, 1.0); tono(t + 0.3, 210, 82, 0.16, 1.3, 1.5, true); },
    escombros: (t) => { for (let i = 0; i < 6; i++) { const x = t + entre(0.6, 5); tono(x, entre(110, 190), 70, 0.08, 0.002, 0.12, true); soplo(x, entre(500, 900), 2, 0.07, 0.002, 0.08); } },
    mira: (t) => { bip(t + 0.9, 1244, 0.03, 0.05); for (let i = 0; i < 8; i++) bip(t + 3.4 + i * 0.156, 1864, 0.024, 0.04); },
    golpe: (t) => { tono(t, 110, 40, 0.4, 0.003, 0.6, true); soplo(t, 500, 0.8, 0.25, 0.003, 0.4); },
  });
  // Bolsa: la música va en musica.js; aquí, la bóveda que se abre, las monedas que se derraman y la campana de la bolsa.
  const fierro = (t, v) => { tono(t, 150, 55, 0.4 * v, 0.002, 0.28, true); [412, 688, 1130].forEach((f, j) => tono(t, f, f * 0.99, (0.09 * v) / (j + 1), 0.001, 0.5)); soplo(t, 700, 1.4, 0.35 * v, 0.001, 0.07); };
  const campanazo = (t, v) => [830, 1245, 2075, 2905].forEach((f, j) => tono(t, f, f, (0.12 * v) / (j + 1), 0.001, 0.9 - 0.12 * j, j === 0));
  TIPOS.bolsa = bajito(TIPOS.magia, DO_MAYOR, {
    boveda: (t, dura) => {
      for (let i = 0; i < 12; i++) soplo(t + 0.25 + 0.075 * i, i % 2 ? 2600 : 3300, 5, 0.2, 0.001, 0.02);
      fierro(t + 1.15, 0.9); soplo(t + 1.4, 260, 0.9, 0.3, 0.3, 1.1); tono(t + 1.4, 70, 96, 0.1, 0.3, 1.1);
      fierro(t + dura - 0.72, 0.7); fierro(t + dura - 0.38, 1);
    },
    tesoro: (t, _, k) => {
      // Sin número es el derrame del principio; con número, el salto de cada golpe.
      const cae = k === undefined || k > 3 || _ !== 1, cuantas = cae ? 46 : k === 3 ? 34 : 9, largo = cae ? 3.1 : k === 3 ? 1.9 : 0.7;
      for (let i = 0; i < cuantas; i++) tintineo(t + (cae ? 2 : 0.05) + largo * Math.random() ** 0.9, entre(0.010, 0.028));
    },
    velas: (t, _, k) => { if (_ === 1 && k === 3) for (let i = 0; i < 6; i++) campanazo(t + 0.13 * i, 1 - 0.1 * i); else if (_ === 1) tono(t, 420, 900, 0.05, 0.01, 0.16); },
    golpe: (t) => { for (let i = 0; i < 6; i++) tintineo(t + 0.03 * i, 0.03); },
  });
  // Cantina: la música va en musica.js; aquí, el hielo, el chorro, los barriles, las letras de metal y la flama.
  const hielo = (t, v = 1) => { [2350, 3520, 5100].forEach((f, j) => tono(t, f * entre(0.95, 1.06), f, (0.05 * v) / (j + 1), 0.001, 0.22)); };
  TIPOS.cantina = bajito(TIPOS.magia, DO_MAYOR, {
    entrada: (t) => { hielo(t + 0.15, 0.8); hielo(t + 0.3, 0.6); },
    letras: (t, _, k) => { for (let i = 0; i < Math.min(12, k || 1); i++) { const x = t + 0.55 + i * 0.08; tono(x, 700 + 60 * i, 690 + 60 * i, 0.035, 0.002, 0.4); } },
    servida: (t) => {
      for (let i = 0; i < 3; i++) { hielo(t + 1.15 + 0.32 * i, 1.1); tono(t + 1.16 + 0.32 * i, 300, 180, 0.08, 0.001, 0.05); }
      // El vaso suena más agudo conforme se llena.
      for (const [de, a, f0, f1] of [[2.0, 4.2, 420, 760], [6.2, 9.3, 700, 1250]]) { soplo(t + de, 1500, 0.8, 0.07, 0.15, a - de); for (let x = de; x < a; x += 0.075) { const f = f0 + ((f1 - f0) * (x - de)) / (a - de) + entre(-70, 70); tono(t + x, f, f * 1.35, 0.035, 0.004, 0.05); } }
    },
    barriles: (t) => { for (let i = 0; i < 2; i++) for (let k = 0; k < 9; k++) tono(t + 0.5 * i + 0.13 * k, 95, 70, 0.10, 0.01, 0.1); for (const [x, v] of [[1.4, 0.3], [1.9, 0.3], [2.44, 0.5]]) { tono(t + x, 130, 62, v, 0.002, 0.22, true); soplo(t + x, 480, 2, 0.25 * v, 0.001, 0.08); } },
    llamarada: (t, _, k) => { const v = k === 3 ? 1 : 0.5; soplo(t, 420, 0.6, 0.55 * v, 0.06, k === 3 ? 2.4 : 0.7); soplo(t, 1400, 0.7, 0.16 * v, 0.05, k === 3 ? 1.8 : 0.5); if (k === 3) tono(t, 90, 38, 0.5, 0.01, 1.1, true); for (let i = 0; i < (k === 3 ? 22 : 6); i++) soplo(t + 0.2 + entre(0, k === 3 ? 2.6 : 0.7), entre(2200, 5200), 3, 0.09, 0.001, 0.02); hielo(t + 0.04, v); },
    golpe: (t) => { hielo(t, 1.2); hielo(t + 0.07, 0.8); },
  });
  const musica = CON_MUSICA.includes(tipo) && !soloEntrada && !sinMusica ? crearMusica(ctx, salida, tipo) : null;
  let finCompas = 0; // hasta dónde llega el último compás pedido
  const sonido = TIPOS[tipo];
  if (!soloEntrada) sonido.inicio();
  let siguiente = null, cuenta = 0;

  return {
    entrada: (t) => { musica?.callar(ctx.currentTime); finCompas = 0; sonido.entrada(t); },
    // Un momento fuerte del cuadro: cuándo ocurre, cuánto dura y cuántas figuras lo hacen.
    momento(nombre, t, dura, cuantas) {
      if (soloEntrada) return;
      if (nombre === "compas") {
        if (musica) return musica.tramo(t, cuantas);
        // Varios cuadros juntos piden cada uno el suyo: solo se toca el primero.
        if (sinMusica || t < finCompas - 0.5) return;
        finCompas = t + dura;
      }
      sonido[nombre]?.(t, dura, cuantas);
    },
    golpe(t) { if (sonido.golpe) return sonido.golpe(t); const i = Math.floor(entre(2, 6)); [0, 1, 2].forEach((k) => campana(t + k * 0.07, ESCALA[i + k] * 1.5 ** (k % 2), 0.13 - k * 0.03)); },
    programar(desde, hasta) {
      if (soloEntrada) return;
      // Tras una pausa larga no se recuperan los sucesos perdidos: sonarían todos juntos.
      if (siguiente === null || siguiente < desde) siguiente = desde;
      for (; siguiente < hasta; siguiente += sonido.paso()) sonido.suceso(siguiente, cuenta++);
    },
    parar() {
      const t = ctx.currentTime;
      salida.gain.setTargetAtTime(0, t, 0.06);
      for (const nodo of continuos) nodo.stop(t + 0.5);
      setTimeout(() => salida.disconnect(), 700);
    },
  };
}

// Reproductor en vivo. Nace apagado: el navegador solo deja sonar después de un toque de la persona.
export function crearSonido() {
  let video = null, grabacion = null;
  let ctx, maestro, tope, actual, tipo = "ninguno", volumen = 0.5, encendido = false, andando = true, escondido = false;

  const acomodar = () => {
    // El video suena por su cuenta: pasarlo por Web Audio lo deja mudo o detenido en algunos iPhone.
    if (video) { video.muted = !encendido || tipo === "ninguno"; video.volume = volumen; }
    if (!ctx) return;
    maestro.gain.setTargetAtTime(volumen, ctx.currentTime, 0.05);
    const toca = encendido && andando && !escondido;
    if (toca) ctx.resume().catch(() => {}); else ctx.suspend().catch(() => {});
  };
  const cambiar = () => {
    actual?.parar();
    actual = ctx && encendido && tipo !== "ninguno" ? montarSonido(ctx, maestro, tipo, { soloEntrada: Boolean(video) }) : null;
  };
  setInterval(() => { if (actual && ctx.state === "running") actual.programar(ctx.currentTime + 0.05, ctx.currentTime + 0.6); }, 200);

  return {
    encender(si) {
      if (si === encendido) return;
      encendido = si;
      if (si && !ctx) {
        ctx = new (window.AudioContext ?? window.webkitAudioContext)();
        maestro = ctx.createGain();
        // Evita que truene cuando coinciden muchos sucesos.
        tope = ctx.createDynamicsCompressor();
        maestro.connect(tope).connect(ctx.destination);
      }
      cambiar();
      acomodar();
    },
    setAnimacion(animacion) {
      const otro = animacion.sonido !== tipo;
      tipo = animacion.sonido;
      volumen = animacion.volumen / 100;
      if (otro) cambiar();
      acomodar();
    },
    // Video con su propio sonido; null cuando la obra se ve desde su imagen.
    setVideo(elemento) {
      if (elemento === video) return;
      if (video) video.muted = true;
      video = elemento;
      cambiar();
      acomodar();
    },
    entrada() { if (actual) actual.entrada(ctx.currentTime + 0.05); },
    momento(nombre, faltan, dura, cuantas) { if (actual && ctx.state === "running") actual.momento(nombre, ctx.currentTime + 0.02 + faltan, dura, cuantas); },
    golpe() { if (actual) actual.golpe(ctx.currentTime + 0.01); },
    andar(si) { andando = si; acomodar(); },
    esconder(si) { escondido = si; acomodar(); },
    // Pista para grabar el video; null si el sonido está apagado.
    async pista() {
      if (!actual) return null;
      const salida = ctx.createMediaStreamDestination();
      tope.connect(salida);
      grabacion = null;
      // Un video sin pista de audio no se puede leer; se graba con lo demás.
      if (video) grabacion = await fetch(video.src).then((r) => r.arrayBuffer()).then((datos) => ctx.decodeAudioData(datos)).then((pista) => ({ pista, salida }), () => null);
      return salida.stream.getAudioTracks()[0];
    },
    // Al empezar a grabar: la pista del video corre junto con la imagen.
    arrancarPista() {
      if (!grabacion) return;
      const fuente = ctx.createBufferSource(), nivel = ctx.createGain();
      fuente.buffer = grabacion.pista;
      nivel.gain.value = volumen;
      fuente.connect(nivel).connect(grabacion.salida);
      fuente.start();
      grabacion = null;
    },
  };
}
