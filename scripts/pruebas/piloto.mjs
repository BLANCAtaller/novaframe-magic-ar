/** Piloto de las pruebas: juega decente, no perfecto. Sin imports para poder mandarlo al navegador. */
export function crearPiloto(J, ARENA) {
  let ladoAnt = {};
  const huye = [0, 0];
  return (i) => {
    const E = J.estado(), h = E.heroes[i];
    if (!h || h.caido) return { x: 0, z: 0, mag: 0 };
    const ir = (x, z) => {
      const d = Math.hypot(x, z) || 1;
      if (d < 0.12) return { x: 0, z: 0, mag: 0 };
      let ux = x / d, uz = z / d;
      // Rodea los obstáculos del camino.
      for (const o of E.obstaculos) {
        const ox = o.x - h.x, oz = o.z - h.z, l = ox * ux + oz * uz, lat = ox * -uz + oz * ux;
        if (l > 0 && l < o.r + 1.1 && l < d && Math.abs(lat) < o.r + 0.5) { const s = (ladoAnt[o.id] ||= lat > 0 ? -1 : 1); const nx = -uz * s, nz = ux * s; ux = ux * 0.25 + nx; uz = uz * 0.25 + nz; break; }
      }
      const n = Math.hypot(ux, uz) || 1;
      return { x: ux / n, z: uz / n, mag: 1 };
    };
    if (E.reloj % 6 < 0.05) ladoAnt = {};
    if (E.estadoSala === 'puerta') return ir(-h.x, -ARENA.z - 1.2 - h.z);
    // Esquivar.
    let ex = 0, ez = 0;
    for (const g of E.enemigos) {
      if (g.tipo === 'ladron' || g.tipo === 'nudo' || g.oculto) continue;
      const dx = h.x - g.x, dz = h.z - g.z, d = Math.hypot(dx, dz) || 0.01, lim = 1.35 + g.r;
      if (d < lim) { ex += dx / d; ez += dz / d; }
      const J2 = g.jefe;
      if (J2 && (g.aviso || J2.fase === 'rueda') && J2.dx !== undefined) { const px = -J2.dz, pz = J2.dx, l = dx * px + dz * pz; if (Math.abs(l) < 2.2) { ex += px * Math.sign(l || 1) * 2; ez += pz * Math.sign(l || 1) * 2; } }
      if (g.rayo && h.clave !== 'matias') { const px = -g.rayo.dz, pz = g.rayo.dx, l = dx * px + dz * pz; if (Math.abs(l) < 1.4) { ex += px * Math.sign(l || 1) * 2; ez += pz * Math.sign(l || 1) * 2; } }
      if (g.rayo && h.clave === 'matias' && !(ex || ez) && h.lupa <= 0) return { x: 0, z: 0, mag: 0 };
    }
    for (const b of E.balas) { const dx = h.x - b.x, dz = h.z - b.z, v = Math.hypot(b.vx, b.vz) || 1, l = (dx * b.vx + dz * b.vz) / v, lat = (dx * -b.vz + dz * b.vx) / v; if (l > 0 && l < 2 && Math.abs(lat) < 0.7) { ex += (-b.vz / v) * Math.sign(lat || 1); ez += (b.vx / v) * Math.sign(lat || 1); } }
    for (const p of E.peligros) {
      if (p.t > 0.75) continue; // no reacciona al instante
      if (p.forma === 'circulo') { const dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz) || 0.01; if (d < p.r + 0.6) { ex += (dx / d) * 1.5; ez += (dz / d) * 1.5; } }
      else { const dx = h.x - p.x, dz = h.z - p.z, k = dx * p.dx + dz * p.dz, lat = dx * -p.dz + dz * p.dx; if (k > -0.5 && k < p.largo + 0.5 && Math.abs(lat) < p.ancho + 0.6) { ex += -p.dz * Math.sign(lat || 1) * 1.5; ez += p.dx * Math.sign(lat || 1) * 1.5; } }
    }
    // Peligro: de 16 rumbos toma el que deja más aire, sin arrinconarse.
    // Nadie huye sin parar: cada tanto se planta y dispara.
    if (ex || ez) {
      huye[i]++;
      const pegado = E.enemigos.some((g) => !g.oculto && g.tipo !== 'nudo' && Math.hypot(g.x - h.x, g.z - h.z) < g.r + 0.95) || E.peligros.some((p) => p.t < 0.6);
      if (huye[i] > 80 && (!pegado || huye[i] > 150)) { if (huye[i] % 45 === 0) huye[i] = 0; return { x: 0, z: 0, mag: 0 }; }
      let mejor = null, nota = -1e9;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, ux = Math.cos(a), uz = Math.sin(a), x = h.x + ux * 1.5, z = h.z + uz * 1.5;
        let n = (ux * ex + uz * ez) * 0.5;
        if (Math.abs(x) > ARENA.x - 0.5 || z < E.tope + 0.5 || z > ARENA.z - 0.5) n -= 6;
        n -= (Math.abs(x) / ARENA.x) ** 4 * 1.5 + (Math.abs(z - (E.tope + ARENA.z) / 2) / ((ARENA.z - E.tope) / 2)) ** 4 * 1.5;
        for (const o of E.obstaculos) if (Math.hypot(o.x - x, o.z - z) < o.r + 0.5) n -= 5;
        for (const g of E.enemigos) if (!g.oculto && g.tipo !== 'nudo' && g.tipo !== 'ladron') n -= 3.2 / Math.max(0.3, Math.hypot(g.x - x, g.z - z) - g.r) ** 1.4;
        for (const b of E.balas) n -= 1 / Math.max(0.3, Math.hypot(b.x + b.vx * 0.25 - x, b.z + b.vz * 0.25 - z));
        if (n > nota) { nota = n; mejor = [ux, uz]; }
      }
      return { x: mejor[0], z: mejor[1], mag: 1 };
    }
    const otro = E.heroes[1 - i];
    if (otro.caido && !E.enemigos.some((g) => g.tipo !== 'nudo' && Math.hypot(g.x - otro.x, g.z - otro.z) < 2)) return Math.hypot(otro.x - h.x, otro.z - h.z) < 1.2 ? { x: 0, z: 0, mag: 0 } : ir(otro.x - h.x, otro.z - h.z);
    const red = E.trampas.find((q) => !q.bueno && q.cae <= 0 && Math.hypot(q.x - h.x, q.z - h.z) < q.r);
    if (red) return Math.abs(h.x) > ARENA.x - 0.9 ? ir(-h.x, (h.z - red.z) * 2) : ir(h.x - red.x, h.z - red.z);
    const pr = E.premios.filter((p) => p.z > E.tope).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
    if (pr && h.vida < h.vidaMax * 0.7) return ir(pr.x - h.x, pr.z - h.z);
    if (E.enemigos.some((g) => g.refleja)) return ir(Math.cos(E.reloj * 1.5) * 3 - h.x, Math.sin(E.reloj * 1.5) * 3 + 3 - h.z);
    const O = E.objetivo;
    if (O?.estado === 'pasar') { const Z = E.zonas[E.acto + 1]; return ir(-h.x * 0.3, Z.z1 - 2.5 - h.z); }
    if (E.circulo && E.circulo.t < E.circulo.dura && Math.hypot(E.circulo.x - h.x, E.circulo.z - h.z) > E.circulo.r * 0.6) return ir(E.circulo.x - h.x, E.circulo.z - h.z);
    const gatos = E.enemigos.filter((g) => !g.aparece && !g.oculto && g.tipo !== 'nudo').length;
    if (E.luces.length && (gatos < 4 || E.esJefe)) { const l = E.luces.filter((q) => !q.hecha).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0]; if (l) { const d = Math.hypot(l.x - h.x, l.z - h.z); return d < 0.8 ? { x: 0, z: 0, mag: 0 } : ir(l.x - h.x, l.z - h.z); } }
    if (gatos < 3 && E.migas.length && E.pista && !E.pista.hallada) { const q = E.migas.find((x) => !x.comida) || E.pista; return ir(q.x - h.x, q.z - h.z); }
    // Nadie a tiro: acercarse.
    const v = E.enemigos.filter((g) => !g.aparece).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
    if (v && (Math.hypot(v.x - h.x, v.z - h.z) > 8.5 || v.oculto)) return ir(v.x - h.x, v.z - h.z);
    if (v) {
      // Un obstáculo tapa el tiro: moverse de lado.
      const dx = v.x - h.x, dz = v.z - h.z, d = Math.hypot(dx, dz) || 1;
      if (E.obstaculos.some((o) => { const ox = o.x - h.x, oz = o.z - h.z, l = (ox * dx + oz * dz) / d; return l > 0 && l < d && Math.abs((ox * -dz + oz * dx) / d) < o.r + 0.25; })) return ir(-dz + dx * 0.4, dx + dz * 0.4);
    }
    return { x: 0, z: 0, mag: 0 };
  };
}
