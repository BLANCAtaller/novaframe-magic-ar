// La música de cada cuadro, tocada por código: instrumentos calculados aquí mismo y partituras escritas como texto.
// Las piezas clásicas son de dominio público (Beethoven, Strauss, Pachelbel y una canción tradicional japonesa);
// las demás se compusieron para la obra. Cada una dura lo que un ciclo (15 s) y se une consigo misma sin corte.

export const TRAMO = 2.5; // segundos de música que el motor pide cada vez
const CICLO = 15;

const PASOS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => { const [, l, s, o] = /^([A-G])([#b]?)(-?\d)$/.exec(n); return 12 * (Number(o) + 1) + PASOS[l] + (s === "#" ? 1 : s === "b" ? -1 : 0); };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// "E5 D#5:2 . A3+C4" son notas seguidas; `:2` dura dos pasos, `.` calla uno y `+` junta un acorde.
function voz(notas, instrumento, volumen, paso, texto, { desde = 0, largo = 0.95 } = {}) {
  let t = desde;
  for (const pieza of texto.trim().split(/\s+/)) {
    if (pieza === "|") continue;
    const [nombres, cuanto = "1"] = pieza.split(":"), dura = Number(cuanto) * paso;
    if (nombres !== ".") for (const n of nombres.split("+")) notas.push([instrumento, t, midi(n), dura * largo, volumen]);
    t += dura;
  }
}
const golpes = (notas, instrumento, volumen, paso, texto, vueltas = 1) => {
  const fila = texto.replace(/[\s|]/g, "");
  for (let v = 0; v < vueltas; v++) [...fila].forEach((g, i) => { if (g !== ".") notas.push([instrumento, (v * fila.length + i) * paso, 60, 0.2, volumen * (g === "X" ? 1 : 0.55)]); });
};

const PARTITURAS = {
  // Beethoven, Para Elisa (1810): piano, con cuerdas que entran en la segunda vuelta.
  elisa: (n) => {
    const p = CICLO / 78, frase = "E5 D#5 E5 B4 D5 C5 | A4:3 C4 E4 A4 | B4:3 E4 G#4 B4 |";
    voz(n, "piano", 0.34, p, `${frase} C5:3 E4 E5 D#5 | ${frase.replace("E4 G#4 B4 |", "E4 C5 B4 |")} A4:3 B4 C5 D5 | E5:3 G4 F5 E5 | D5:3 F4 E5 D5 | C5:3 E4 D5 C5 | B4:2 E4 E5:2 E4 | E5 E6:2 D#5 E5 D#5`, { largo: 1.6 });
    const am = "A2 E3 A3 .:3 |", mi = "E2 E3 G#3 .:3 |";
    voz(n, "piano", 0.24, p, `.:6 | ${am} ${mi} ${am} .:6 | ${am} ${mi} ${am} C3 G3 C4 .:3 | G2 G3 B3 .:3 | A2 E3 A3 .:3 | E2 E3 E4 .:3 | .:6`, { largo: 2.6 });
    voz(n, "cuerdas", 0.045, p, "A3+E4:12 | G#3+E4:6 | A3+E4:12 | A3+E4:6 | G#3+D4:6 | A3+C4:6 | G3+C4+E4:6 | G3+B3+D4:6 | A3+C4+E4:6 | G#3+B3+E4:12");
    voz(n, "celesta", 0.07, p, ".:36 | .:12 | C6:3 G6:3 | B5:3 D6:3 | A5:3 E6:3 | G#5:3 B5:3 | E6 . E7 . . .");
  },
  // Johann Strauss, El Danubio azul (1866): las cuerdas cantan y contestan la flauta y la campanita.
  danubio: (n) => {
    const p = CICLO / 48;
    const canta = "D4 F#4 A4 | A4:2 . | .:3 | .:2 D4 | D4 F#4 A4 | A4:2 . | .:3 | .:2 C#4 | C#4 E4 B4 | B4:2 . | .:3 | .:2 C#4 | C#4 E4 B4 | B4:2 . | .:3 | .:2 D4";
    const contesta = ".:3 | .:2 A5 | A5 . F#5 | F#5 .:2 | .:3 | .:2 A5 | A5 . G5 | G5 .:2 | .:3 | .:2 B5 | B5 . G5 | G5 .:2 | .:3 | .:2 B5 | B5 . F#5 | F#5 .:2";
    voz(n, "cuerdas", 0.2, p, canta); voz(n, "chelo", 0.13, p, canta.replace(/([A-G]#?)4/g, "$13"));
    voz(n, "flauta", 0.16, p, contesta, { largo: 0.6 }); voz(n, "celesta", 0.09, p, contesta.replace(/5/g, "6")); voz(n, "pizzicato", 0.2, p, contesta.replace(/([A-G]#?)5/g, "$14"));
    const re = "D3 F#3+A3+D4 F#3+A3+D4 |", la = "A2 G3+C#4+E4 G3+C#4+E4 |", mi = "E3 G3+C#4+E4 G3+C#4+E4 |";
    voz(n, "pizzicato", 0.32, p, `${re} A2 F#3+A3 F#3+A3 | ${re} A2 F#3+A3 F#3+A3 | ${re} A2 F#3+A3 F#3+A3 | ${la} ${mi} ${la} ${mi} ${la} ${mi} ${la} ${mi} ${re} A2 F#3+A3 F#3+A3`);
  },
  // Vals de café, compuesto para la Terraza: acordeón, guitarra y contrabajo.
  musette: (n) => {
    const p = CICLO / 36, canto = "A4 C5 E5 | A5:2 E5 | F5 E5 D5 | A4:3 | G#4 B4 D5 | F5:2 E5 | C5 B4 C5 | E5:3 | D5 F5 A5 | C6 B5 A5 | G#5 E5 B4 | A4:2 E4";
    voz(n, "acordeon", 0.13, p, canto); voz(n, "acordeon", 0.045, p, canto.replace(/(\D)(\d)(?=[ :]|$)/g, (_, a, o) => a + (o - 1)));
    const am = "A3+C4+E4 A3+C4+E4", dm = "A3+D4+F4 A3+D4+F4", mi = "G#3+B3+E4 G#3+B3+E4";
    voz(n, "guitarra", 0.17, p, [am, am, dm, dm, mi, mi, am, am, dm, am, mi, am].map((a) => `. ${a}`).join(" | "), { largo: 0.5 });
    voz(n, "contrabajo", 0.42, p, "A2:3 | E2:3 | D2:3 | A2:3 | E2:3 | B2:3 | A2:3 | C3:3 | D2:3 | A2:3 | E2:3 | A2:3", { largo: 0.5 });
    voz(n, "celesta", 0.045, p, ".:9 | E6 C6 A5 | .:9 | B5 C6 E6 | .:12");
  },
  // Sakura, Sakura (canción tradicional de Japón): koto, flauta de bambú y tambores que crecen hacia la ola.
  sakura: (n) => {
    const p = CICLO / 32;
    voz(n, "koto", 0.42, p, "A4 A4 B4:2 | A4 A4 B4:2 | A4 B4 C5 B4 | A4 B4:0.5 A4:0.5 F4:2 | E4 C4 E4 F4 | E4 E4:0.5 C4:0.5 B3:2 | A4 A4 B4:2 | E4 F4 B4:0.5 A4:0.5 F4", { largo: 3 });
    voz(n, "koto", 0.22, p, "A2 E3 A3 E3 | A2 E3 A3 E3 | F2 C3 F3 C3 | D3 A3 D4 A3 | A2 E3 A3 E3 | E2 B2 E3 B2 | A2 E3 A3 E3 | E2 B2 E3 B2", { largo: 3 });
    voz(n, "bambu", 0.085, p, ".:8 | A4:2 C5:2 | A4:2 F4:2 | E4:4 | .:4 | E5:3 F5 | E5:4");
    golpes(n, "taiko", 0.75, p / 2, "X....... X....... X...x... X...x.x. X..x..x. Xxxxxxxx X..x..x. X..x..xx");
    golpes(n, "madera", 0.16, p / 2, "....x... ....x... ....x..x ....x... ..x...x. ........ ..x...x. ..x...x.");
  },
  // Pachelbel, Canon en re (c. 1690): para cuando los Van Gogh están juntos.
  canon: (n) => {
    const p = CICLO / 32;
    voz(n, "pizzicato", 0.3, p, "D3:4 A2:4 B2:4 F#2:4 G2:4 D2:4 G2:4 A2:4", { largo: 0.5 });
    voz(n, "chelo", 0.09, p, "D3:4 A2:4 B2:4 F#2:4 G2:4 D2:4 G2:4 A2:4");
    voz(n, "cuerdas", 0.075, p, "F#4:4 E4:4 D4:4 C#4:4 B3:4 A3:4 B3:4 C#4:4");
    voz(n, "cuerdas", 0.125, p, "D5:2 F#5:2 | E5:2 C#5:2 | D5:2 B4:2 | C#5:2 A4:2 | B4 A4 B4 D5 | A4 F#4 A4 D5 | B4 D5 G5 F#5 | E5 D5 C#5 E5");
    voz(n, "piano", 0.17, p / 2, "D4 F#4 A4 D5 F#5 D5 A4 F#4 | C#4 E4 A4 C#5 E5 C#5 A4 E4 | B3 D4 F#4 B4 D5 B4 F#4 D4 | A3 C#4 F#4 A4 C#5 A4 F#4 C#4 | G3 B3 D4 G4 B4 G4 D4 B3 | F#3 A3 D4 F#4 A4 F#4 D4 A3 | G3 B3 D4 G4 B4 G4 D4 B3 | A3 C#4 E4 A4 C#5 A4 E4 C#4", { largo: 2 });
  },
  // Viaje espacial, compuesto para Wormhole: arpegio de sintetizador que se abre con el túnel.
  cosmos: (n) => {
    const p = CICLO / 128, acordes = [["E", "G", "B"], ["C", "E", "G"], ["G", "B", "D"], ["D", "F#", "A"]], sube = [1, 1, 1, 1], bajos = ["E1", "C2", "G1", "D2"];
    for (let k = 0; k < 8; k++) {
      const [a, b, c] = acordes[Math.floor(k / 2)], t0 = k * 16 * p, abierto = k >= 2 && k < 7;
      [[a, 3], [b, 4], [c, 4], [a, 5], [c, 4], [b, 4], [a, 4], [c, 4], [a, 3], [b, 4], [c, 4], [b, 5], [a, 5], [c, 4], [b, 4], [c, 3]].forEach(([l, o], i) => n.push(["sinte", t0 + i * p, midi(l + (l === "D" && a === "G" ? o + 1 : o)), p * 1.5, (abierto ? 0.085 : 0.055) * (i % 4 ? 0.75 : 1)]));
      for (let i = 0; i < 16; i += 2) n.push(["bajo", t0 + i * p, midi(bajos[Math.floor(k / 2)]) + (i % 8 === 6 ? 12 : 0), p * 1.7, k ? 0.24 : 0.16]);
      for (const l of [a, b, c]) if (k % 2 === 0) n.push(["pad", t0, midi(`${l}4`), 32 * p * 1.05, 0.035 * sube[k / 2]]);
      for (let i = 0; i < 16; i += 4) { if (k) n.push(["bombo", t0 + i * p, 60, 0.2, abierto ? 0.6 : 0.4]); if (abierto) n.push(["platillo", t0 + (i + 2) * p, 60, 0.05, 0.1]); }
      if (abierto) for (const i of [4, 12]) n.push(["caja", t0 + i * p, 60, 0.2, 0.26]);
    }
    voz(n, "lider", 0.085, p * 8, ".:4 | E5:2 G5 F#5 | D5:2 B4:2 | A4 D5 F#5 E5");
  },
  // Sobre las nubes, compuesto para Nubes Rosas: piano eléctrico y cajita de música, sin prisa.
  nubes: (n) => {
    const p = CICLO / 64;
    voz(n, "electrico", 0.13, p, "F3+A3+C4+E4:6 A3+C4+E4:6 C4+E4:4 | E3+G3+B3+D4:6 G3+B3+D4:6 B3+D4:4 | D3+F3+A3+C4:6 F3+A3+C4:6 A3+C4:4 | C3+E3+G3+B3:6 E3+G3+B3:6 G3+C4:4", { largo: 1.1 });
    voz(n, "bajo", 0.26, p, "F2:6 F2:2 C2:8 | E2:6 E2:2 B1:8 | D2:6 D2:2 A2:8 | C2:6 C2:2 E2:8");
    voz(n, "celesta", 0.17, p, "C6:2 A5:2 E5:2 G5:4 A5:2 C6:4 | B5:2 G5:2 E5:2 D5:4 E5:2 G5:4 | A5:2 F5:2 C5:2 E5:4 F5:2 A5:4 | G5:2 E5:2 G5:2 C6:6 D6:2 E6:2", { largo: 2 });
    voz(n, "pad", 0.028, p, "A4+C5+E5:16 | G4+B4+D5:16 | F4+A4+C5:16 | E4+G4+B4:16", { largo: 1.08 });
    golpes(n, "bombo", 0.42, p, "X.....x.x.......", 4); golpes(n, "chasquido", 0.24, p, "....X.......X...", 4); golpes(n, "platillo", 0.055, p, "x.X.x.X.x.X.x.X.", 4);
  },
  // Noche de estreno, compuesto para Marilyn: contrabajo que camina, piano en tresillos, saxofón y metales.
  estreno: (n) => {
    const p = CICLO / 72;
    voz(n, "contrabajo", 0.5, p, "C3:3 E3:3 G3:3 A3:3 | A2:3 C3:3 E3:3 G3:3 | F2:3 A2:3 C3:3 D3:3 | G2:3 B2:3 D3:3 F3:3 | C3:3 G2:3 A2:3 E3:3 | F2:3 A2:3 G2:3 B2:3", { largo: 0.7 });
    const tres = (a, veces) => Array(veces).fill(a).join(" ");
    voz(n, "piano", 0.105, p, [tres("E4+G4+C5", 12), tres("E4+A4+C5", 12), tres("F4+A4+C5", 12), tres("F4+G4+B4", 12), tres("E4+G4+C5", 12), tres("F4+A4+D5", 6), tres("F4+G4+B4", 6)].join(" "), { largo: 0.9 });
    const canto = "G4:2 C5 E5:2 G5 A5:2 G5 E5:3 | . . E5 C5:2 A4 C5:2 D5 E5:3 | A4:2 C5 F5:2 A5 G5:2 F5 D5:3 | . . D5 B4:2 D5 G5:2 F5 D5:3 | E5:2 G5 C6:2 A5 G5:2 E5 C5:3 | D5:2 F5 A5:2 F5 D5 E5 F5 G5:3";
    voz(n, "saxo", 0.15, p, canto.replace(/([A-G])(\d)/g, (_, l, o) => l + (o - 1)));
    voz(n, "celesta", 0.075, p, canto);
    voz(n, "metales", 0.075, p, ".:12 | .:9 E4+G4+C5 . E4+G4+C5 | .:12 | .:9 F4+B4+D5 . F4+B4+D5 | E4+G4+C5:2 E4+G4+C5 .:9 | F4+A4+D5:3 .:3 F4+G4+B4 F4+G4+B4 F4+G4+B4 F4+B4+D5:3", { largo: 0.7 });
    golpes(n, "chasquido", 0.42, p, "...X.....X..", 6); golpes(n, "platillo", 0.1, p, "X..x.xX..x.x", 6); golpes(n, "caja", 0.13, p, "...x.....x..", 6); golpes(n, "bombo", 0.42, p, "X.....X.....", 6);
    golpes(n, "caja", 0.24, p, ".".repeat(66) + "xxxXXX");
  },
  // Relojería, compuesto para Mario Vitral: ragtime de caja de música y consola antigua; el tictac lleva el paso.
  juego: (n) => {
    const p = CICLO / 96;
    const canto = "A4 C5 . F5:2 C5 . A4 C5 D5 . F5:2 D5 C5:2 | Bb4 D5 . G5:2 D5 . Bb4 C5 E5 . G5:2 Bb5 G5:2 | F5:3 . A5:2 F5 C5 D5:2 F5 . A5 G5 F5:2 | D5 F5 A5:2 F5 D5 . B4 C5 E5 G5 Bb5:2 A5 G5 E5 | A5:2 . C6:3 A5 F5 G5 A5 . C6 Bb5:2 G5:2 | A5:2 F5 D5 C5 . E5 G5 F5:2 C5:2 F5:4";
    voz(n, "pulso", 0.1, p, canto, { largo: 0.7 });
    voz(n, "celesta", 0.1, p, canto.replace(/([A-G]b?)(\d)/g, (_, l, o) => l + (Number(o) + 1)));
    const paso = (a, b, c) => `${a}:2 .:2 ${c}:2 .:2 ${b}:2 .:2 ${c}:2 .:2`, media = (a, c) => `${a}:2 .:2 ${c}:2 .:2`;
    const fa = "A3+C4+F4", sib = "Bb3+D4+F4", solm = "Bb3+D4+G4", do7 = "Bb3+C4+E4", rem = "A3+D4+F4", sol = "B3+D4+F4";
    const mano = [paso("F2", "C3", fa), media("G2", solm), media("C3", do7), paso("F2", "Bb2", fa), media("D3", rem), media("C3", do7), media("F2", fa), media("Bb2", sib), media("C3", do7), "F2:2 .:2 C3:2 .:2 F2:4".replace(/ F2:4$/, "")].join(" ");
    const [graves, acordes] = [(x) => !x.includes("+"), (x) => x.includes("+") || x.startsWith(".")].map((va) => mano.split(" ").map((x) => (va(x) ? x : x.replace(/^[^:]+/, "."))).join(" "));
    voz(n, "triangulo", 0.34, p, graves, { largo: 1.3 }); voz(n, "contrabajo", 0.3, p, graves);
    voz(n, "piano", 0.12, p, acordes, { largo: 1.1 });
    voz(n, "pulso", 0.035, p, ".:32 | F4 A4 C5 F5 F4 A4 C5 F5 F4 Bb4 D5 F5 F4 Bb4 D5 F5 | F4 A4 D5 F5 F4 B4 D5 F5 E4 G4 C5 E5 E4 Bb4 C5 E5 | F4 A4 C5 F5 A4 C5 F5 A5 G4 Bb4 D5 G5 E4 G4 Bb4 E5", { largo: 0.6 });
    golpes(n, "madera", 0.2, p, "X...x...X...x...", 6);
    golpes(n, "platillo", 0.09, p, "..x...x...x...xx", 6);
    golpes(n, "bombo", 0.5, p, "................X.......X.......X.....X.X.......X.....X.X...X...X.....X.X.....X.X.......X...X...");
    golpes(n, "caja", 0.26, p, "............................xxxX....X.......X.......X.......XxxX....X.......X..x....X.......X.xX");
  },
  // Mambo, compuesto para Mickey Money: piano que no para, bajo a contratiempo, congas, cencerro y trompetas.
  lujo: (n) => {
    const p = CICLO / 96, acorde = { Cm: ["C", "Eb", "G"], Fm: ["F", "Ab", "C"], G7: ["G", "B", "F"], Ab: ["Ab", "C", "Eb"] }, va = "Cm Fm G7 G7 Cm Fm G7 G7 Ab G7 Fm G7".split(" ");
    const sobre = { C: 5, Eb: 5, F: 5, G: 4, Ab: 4, B: 4 }, grave = { C: 2, Eb: 2, F: 2, G: 2, Ab: 2, B: 1 }, en = (l, o = 0) => l + (sobre[l] + o), par = (l) => `${en(l)}+${en(l, -1)}`;
    voz(n, "piano", 0.15, p, va.map((c, k) => { const [a, b, d] = acorde[c]; return k % 2 ? `. ${par(a)} ${en(b)} ${par(d)} . ${par(b)} ${en(a)} ${par(d)}` : `${par(a)} ${en(b)} ${par(d)} . ${par(a)} ${en(b)} . ${par(d)}`; }).join(" "), { largo: 0.8 });
    voz(n, "contrabajo", 0.55, p, va.map((c, k) => { const s = acorde[va[(k + 1) % 12]][0], q = acorde[c][c === "G7" ? 1 : 2]; return `.:3 ${q}${grave[q]}:3 ${s}${grave[s]}:2`; }).join(" "), { largo: 1.1 });
    const trompeta = ". C5 Eb5 G5:2 Eb5 . G5 | F5:2 . Ab5:2 F5 .:2 | . D5 F5 Ab5:2 F5 . D5 | B4:2 . D5 G4:2 .:2 | . C5 Eb5 G5:2 Eb5 . C6 | Ab5:2 . F5 Ab5:2 . C6 | B5:2 G5 F5:2 D5 . F5 | G5:3 . F5 D5 B4 G4 | C6:2 . Ab5 C6:2 Eb6:2 | D6:2 . B5 G5:2 .:2 | F5 . Ab5 . C6 . Ab5 . | B5 . D6 . B5 G5 F5 D5";
    voz(n, "metales", 0.085, p, trompeta, { largo: 0.72 });
    voz(n, "metales", 0.05, p, "G4+C5+Eb5 .:7 | Ab4+C5+F5 .:5 Ab4+C5+F5 . | G4+B4+F5 .:7 | .:6 G4+B4+F5 . | G4+C5+Eb5 .:7 | Ab4+C5+F5 .:7 | G4+B4+F5 .:7 | .:4 G4+B4+F5 G4+B4+F5 G4+B4+F5 . | Ab4+C5+Eb5:3 .:5 | G4+B4+F5:3 .:5 | F4 . Ab4 . C5 . Ab4 . | G4+B4 . B4+D5 . G4+B4+F5 .:3", { largo: 0.75 });
    voz(n, "saxo", 0.075, p, "C4:3 .:5 | F4:3 .:5 | G4:3 .:5 | .:4 G4 F4 D4 . | C4:3 .:5 | F4:3 .:5 | G4:3 .:5 | .:8 | Ab3 . C4 . Eb4 . C4 . | G3 . B3 . D4 . F4 . | .:16", { largo: 0.7 });
    golpes(n, "conga", 0.5, p, "x...x.XXx..xx.XX", 6); golpes(n, "palma", 0.36, p, "..X..x....X..x..", 6); golpes(n, "cencerro", 0.17, p, "X.x.X.x.X.xxX.x.", 6);
    golpes(n, "madera", 0.24, p, "..X.X...X..X..X.", 6); golpes(n, "platillo", 0.1, p, "X.xxX.xx", 12); golpes(n, "bombo", 0.5, p, "X...X...X...X...", 6);
    golpes(n, "caja", 0.3, p, `${".".repeat(60)}xXXX${".".repeat(28)}XxXX`);
  },
  // Horizonte de sucesos: acción de película en re menor. Tambores que empujan, chelos cortos, metales graves
  // que rugen en cada golpe, un silencio antes del estallido y la melodía arriba al final.
  // Koto y bambú sobre un ritmo de barrio: la escala es la japonesa de cinco notas (la, si bemol, re, mi, fa).
  tinta: (n) => {
    const p = CICLO / 96, gancho = "A4 . A#4 A4 . E4 F4 . E4 . D4 . E4:2 . .", resp = "A4 . A#4 A4 . D5 E5 . D5 . A#4 . A4:2 . .";
    voz(n, "koto", 0.24, p, `E4:2 F4:2 A4:4 . . A#4 A4 F4:2 E4:2 | ${gancho} | ${resp} | ${gancho} | F5 . E5 D5 . A#4 A4 . D5 . E5 . F5:2 A5:2 | ${resp}`, { largo: 1.6 });
    voz(n, "koto", 0.11, p, ".:16 | A3 . E4 . A3 . E4 . A#3 . F4 . A#3 . F4 . | D3 . A3 . D4 . A3 . E3 . A#3 . E4 . A#3 . | A3 . E4 . A3 . E4 . A#3 . F4 . A#3 . F4 . | D3 . A3 . D4 . A3 . A#3 . F4 . E4 . A#3 . | A3 . E4 . A#3 . F4 . A3 . E4 . A3:4", { largo: 1.4 });
    voz(n, "bambu", 0.13, p, "A4:10 A#4:2 A4:4 | .:16 | .:8 E5:6 F5:2 | E5:8 D5:4 A#4:4 | A4:4 D5:4 F5:8 | A5:6 F5:2 E5:4 A4:4");
    voz(n, "bajo", 0.30, p, "A1:16 | A1:6 A1:2 . . A#1:6 | D2:6 D2:2 . . E1:6 | A1:6 A1:2 . . A#1:6 | D2:6 D2:2 A#1:4 E2:4 | A1:6 A1:2 A#1:4 A1:4", { largo: 1.1 });
    voz(n, "pad", 0.034, p, "A2+E3+A3:16 | A2+E3+A3:8 A#2+F3+A#3:8 | D3+F3+A3:8 E3+A#3+D4:8 | A2+E3+A3:8 A#2+F3+A#3:8 | D3+F3+A3:8 A#2+E3+D4:8 | A2+E3+A3:16", { largo: 1.02 });
    golpes(n, "bombo", 0.62, p, `${".".repeat(16)}X.....x...X.....X.....x...X..x..X.....x...X.....X..x..x...X.x.xX.....x...X.....`);
    golpes(n, "chasquido", 0.30, p, `${".".repeat(16)}${"........X.......".repeat(5)}`); golpes(n, "caja", 0.13, p, `${".".repeat(32)}${"........X.....x.".repeat(4)}`);
    golpes(n, "madera", 0.055, p, `${".".repeat(16)}x.x.x.xxx.x.x.x.x.x.xxx.x.x.xxxxx.x.x.xxx.x.x.x.x.xxx.x.x.x.xxxxx.x.x.xxx.x.x.x.`);
    golpes(n, "taiko", 0.5, p, `X.......x...x.xx${"X...............".repeat(2)}X...........x.xxX...............X.......X...x.xx`);
  },
  // Los dos juntos: el koto y la flauta de ella sobre el pulso de neón de él. A los 5 cae la puerta y entra todo; a los 10, el gran acorde.
  destino: (n) => {
    const p = CICLO / 96;
    voz(n, "koto", 0.231, p, "E4 B4 E5 F5 E5 B4 A4 B4 E4 B4 E5 F5 A5 F5 E5 B4 | C4 G4 C5 E5 G5 E5 C5 G4 D4 A4 D5 F5 A5 F5 E5 D5 | E5 . B4 E5 F5 E5 . B4 C5 . G4 C5 E5 C5 . G4 | D5 . A4 D5 F5 D5 . A4 E5 B4 E5 F5 B5 A5 F5 E5 | B5 E5 B4 E5 B5 E5 B4 E5 A5 E5 C5 E5 A5 E5 C5 E5 | G5 D5 B4 D5 F5 D5 A4 D5 E5:4 B4:4", { largo: 1.6 });
    voz(n, "flauta", 0.116, p, ".:8 B4:4 E5:4 | G5:6 F5:2 A5:6 F5:2 | E5:3 F5:3 B5:2 G5:6 E5:2 | F5:3 E5:3 D5:2 E5:4 F5:2 A5:2 | B5:6 E6:2 C6:6 B5:2 | G5:4 F5:4 E5:8", { largo: 0.98 });
    voz(n, "cuerdas", 0.067, p, "E3+B3+E4:16 | C3+G3+E4:8 D3+A3+F4:8 | E3+B3+G4:8 C3+G3+E4:8 | D3+A3+F4:8 E3+B3+E4:8 | E3+B3+G4+E5:8 A3+C4+E4+A4:8 | G3+B3+D4:4 D3+A3+F4:4 E3+B3+E4:8", { largo: 1.02 });
    voz(n, "sinte", 0.089, p, ".:32 | E1 E1 E2 E1 E1 E2 E1 E2 C1 C1 C2 C1 C1 C2 C1 C2 | D1 D1 D2 D1 D1 D2 D1 D2 E1 E1 E2 E1 E1:4 | E1 E1 E2 E1 E1 E2 E1 E2 A1 A1 A2 A1 A1 A2 A1 A2 | G1 G1 G2 G1 D1 D1 D2 D1 E1:8", { largo: 0.62 });
    voz(n, "bajo", 0.240, p, "E1:16 | C2:8 D2:8 | E1:3 E1:3 E1:2 C2:3 C2:3 C2:2 | D2:3 D2:3 D2:2 E1:3 E1:5 | E1:3 E1:3 E1:2 A1:3 A1:3 A1:2 | G1:4 D2:4 E1:8");
    voz(n, "metales", 0.089, p, ".:32 | E3+B3+E4:6 .:10 | .:16 | E3+B3+E4+G4:7 . A3+C4+E4:7 . | G3+B3+D4:4 A3+D4+F4:4 E3+B3+E4:6 .:2");
    golpes(n, "taiko", 0.552, p, "X.......x.......X...x...X.x.xxxxX..x..X.X..x..X.X..x..X.x.x.xxxxX..x..X.X..x..X.X...X...X.......");
    golpes(n, "bombo", 0.490, p, `${".".repeat(32)}${"X...X...X...X...".repeat(4)}`);
    golpes(n, "caja", 0.142, p, `${".".repeat(32)}${"....X.......X...".repeat(3)}....X...X.......`);
    golpes(n, "chasquido", 0.080, p, `${".".repeat(32)}${"..x...x...x...x.".repeat(3)}..x...x.........`); golpes(n, "madera", 0.045, p, `x...x...x...x...x.x.x.x.x.x.x.x.${"x.x.x.xxx.x.x.xx".repeat(3)}x.x.x.x.x.......`);
    golpes(n, "platillo", 0.116, p, `${".".repeat(32)}X...............................X...............X.......X.......`);
  },
  // Persecución de neón: sintetizador en octavas, koto que responde y tambores grandes. En el tajo fuerte (10 s) todo calla.
  filo: (n) => {
    const p = CICLO / 96, r = (a, v) => Array(v).fill(a).join(" "), corre = (a, b) => r(`${a}1 ${a}1 ${a}2 ${a}1 ${b} ${a}1 ${a}2 ${a}1`, 1);
    voz(n, "sinte", 0.13, p, `.:16 | ${corre("E", "G1")} ${corre("E", "A#1")} | ${corre("E", "G1")} ${corre("E", "B1")} | ${corre("C", "G1")} D1 D1 D2 D1 A1 D1 D2 D1 | ${"E1:2 .:14"} | ${corre("E", "G1")} ${corre("E", "A#1")}`, { largo: 0.62 });
    voz(n, "bajo", 0.26, p, "E1:16 | E1:3 E1:3 E1:4 G1:3 A1:3 | E1:3 E1:3 E1:4 B1:3 A#1:3 | C2:8 D2:8 | E1:6 .:10 | E1:3 E1:3 E1:4 G1:3 E1:3");
    voz(n, "koto", 0.24, p, "E4:4 .:2 F4 E4 B3:8 | E5 . B4 E5 . F5 E5 . B4 . A4 B4 . . . . | E5 . B4 E5 . F5 G5 . F5 . E5 B4 . . A4 B4 | C5 . E5 G5 . E5 C5 . D5 . F5 A5 . F5 D5 . | E5:4 .:8 B4 C5 E5 F5 | B5 . F5 E5 . F5 B5 . E6:4 . . . .", { largo: 1.5 });
    voz(n, "lider", 0.085, p, ".:32 | .:16 | E5:6 G5:2 F5:6 A5:2 | B5:2 .:14 | E5:3 F5:3 B5:4 A5:2 F5:2 E5:2", { largo: 0.95 });
    voz(n, "pad", 0.036, p, "E2+B2+E3:16 | E3+G3+B3:16 | E3+G3+B3:8 E3+A#3+D4:8 | C3+E3+G3:8 D3+F3+A3:8 | E2+B2+F3:16 | E3+G3+B3:16", { largo: 1.02 });
    voz(n, "metales", 0.12, p, `.:32 | .:16 | C2+G2+E3:6 .:2 D2+A2+F3:7 . | E2+B2+E3+G3:8 .:8 | E2+B2+E3:12 .:4`);
    golpes(n, "taiko", 0.62, p, `X.........x.x.xx${"X..x..X.....x.x.".repeat(2)}X..x..X.X.xxXXXXX.............xxXX..x..X...x.X.x.`);
    golpes(n, "bombo", 0.58, p, `${".".repeat(16)}${"X...X...X...X...".repeat(3)}X...............X...X...X...X...`);
    golpes(n, "caja", 0.17, p, `${".".repeat(16)}${"....X.......X..x".repeat(2)}....X..x....X.XX................${"....X.......X..."}`);
    golpes(n, "chasquido", 0.10, p, `${".".repeat(16)}${"..x...x...x...x.".repeat(3)}${".".repeat(16)}..x...x...x...x.`); golpes(n, "madera", 0.055, p, `........x.x.x.x.${"x.xxx.x.x.xxx.x.".repeat(3)}........x...x.x.x.xxx.x.x.xxx.x.`);
    golpes(n, "platillo", 0.12, p, `${".".repeat(16)}X...............${".".repeat(32)}X...............X...............`);
  },
  // Premio mayor: boogie de doce compases a toda velocidad. Cada rodillo se clava al entrar un compás; el premio cae en el noveno.
  fortuna: (n) => {
    const p = CICLO / 96, C = "C2 E2 G2 A2 A#2 A2 G2 E2", F = "F2 A2 C3 D3 D#3 D3 C3 A2", G = "G1 B1 D2 E2 F2 E2 D2 B1", va = [C, C, C, "C2 .:7", F, F, C, "C2 .:7", G, F, C, G];
    voz(n, "contrabajo", 0.62, p, va.join(" "), { largo: 0.85 }); voz(n, "piano", 0.15, p, va.map((c) => c.replace(/(\d)/g, (o) => +o + 1)).join(" "), { largo: 0.7 });
    const canto = "G4 C5 D5 E5:2 C5:2 . | G4 C5 D5 E5 G5:2 . . | G4 C5 D5 E5:2 C5 A4 . | C5:2 .:6 | F5:2 . C5 D5 F5:2 . | F5 . F5 D#5 D5 C5:2 . | G5:2 . E5 C5 D5:2 . | E5 .:7 | G5:3 D5 F5 G5:2 . | A5:2 F5 C5 F5:2 A5 . | C6:3 G5 E5 C5:2 . | B4 D5 F5 G5:2 B5:2 .";
    voz(n, "metales", 0.13, p, canto, { largo: 0.85 }); voz(n, "saxo", 0.12, p, canto.replace(/(\d)(?=[ :]|$)/g, (o) => o).replace(/([A-G]#?)(\d)/g, (_, l, o) => l + (o - 1)), { largo: 0.85 });
    voz(n, "metales", 0.07, p, "C4+E4+G4+A4 .:7 | .:4 C4+E4+G4+A4 .:3 | .:8 | C4+E4+G4+A#4:2 .:6 | F4+A4+C5+D#5:2 .:4 F4+A4+C5 . | F4+A4+C5+D#5:2 .:6 | E4+G4+C5:2 .:4 E4+G4+C5 . | E4+G4+A#4 .:7 | G4+B4+D5+F5:4 .:2 G4+B4+D5 . | F4+A4+C5+D#5:3 .:5 | E4+G4+C5+E5:4 .:4 | G4+B4+D5+F5:3 .:2 G4+B4+F5:2 .", { largo: 0.9 });
    voz(n, "celesta", 0.10, p, ".:32 | C6 E6 G6 C7 .:4 | D#6 F6 A6 C7 .:4 | E6 G6 C7 E7 .:4 | .:8 | G6 B6 D7 G6 B6 D7 G6 B6 | A6 C7 F6 A6 C7 F6 A6 C7 | G6 C7 E7 G6 C7 E7 G6 C7 | .:8");
    golpes(n, "bombo", 0.6, p, `${"X...X...".repeat(3)}X.......${"X...X...".repeat(3)}X.......${"X...X...".repeat(4)}`); golpes(n, "caja", 0.36, p, `${"..X...X.".repeat(3)}x.xxxxxx${"..X...X.".repeat(3)}xxxxxxXX${"..X...X.".repeat(3)}..X.XXXX`);
    golpes(n, "platillo", 0.14, p, `${"X.xXX.xX".repeat(7)}X.......${"X.xXX.xX".repeat(4)}`); golpes(n, "madera", 0.09, p, `${".".repeat(24)}${"x".repeat(24)}........${"x".repeat(8)}${".".repeat(32)}`); golpes(n, "palma", 0.3, p, `${".".repeat(64)}${"..X...X.".repeat(4)}`);
  },
  // Funk de la ambición: bajo que camina con flow, guitarra seca a contratiempo y metales que contestan. Calla en 9.4 y revienta a los 10.
  ambicion: (n) => {
    const p = CICLO / 96, r = (a, v) => Array(v).fill(a).join(" "), em = "E1:2 .:1 E2 .:2 D2 E2 | .:2 G1 G#1 A1:2 B1 D2", am = "A1:2 .:1 A2 .:2 G2 A2 | .:2 C2 C#2 D2:2 E2 G2";
    voz(n, "bajo", 0.50, p, `${em} ${em} ${am} ${"E1:2 .:1 E2 .:2 D2 E2 | C2:2 . C2 B1:2 .:2"} ${em} ${"A1:2 .:1 A2 .:2 G2 A2 | C2:2 . C2 D2:2 D#2:2"}`, { largo: 0.72 });
    voz(n, "electrico", 0.17, p, `.:16 | ${r(".:2 G3+B3+D4+F#4 .:3 G3+B3+D4+F#4 .", 2)} | ${r(".:2 G3+C4+E4+F#4 .:3 G3+C4+E4+F#4 .", 2)} | .:2 G3+B3+D4 .:3 G3+B3+D4 . E3+G3+C4:3 D#3+A3+B3:3 .:2 | ${r(".:2 G3+B3+D4+F#4 .:3 G3+B3+D4+F#4 .", 2)} | .:2 G3+C4+E4 .:3 G3+C4+E4 . E3+G3+C4:3 F#3+A3+D4:3 D#3+A3+B3:2`, { largo: 0.8 });
    voz(n, "guitarra", 0.10, p, `${r(". B4+E5 .:2 . B4+E5 B4+E5 .", 4)} ${r(". C5+E5 .:2 . C5+E5 C5+E5 .", 2)} ${". B4+E5 .:2 . B4+E5 B4+E5 ."} .:8 ${r(". B4+E5 .:2 . B4+E5 B4+E5 .", 2)} ${r(". C5+E5 .:2 . C5+E5 C5+E5 .", 2)}`, { largo: 0.35 });
    const gancho = "E5 . G5 A5 .:2 B5:2 A5 G5 . E5 .:4";
    voz(n, "metales", 0.10, p, `.:32 | E4+G4+B4+E5:2 .:6 D4+G4+B4:2 .:4 C4+E4+A4+C5 . | E4+G4+B4+D5:2 .:6 C4+E4+G4+C5:3 B3+D#4+A4+B4:3 .:2 | ${gancho} | A5 . G5 A5 .:2 C6:2 B5 A5 G5 A5 B5:2 D6:2`, { largo: 0.7 });
    voz(n, "metales", 0.07, p, `.:64 | B4 . D5 E5 .:2 G5:2 E5 D5 . B4 .:4 | E5 . E5 E5 .:2 G5:2 G5 E5 D5 E5 F#5:2 A5:2`, { largo: 0.7 });
    voz(n, "saxo", 0.13, p, ".:16 | E4:2 G4 A4:3 B4:2 D5:2 B4 A4 G4:2 E4:2 | A4:2 C5 D5:3 E5:2 G5:2 E5 D5 C5:2 A4:2 | B4:3 A4 G4:2 E4:2 .:8 | .:32", { largo: 0.85 });
    voz(n, "celesta", 0.06, p, `.:64 | ${gancho.replaceAll("5", "6")} | .:16`);
    golpes(n, "bombo", 0.72, p, `X..x..X...x.X...${"X..x..X...x.X..x".repeat(2)}X..x..X.X.....x.${"X..x..X...x.X..x".repeat(2)}`);
    golpes(n, "caja", 0.40, p, `${"....X..x.x..X...".repeat(3)}....X..x....XXXX${"....X..x.x..X..x".repeat(2)}`);
    golpes(n, "platillo", 0.13, p, `${"X.xXX.x.X.xXX.x.".repeat(3)}X.xXX.x.X.......${"X.xXX.x.X.xXX.x.".repeat(2)}`);
    golpes(n, "conga", 0.24, p, `${".".repeat(16)}${"..x..xX...x..xX.".repeat(2)}..x..xX.........${"..x..xX...x..xX.".repeat(2)}`); golpes(n, "palma", 0.30, p, `${".".repeat(32)}${"....X.......X...".repeat(4)}`); golpes(n, "cencerro", 0.08, p, `${".".repeat(64)}${"X...X...X...X...".repeat(2)}`);
  },
  // La hora del baño, compuesto para Matías: doo-wop perezoso con silbido, contrabajo que camina, chasquidos y un puente
  // que se detiene justo antes de los 10 para que caiga el patito.
  bano: (n) => {
    const p = CICLO / 96;
    voz(n, "contrabajo", 0.5, p, "F2:4 A2:4 C3:4 A2:4 | D2:4 F2:4 A2:4 F2:4 | G2:4 A#2:4 D3:4 A#2:4 | C3:4 E2:4 G2:2 .:6 | F2:4 A2:4 D2:4 F2:4 | G2:4 D3:4 C3:4 E2:4", { largo: 0.7 });
    const canto = "C5:3 D5 F5:4 A5:3 G5 F5:4 | D5:3 F5 A5:4 G5:2 F5:2 D5:4 | A#4:3 D5 G5:4 A5:2 G5:2 F5:2 D5:2 | E5:2 G5:2 A#5:2 G5:2 C6:4 .:4 | C6:3 A5 F5:2 A5:2 D6:3 C6 A5:4 | A#5:2 A5:2 G5:2 F5:2 E5:2 G5:2 C5:4";
    voz(n, "flauta", 0.15, p, canto, { largo: 0.86 }); voz(n, "celesta", 0.05, p, canto);
    const sin = ".:4", f = "A3+C4+F4:2 .:2", d = "A3+D4+F4:2 .:2", g = "A#3+D4+G4:2 .:2", c = "A#3+C4+E4:2 .:2";
    voz(n, "electrico", 0.15, p, [sin, f, sin, f, sin, d, sin, d, sin, g, sin, g, sin, c, "A#3+C4+E4:2 .:6", sin, f, sin, d, sin, g, sin, c].join(" "), { largo: 1.3 });
    voz(n, "guitarra", 0.13, p, [".:2 A4:2", ".:2 C5:2", ".:2 A4:2", ".:2 C5:2", ".:2 A4:2", ".:2 D5:2", ".:2 A4:2", ".:2 D5:2", ".:2 A#4:2", ".:2 D5:2", ".:2 A#4:2", ".:2 D5:2", ".:2 A#4:2", ".:2 E5:2", ".:8", ".:2 A4:2", ".:2 C5:2", ".:2 A4:2", ".:2 D5:2", ".:2 A#4:2", ".:2 D5:2", ".:2 A#4:2", ".:2 E5:2"].join(" "), { largo: 0.7 });
    voz(n, "saxo", 0.075, p, ".:16 | A3+D4:12 .:4 | A#3+D4:12 .:4 | A#3+E4:8 .:8 | A3+C4+F4:7 . A3+D4+F4:7 . | A#3+D4+G4:7 . A#3+C4+E4:7 .");
    voz(n, "metales", 0.075, p, ".:64 | F4+A4+C5:3 .:5 D4+F4+A4:2 .:6 | G4+A#4+D5:2 .:6 E4+G4+C5 . E4+G4+C5 .:5", { largo: 0.8 });
    golpes(n, "chasquido", 0.4, p, `${"....X.......X...".repeat(3)}....X...........${"....X.......X...".repeat(2)}`);
    golpes(n, "bombo", 0.46, p, `X.......X.......X.....x.X.......X.....x.X.......X.......X.......${"X.....x.X.x.....".repeat(2)}`);
    golpes(n, "platillo", 0.075, p, `${"X..xX..xX..xX..x".repeat(3)}X..xX..x........${"X..xX..xX..xX..x".repeat(2)}`);
    golpes(n, "palma", 0.2, p, `${".".repeat(64)}${"....X.......X...".repeat(2)}`); golpes(n, "madera", 0.12, p, `${"..........x..x..".repeat(3)}............x.xx${"..x.......x..x..".repeat(2)}`);
  },
  // Himno que sube: una pregunta de tres notas que la flauta hace y toda la orquesta contesta. Calla antes de los 10 y ahí amanece.
  cielo: (n) => {
    const p = CICLO / 96, arpa = (a, b, c, d) => `${a} ${b} ${c} ${d} ${c} ${b} ${c} ${b}`;
    voz(n, "piano", 0.17, p, `${arpa("D3", "A3", "D4", "F#4")} ${arpa("D3", "B3", "D4", "G4")} | ${arpa("B2", "F#3", "B3", "D4")} ${arpa("G2", "D3", "B3", "D4")} | ${arpa("D3", "A3", "D4", "F#4")} ${arpa("A2", "E3", "A3", "C#4")} | ${arpa("G2", "D3", "B3", "D4")} A2:2 E3:2 .:4 | ${arpa("D3", "A3", "D4", "F#4")} ${arpa("B2", "F#3", "B3", "D4")} | ${arpa("G2", "D3", "B3", "D4")} A2 E3 A3 C#4 E4 C#4 A3 E3`, { largo: 2.4 });
    voz(n, "flauta", 0.115, p, "D5:3 A5:5 F#5:2 E5:2 D5:4 | B4:3 F#5:5 E5:2 D5:2 B4:4 | .:16 | .:16 | F#6:6 E6:2 D6:4 A5:4 | B5:4 D6:4 C#6:4 A5:4");
    voz(n, "cuerdas", 0.062, p, ".:16 | D4+F#4:8 D4+G4:8 | A4+D5:3 F#4+A4:5 A4+D5:2 G4+B4:2 A4+C#5:4 | B4+D5:6 D5+G5:2 C#5+E5:3 .:5 | A4+D5+A5:6 A4+G5:2 B4+F#5:4 F#4+D5:4 | G4+D5:4 B4+G5:4 A4+E5:4 C#5+A5:4", { largo: 1.02 });
    voz(n, "chelo", 0.13, p, ".:16 | B2:8 G2:8 | D3:3 A3:5 C#3:2 E3:2 A3:4 | G3:6 B3:2 A3:3 .:5 | D3:3 A3:3 F#3:2 B2:3 F#3:3 D3:2 | G2:3 D3:3 B3:2 A2:3 E3:3 C#3:2");
    voz(n, "pad", 0.038, p, "D3+A3+F#4:8 G3+B3+D4:8 | B2+F#3+D4:8 G2+D3+B3:8 | D3+A3+F#4:8 A2+E3+C#4:8 | G2+D3+B3:8 A2+E3+A3:8 | D3+A3+F#4:8 B2+F#3+D4:8 | G2+D3+B3:8 A2+E3+C#4:8", { largo: 1.04 });
    voz(n, "metales", 0.105, p, ".:32 | D3+A3+D4:7 . A2+E3+C#4:7 . | G2+D3+B3:7 . A2+E3:3 .:5 | D3+A3+D4+F#4:8 B2+F#3+D4:7 . | G2+D3+B3+D4:8 A2+E3+A3+C#4:7 .", { largo: 1 });
    voz(n, "bajo", 0.24, p, ".:16 | B1:8 G1:8 | D2:8 A1:8 | G1:8 A1:3 .:5 | D1:8 B1:8 | G1:8 A1:8"); voz(n, "celesta", 0.07, p, ".:16 | .:16 | .:16 | .:8 A5 C#6 E6 A6 .:4 | D6 F#6 A6 D7 A6 F#6 D6 A5 B5 D6 F#6 B6 F#6 D6 B5 F#5 | G5 B5 D6 G6 D6 B5 G5 D5 A5 C#6 E6 A6 E6 . . .");
    golpes(n, "taiko", 0.6, p, `................${"........x.......X.......X...x.xx".slice(0, 16)}X.....x.X...x...X..x..X.X.x.....X..x..X.X...x.xxX..x..X.X.x.xXXX`);
    golpes(n, "bombo", 0.44, p, `${".".repeat(32)}X.......X.......X.......X.......X...x...X...x...X...x...X.......`); golpes(n, "caja", 0.10, p, `${".".repeat(32)}..x.x.xx..x.x.xx..x.x.xx........${"..x.x.xxX.x.x.xx".repeat(2)}`);
    golpes(n, "platillo", 0.13, p, `${".".repeat(32)}X...............................X.......X.......X.......X.......`);
  },
  abismo: (n) => {
    const p = CICLO / 96, r = (a, v) => Array(v).fill(a).join(" ");
    voz(n, "chelo", 0.17, p, `.:16 | ${r("D3 D3 F3 D3 A3 D3 F3 D3", 2)} | ${r("A#2 D3 F3 D3 A#3 D3 F3 D3", 2)} | ${r("G2 D3 G3 D3 A#3 D3 G3 D3", 1)} A2 C#3 E3 A3 . . . . | ${r("D3 D3 F3 D3 A3 D3 F3 D3", 2)} | A#2 D3 F3 D3 A#3 D3 F3 D3 A2 C#3 E3 C#3 A3 C#3 E3 A3`, { largo: 0.6 });
    voz(n, "sinte", 0.10, p, ".:32 | D2:2 D2:2 F2:2 D2:2 A#1:2 A#1:2 D2:2 F2:2 | G1:2 G1:2 A#1:2 D2:2 A1:2 C#2:2 .:4 | D2 D3 D2 D3 F2 D3 D2 D3 D2 D3 D2 D3 A2 D3 F2 D3 | A#1 D3 A#1 D3 F2 D3 A#1 D3 A1 C#3 A1 C#3 E2 A2 C#3 E3", { largo: 0.7 });
    voz(n, "bajo", 0.26, p, "D1:16 | D2:16 | A#1:8 A#1:8 | G1:8 A1:4 .:4 | D2:8 D2:4 F2:4 | A#1:8 A1:8");
    voz(n, "pad", 0.040, p, "D3+A3+D4:16 | D3+F3+A3:16 | A#2+D3+F3:16 | G2+D3+A#3:8 A2+C#3+E3:4 .:4 | D3+A3+F4:16 | A#2+F3+D4:8 A2+E3+C#4:8", { largo: 1.02 });
    voz(n, "metales", 0.13, p, ".:32 | D2+A2+D3:6 .:2 A#1+F2+D3:6 .:2 | G1+D2+A#2:6 .:6 .:4 | D2+A2+D3+F3:10 F2+C3+F3:6 | A#1+F2+D3+F3:8 A1+E2+C#3+E3:7 .", { largo: 1.0 });
    voz(n, "cuerdas", 0.085, p, ".:16 | .:8 A4:4 A#4:4 | A4:6 F4:2 D4:8 | D5:4 C#5:4 A4:3 .:5 | D5:6 E5:2 F5:4 A5:4 | A#5:6 A5:2 G5:4 E5:4");
    golpes(n, "taiko", 0.62, p, `X.......x.......X.....x.X...x.xxX...x.X.X...x.xxX..x..X.X.x.....X..x..X.x.X.X.xxX..x..X.X.xxXXXX`);
    golpes(n, "bombo", 0.5, p, `${".".repeat(32)}X...x...X...x...X...x...X.......${"X...X...X...X...".repeat(2)}`);
    golpes(n, "caja", 0.17, p, `${".".repeat(32)}....x.......x.x.....x..x........${"....X..x....X.xx".repeat(2)}`); golpes(n, "madera", 0.06, p, `${"x.x.x.x.x.x.x.x.".repeat(3)}x.x.x.x.x.x.....${"x.x.x.x.x.x.x.x.".repeat(2)}`);
  },
  // Golpe maestro, compuesto para Pato Millonario: swing de película de robos, con bajo que baja a escondidas y chasquidos.
  bolsa: (n) => {
    const p = CICLO / 72, canto = "D5:2 F5 A5:3 .:2 G#5 A5:3 | .:2 A5 C#6:2 A5 F5:3 .:3 | C6:2 A5 F5:2 A5 C6:3 .:3 | .:2 B5 G#5:2 F5 D5:3 .:3 | D5:2 G5 Bb5:2 D6 C6:2 Bb5 A5:2 G5 | A5:3 G5:2 E5 C#5:3 A4:3";
    voz(n, "contrabajo", 0.62, p, "D2:3 F2:3 A2:3 F2:3 | C#2:3 F2:3 A2:3 F2:3 | C2:3 F2:3 A2:3 F2:3 | B1:3 F2:3 G#2:3 B2:3 | A#1:3 D2:3 G2:3 A#2:3 | A1:3 C#2:3 E2:3 G2:2 C#2", { largo: 0.85 });
    voz(n, "pizzicato", 0.34, p, canto.replaceAll("Bb", "A#")); voz(n, "electrico", 0.17, p, canto.replaceAll("Bb", "A#"), { largo: 1.3 });
    voz(n, "flauta", 0.075, p, ".:24 | C6:2 A5 F5:2 A5 C6:3 .:3 | .:12 | D6:2 G6 A#6:2 D7 C7:2 A#6 A6:2 G6 | .:12", { largo: 0.8 });
    voz(n, "metales", 0.075, p, ".:8 D4+F4+A4 .:3 | .:8 C#4+F4+A4 .:3 | C4+F4+A4 .:5 C4+F4+A4 .:5 | B3+F4+G#4 .:7 B3+F4+G#4 .:3 | D4+G4+A#4+D5:3 .:5 D4+G4+A#4 .:3 | C#4+E4+G4+A4:2 .:3 C#4+E4+G4+A4 .:2 C#4+E4+G4+A4:2 .:2", { largo: 0.7 });
    voz(n, "saxo", 0.06, p, "D3:12 | C#3:12 | C3:12 | B2:12 | A#2:12 | A2:9 .:3", { largo: 0.9 });
    golpes(n, "chasquido", 0.5, p, "...X.....X..", 6); golpes(n, "platillo", 0.13, p, "X..X.xX..X.x", 6); golpes(n, "bombo", 0.4, p, "X.....x.....", 6); golpes(n, "madera", 0.12, p, ".....x.....x", 6);
    golpes(n, "caja", 0.24, p, `${".".repeat(42)}xxxXXX${".".repeat(18)}xXXXXX`); golpes(n, "taiko", 0.4, p, `${".".repeat(48)}X`);
  },
  // Blues de cantina, compuesto para Jack Daniel's: doce compases con ritmo arrastrado, guitarra, armónica y piano.
  cantina: (n) => {
    const p = CICLO / 72, va = "A D A A D D A A E D A E".split(" "), raiz = { A: ["A2", "E3", "F#3", "G3"], D: ["D3", "A3", "B3", "C4"], E: ["E3", "B3", "C#4", "D4"] };
    voz(n, "guitarra", 0.21, p, va.map((c) => { const [r, q, s, m] = raiz[c]; return `${r}+${q}:2 ${r}+${q} ${r}+${s}:2 ${r}+${m}`; }).join(" "), { largo: 0.8 });
    voz(n, "contrabajo", 0.55, p, "A1:3 C#2:2 E2 | D2:3 F#2:2 A2 | A2:3 G2:2 E2 | A1:3 C#2:3 | D2:3 F#2:2 A2 | C3:3 B2:2 A2 | A1:3 E2:2 F#2 | G2:3 E2:3 | E2:3 G#2:2 B2 | D2:3 F#2:2 A2 | A1:3 C#2:2 E2 | E2:3 E2:2 G#1", { largo: 1 });
    voz(n, "armonica", 0.12, p, ".:2 E5 G5:2 A5 | A5:3 G5:2 E5 | D5:2 C5 A4:3 | .:6 | .:2 A5 C6:2 A5 | G5:2 A5 G5 E5 D5 | C5:2 A4 C5:3 | A4:3 .:3 | B4:2 D5 E5:3 | A5:2 G5 E5 D5 C5 | A4:6 | .:3 G5:2 G#5", { largo: 0.9 });
    voz(n, "piano", 0.12, p, ".:18 | A5+C5 A5+C#5 A5+C#5 A5+C#5 E5 C5 | .:18 | A5 G5 E5 D#5 D5 C5 | .:18 | B4+E5 . B4+E5 B4+D5 . E5", { largo: 0.8 });
    voz(n, "metales", 0.05, p, ".:48 | G#4+B4+D5:2 .:4 | F#4+A4+C5:2 .:4 | A4+C#5+G5:5 . | G#4+B4+E5:2 .:4", { largo: 0.9 });
    golpes(n, "bombo", 0.62, p, "X....x......", 6); golpes(n, "caja", 0.34, p, "...X.....X..", 6); golpes(n, "palma", 0.26, p, "...X.....X..", 6); golpes(n, "platillo", 0.13, p, "X.xX.x", 12);
    golpes(n, "caja", 0.26, p, `${".".repeat(66)}xxxXXX`);
  },
  // Barrio, compuesto para Mickey Grafiti: ritmo de barda con piano eléctrico, contrabajo y un gancho de metales.
  grafiti: (n) => {
    const p = CICLO / 96;
    const re = "D3+F3+A3+C4", si = "Bb2+D3+F3+A3", sol = "Bb2+D3+F3+G3", la = "C#3+E3+G3+Bb3";
    const toca = (a, b = a) => `${a}:3 .:3 ${a}:2 .:2 ${b}:3 .:3`;
    voz(n, "electrico", 0.13, p, [toca(re), toca(si), toca(sol), toca(la), toca(re), toca(sol, la)].join(" "), { largo: 1.2 });
    const grave = "D2:3 .:3 D2 . A1:2 C2:2 D2:2 .:2 | Bb1:3 .:3 Bb1 . F2:2 D2:2 Bb1:2 .:2 | G1:3 .:3 G1 . D2:2 F2:2 G2:2 .:2 | A1:3 .:3 A1 . E2:2 G2:2 A2 G2 E2 C#2 | D2:3 .:3 D2 . A1:2 C2:2 D2:2 .:2 | G1:3 .:3 G1 . A1:2 C#2:2 E2:2 A1:2";
    voz(n, "contrabajo", 0.5, p, grave); voz(n, "triangulo", 0.3, p, grave, { largo: 1.05 });
    const gancho = "D5:2 . D5 F5:2 D5 . C5 D5 . A4:3 .:2 | .:2 F4 A4 C5:2 D5 . F5 E5 . C5:3 .:2 | D5:2 . D5 G5:2 F5 . D5 F5 . D5:3 .:2 | E5:2 . C#5 G5:2 E5 . Bb5 A5 G5 E5 C#5 A4 . . | D5:2 . D5 F5:2 D5 . A5 G5 . F5:3 .:2 | G5:2 F5 D5 Bb4:2 D5 . C#5 E5 G5 Bb5 A5:2 .:2";
    voz(n, "metales", 0.062, p, gancho, { largo: 0.7 }); voz(n, "celesta", 0.07, p, gancho);
    voz(n, "metales", 0.05, p, ".:64 | F5+A5:2 .:4 F5 . .:2 F5+A5 .:5 | .:16", { largo: 0.6 });
    golpes(n, "bombo", 0.72, p, "X.....xX..X.....", 6); golpes(n, "caja", 0.42, p, "....X.......X..x", 5); golpes(n, "caja", 0.42, p, `${".".repeat(80)}....X.......XxxX`);
    golpes(n, "platillo", 0.13, p, "X.x.X.xxX.x.X.x.", 6); golpes(n, "chasquido", 0.3, p, "....X.......X...", 6);
    golpes(n, "rasguno", 0.26, p, `${".".repeat(12)}X.x.${".".repeat(28)}Xx.X${".".repeat(28)}x.Xx${".".repeat(12)}`);
  },
};
export const CON_MUSICA = Object.keys(PARTITURAS);
export const notasDe = (nombre) => { const n = []; PARTITURAS[nombre](n); return n; };

// Notas de instrumentos que se pulsan o golpean: se calculan una vez y se reutilizan.
const RITMO = 32000;
const PULSADOS = {
  piano: { dura: 2.6, hacer: (f, i, e) => { let v = 0; for (let k = 1; k <= 7; k++) { const g = k * Math.sqrt(1 + 0.0004 * k * k); if (f * g < 9000) v += Math.sin(6.2832 * f * g * i) * k ** -1.35 * Math.exp(-i * (0.9 + 0.55 * k) * (f / 260) ** 0.45); } return v * 0.62 * Math.min(1, i * 260) + e * 0.12 * Math.exp(-i * 190); } },
  celesta: { dura: 1.8, hacer: (f, i) => (Math.sin(6.2832 * f * i) * Math.exp(-i * 2.6) + 0.28 * Math.sin(6.2832 * f * 4 * i) * Math.exp(-i * 9)) * Math.min(1, i * 500) },
  electrico: { dura: 2.4, hacer: (f, i) => (Math.sin(6.2832 * f * i + 1.1 * Math.exp(-i * 3.2) * Math.sin(6.2832 * f * i)) * Math.exp(-i * 1.5) + 0.12 * Math.sin(6.2832 * f * 7 * i) * Math.exp(-i * 14)) * Math.min(1, i * 300) * (1 + 0.16 * Math.sin(i * 30)) },
  koto: { cuerda: 0.9965, brillo: 0.86, dura: 2.2 },
  guitarra: { cuerda: 0.992, brillo: 0.5, dura: 1.1 },
  pizzicato: { cuerda: 0.982, brillo: 0.34, dura: 0.8 },
  contrabajo: { cuerda: 0.99, brillo: 0.22, dura: 1.2 },
};
const PERCUSION = {
  bombo: [0.4, (i) => Math.sin(6.2832 * (46 * i + 3.4 * (1 - Math.exp(-i * 32)))) * Math.exp(-i * 9)],
  caja: [0.3, (i, r) => (r * 0.8 * Math.exp(-i * 17) + 0.5 * Math.sin(1190 * i) * Math.exp(-i * 24))],
  chasquido: [0.12, (i, r) => (r * 0.5 + Math.sin(14500 * i) * 0.6) * Math.exp(-i * 70)],
  platillo: [0.14, (i, r, b) => (r - b) * 0.55 * Math.exp(-i * 38)],
  taiko: [1.3, (i, r) => (Math.sin(6.2832 * (62 * i + 1.7 * (1 - Math.exp(-i * 24)))) * Math.exp(-i * 3.6) + 0.35 * Math.sin(6.2832 * 101 * i) * Math.exp(-i * 9) + r * 0.3 * Math.exp(-i * 60))],
  // Disco que se frena y regresa bajo la aguja.
  rasguno: [0.17, (i, r) => { const v = Math.sin(18.5 * i * 2); return (Math.sin(260 * Math.cos(37 * i)) * 0.5 + r * 0.5 * Math.abs(v)) * Math.sin(Math.PI * Math.min(1, i / 0.17)) * 0.8; }],
  conga: [0.32, (i, r) => (Math.sin(6.2832 * (205 * i + 0.9 * (1 - Math.exp(-i * 40)))) * Math.exp(-i * 14) + r * 0.22 * Math.exp(-i * 130))],
  palma: [0.1, (i, r) => (Math.sin(6.2832 * 330 * i) * 0.6 + r * 0.6) * Math.exp(-i * 52)],
  cencerro: [0.24, (i) => (Math.sign(Math.sin(6.2832 * 562 * i)) + Math.sign(Math.sin(6.2832 * 845 * i))) * 0.3 * Math.exp(-i * 21)],
  madera: [0.1, (i) => (Math.sin(6200 * i) + 0.6 * Math.sin(9900 * i)) * Math.exp(-i * 62)],
};
// Instrumentos que se sostienen: ondas de sierra filtradas, con su ataque y su vibrato.
const SOSTENIDOS = {
  cuerdas: { onda: "sawtooth", desafina: [-9, 8], filtro: 2300, ataque: 0.07, suelta: 0.22, vibrato: 9 },
  chelo: { onda: "sawtooth", desafina: [-5, 5], filtro: 900, ataque: 0.08, suelta: 0.2, vibrato: 7 },
  acordeon: { onda: "sawtooth", desafina: [-8, 7], filtro: 2300, ataque: 0.03, suelta: 0.06, vibrato: 0 },
  flauta: { onda: "triangle", desafina: [0], filtro: 4200, ataque: 0.04, suelta: 0.1, vibrato: 10 },
  bambu: { onda: "triangle", desafina: [0, 4], filtro: 2600, ataque: 0.16, suelta: 0.3, vibrato: 24, aire: 0.5 },
  sinte: { onda: "sawtooth", desafina: [-6, 6], filtro: 700, abre: 3600, ataque: 0.004, suelta: 0.09, vibrato: 0 },
  bajo: { onda: "sawtooth", desafina: [0], filtro: 240, abre: 900, ataque: 0.006, suelta: 0.05, vibrato: 0 },
  armonica: { onda: "square", desafina: [-6, 6], filtro: 2300, abre: 3400, ataque: 0.045, suelta: 0.08, vibrato: 26, aire: 0.06 },
  saxo: { onda: "sawtooth", desafina: [0, 4], filtro: 1500, abre: 2600, ataque: 0.035, suelta: 0.09, vibrato: 16, aire: 0.12 },
  pulso: { onda: "square", desafina: [0], filtro: 5200, ataque: 0.003, suelta: 0.05, vibrato: 7 },
  triangulo: { onda: "triangle", desafina: [0], filtro: 1800, ataque: 0.005, suelta: 0.06, vibrato: 0 },
  metales: { onda: "sawtooth", desafina: [-7, 6], filtro: 1700, abre: 4200, ataque: 0.012, suelta: 0.08, vibrato: 0 },
  lider: { onda: "square", desafina: [-5, 5], filtro: 1900, ataque: 0.03, suelta: 0.35, vibrato: 12 },
  pad: { onda: "sawtooth", desafina: [-12, 11], filtro: 1100, ataque: 0.7, suelta: 0.9, vibrato: 0 },
};
const LADO = { armonica: 0.14, conga: -0.3, palma: -0.22, cencerro: 0.28, celesta: 0.35, flauta: 0.3, guitarra: -0.35, koto: -0.12, chelo: -0.25, electrico: -0.15, platillo: 0.3, madera: 0.4, pizzicato: 0.2, sinte: 0.12 };

const guardados = new WeakMap(); // las muestras ya calculadas de cada contexto de audio

export function crearMusica(ctx, destino, nombre) {
  const notas = notasDe(nombre);
  if (!guardados.has(ctx)) guardados.set(ctx, new Map());
  const muestras = guardados.get(ctx);
  const muestra = (clave, segundos, llenar) => {
    if (!muestras.has(clave)) { const b = ctx.createBuffer(1, Math.ceil(segundos * RITMO), RITMO); llenar(b.getChannelData(0)); muestras.set(clave, b); }
    return muestras.get(clave);
  };
  const apagar = (d) => { const cola = Math.min(d.length, 1600); for (let i = 0; i < cola; i++) d[d.length - 1 - i] *= i / cola; };
  const sala = ctx.createConvolver(), nivelSala = ctx.createGain();
  sala.buffer = (() => { const largo = Math.ceil(2.2 * ctx.sampleRate), b = ctx.createBuffer(2, largo, ctx.sampleRate); for (const c of [0, 1]) { const d = b.getChannelData(c); let v = 0; for (let i = 0; i < largo; i++) { v += (Math.random() * 2 - 1 - v) * 0.45; d[i] = v * (1 - i / largo) ** 3.2; } } return b; })();
  nivelSala.gain.value = 0.3;
  sala.connect(nivelSala).connect(destino);

  const salidaDe = (t, g, grupo, instrumento) => {
    let fin = g;
    if (ctx.createStereoPanner && LADO[instrumento]) { fin = ctx.createStereoPanner(); fin.pan.value = LADO[instrumento]; g.connect(fin); }
    fin.connect(grupo);
  };
  const tocarMuestra = (t, buffer, ritmo, volumen, dura, grupo, instrumento) => {
    const f = ctx.createBufferSource(), g = ctx.createGain();
    f.buffer = buffer; f.playbackRate.value = ritmo;
    g.gain.setValueAtTime(volumen, t);
    if (dura) { g.gain.setValueAtTime(volumen, t + dura); g.gain.setTargetAtTime(0, t + dura, 0.12); }
    f.connect(g); salidaDe(t, g, grupo, instrumento);
    f.start(t); if (dura) f.stop(t + dura + 0.7);
  };
  const golpeada = (instrumento) => {
    const [largo, hacer] = PERCUSION[instrumento];
    return muestra(instrumento, largo, (d) => { let b = 0; for (let i = 0; i < d.length; i++) { const r = Math.random() * 2 - 1; d[i] = hacer(i / RITMO, r, b); b = r; } apagar(d); });
  };
  const pulsada = (instrumento, m) => {
    const p = PULSADOS[instrumento];
    // Una muestra cada tres semitonos; las de en medio se afinan al tocarlas.
    const base = Math.round(m / 3) * 3, f = hz(base), vuelta = Math.round(RITMO / f + 0.5);
    const buffer = muestra(`${instrumento}${base}`, p.dura, (d) => {
      if (p.cuerda) {
        // Cuerda pulsada: un tirón de ruido que da vueltas y se va redondeando.
        const cuerda = new Float32Array(vuelta); let v = 0, tope = 0;
        for (let i = 0; i < vuelta; i++) { v += (Math.random() * 2 - 1 - v) * p.brillo; cuerda[i] = v; }
        const medio = cuerda.reduce((a, b) => a + b, 0) / vuelta;
        for (let i = 0; i < vuelta; i++) tope = Math.max(tope, Math.abs(cuerda[i] -= medio));
        for (let i = 0, k = 0; i < d.length; i++) { const sig = k + 1 === vuelta ? 0 : k + 1; d[i] = cuerda[k] / tope; cuerda[k] = (cuerda[k] + cuerda[sig]) * 0.5 * p.cuerda ** (110 / f); k = sig; }
      } else for (let i = 0; i < d.length; i++) d[i] = p.hacer(f, i / RITMO, Math.random() * 2 - 1);
      apagar(d);
    });
    return { buffer, ritmo: hz(m) / (p.cuerda ? RITMO / (vuelta - 0.5) : f) };
  };
  function nota([instrumento, , m, dura, volumen], t, grupo) {
    if (PERCUSION[instrumento]) return tocarMuestra(t, golpeada(instrumento), 1, volumen, 0, grupo, instrumento);
    if (PULSADOS[instrumento]) {
      const { buffer, ritmo } = pulsada(instrumento, m);
      return tocarMuestra(t, buffer, ritmo, volumen, Math.min(dura, PULSADOS[instrumento].dura), grupo, instrumento);
    }
    const s = SOSTENIDOS[instrumento], g = ctx.createGain(), filtro = ctx.createBiquadFilter(), fin = t + Math.max(dura, s.ataque + 0.02);
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(s.abre ?? s.filtro, t);
    if (s.abre) filtro.frequency.setTargetAtTime(s.filtro, t, 0.09);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volumen, t + s.ataque);
    g.gain.setValueAtTime(volumen, fin);
    g.gain.setTargetAtTime(0, fin, s.suelta / 3);
    let vaiven = null;
    if (s.vibrato && dura > 0.25) { vaiven = ctx.createOscillator(); const cuanto = ctx.createGain(); vaiven.frequency.value = 5.3; cuanto.gain.setValueAtTime(0, t); cuanto.gain.linearRampToValueAtTime(s.vibrato, t + 0.35); vaiven.connect(cuanto); vaiven.start(t); vaiven.stop(fin + s.suelta); vaiven.salida = cuanto; }
    for (const desafina of s.desafina) { const o = ctx.createOscillator(); o.type = s.onda; o.frequency.value = hz(m); o.detune.value = desafina; vaiven?.salida.connect(o.detune); o.connect(filtro); o.start(t); o.stop(fin + s.suelta + 0.05); }
    if (s.aire) {
      const a = ctx.createBufferSource(), banda = ctx.createBiquadFilter(), ga = ctx.createGain();
      a.buffer = muestra("aire", 2, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }); a.loop = true;
      banda.type = "bandpass"; banda.frequency.value = hz(m) * 2; banda.Q.value = 3; ga.gain.value = s.aire;
      a.connect(banda).connect(ga).connect(g); a.start(t); a.stop(fin + s.suelta);
    }
    filtro.connect(g); salidaDe(t, g, grupo, instrumento);
  }

  // Calcular los instrumentos toma tiempo y detendría la imagen: se hace de uno en uno, en el orden en que
  // suenan y soltando el hilo entre cada uno.
  const faltan = [...new Map([...notas].sort((a, b) => a[1] - b[1]).filter(([i]) => PERCUSION[i] || PULSADOS[i]).map((n) => [PERCUSION[n[0]] ? n[0] : n[0] + Math.round(n[2] / 3), n])).values()];
  const preparar = () => {
    const n = faltan.shift();
    if (!n || ctx.state === "closed") return;
    if (PERCUSION[n[0]]) golpeada(n[0]); else pulsada(n[0], n[2]);
    setTimeout(preparar, 4);
  };
  if (!ctx.startRendering) setTimeout(preparar, 0);

  let grupo = null, hasta = 0;
  const callar = (t) => { if (grupo) { const g = grupo; g.gain.setTargetAtTime(0, t, 0.04); setTimeout(() => g.disconnect(), 900); grupo = null; } hasta = 0; };
  return {
    callar,
    // Toca un tramo. Si ya hay música en ese momento (varios cuadros piden a la vez) no la encima.
    tramo(t, n) {
      if (t < hasta - 0.5) return;
      hasta = t + TRAMO;
      if (!grupo) { grupo = ctx.createGain(); grupo.connect(destino); grupo.connect(sala); }
      const inicio = (n * TRAMO) % CICLO;
      for (const x of notas) if (x[1] >= inicio - 1e-6 && x[1] < inicio + TRAMO - 1e-6) nota(x, Math.max(ctx.currentTime, t + x[1] - inicio), grupo);
    },
  };
}
