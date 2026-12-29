// Sonidos de los cuadros, hechos solo con código (Web Audio): sin archivos ni licencias de terceros.
// Un sonido es un fondo continuo más sucesos sueltos que se programan por tramos. Así el mismo código
// suena en vivo o se graba en un OfflineAudioContext, y se puede llevar al AR.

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
export function montarSonido(ctx, destino, tipo, { soloEntrada = false } = {}) {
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
  const sonido = TIPOS[tipo];
  if (!soloEntrada) sonido.inicio();
  let siguiente = null, cuenta = 0;

  return {
    entrada: (t) => sonido.entrada(t),
    golpe(t) { const i = Math.floor(entre(2, 6)); [0, 1, 2].forEach((k) => campana(t + k * 0.07, ESCALA[i + k] * 1.5 ** (k % 2), 0.13 - k * 0.03)); },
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
