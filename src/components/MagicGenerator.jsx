"use client";

import React, { useState, useRef, useSyncExternalStore } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { ALL_PIECES_ID, MAGIC_PIECES } from "@/config/magic-registry";
import { Download, Printer, Copy, Check, Sparkles, Layout } from "lucide-react";
import { motion } from "framer-motion";

// El primero es el que va con todos los pedidos: un solo QR que reconoce cualquier cuadro.
// La medida ya no viaja en el enlace, porque la cámara mide sola el borde de cada pieza.
const OPTIONS = [
  { id: ALL_PIECES_ID, name: "Todos los cuadros (QR único)", path: "/magic/" },
  ...MAGIC_PIECES.map(({ id, name }) => ({ id, name, path: `/magic/${id}/` })),
];

const subscribeToNothing = () => () => {};

export default function MagicGenerator() {
  const [selectedId, setSelectedId] = useState(ALL_PIECES_ID);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef(null);

  const product = OPTIONS.find((option) => option.id === selectedId);
  // El dominio solo se conoce en el navegador; así el HTML del build y el del navegador coinciden.
  const baseUrl = useSyncExternalStore(subscribeToNothing, () => window.location.origin, () => "");
  const magicUrl = `${baseUrl}${product.path}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(magicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadCard = () => {
    // Dentro de la tarjeta: el fondo del sitio también es un canvas y va primero en la página.
    const canvas = cardRef.current?.querySelector("canvas");
    if (!canvas) return;
    
    // Simple download of the QR for now, 
    // in a real scenario we'd use html2canvas for the whole card
    const link = document.createElement("a");
    link.download = `novaframe-magic-${selectedId === ALL_PIECES_ID ? "todos" : selectedId}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  return (
    <div className="p-8 max-w-4xl mx-auto bg-[#0a0a0a] min-h-screen text-white font-mono">
      <header className="mb-12 border-b border-cyan-900/30 pb-6">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles className="text-cyan-400 w-6 h-6" />
          <h1 className="text-3xl font-bold tracking-tighter uppercase">Magic AR Generator</h1>
        </div>
        <p className="text-cyan-600/70 text-sm">PRODUCCIÓN DE CREDENCIALES DE REALIDAD AUMENTADA</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Left: Configuration */}
        <div className="space-y-8">
          <section>
            <label className="block text-xs uppercase tracking-widest text-cyan-500 mb-4">Seleccionar Producto</label>
            <div className="grid gap-2">
              {OPTIONS.map(({ id, name }) => (
                <button
                  key={id}
                  onClick={() => setSelectedId(id)}
                  className={`p-4 border text-left transition-all ${
                    selectedId === id 
                      ? "bg-cyan-950/30 border-cyan-400 text-cyan-400" 
                      : "bg-transparent border-white/10 text-white/50 hover:border-white/30"
                  }`}
                >
                  <div className="font-bold">{name}</div>
                </button>
              ))}
            </div>
          </section>

          <section className="p-6 bg-white/5 border border-white/10 rounded-sm">
            <h3 className="text-sm font-bold mb-4 uppercase flex items-center gap-2">
              <Layout className="w-4 h-4 text-cyan-400" />
              Info de Despliegue
            </h3>
            <div className="space-y-4">
              <div>
                <p className="text-[10px] text-white/40 uppercase mb-1">Target URL</p>
                <div className="flex gap-2">
                  <input 
                    readOnly 
                    value={magicUrl}
                    className="flex-1 bg-black border border-white/10 p-2 text-xs text-cyan-300 outline-none"
                  />
                  <button 
                    onClick={copyToClipboard}
                    className="p-2 bg-white/10 hover:bg-white/20 transition-colors"
                  >
                    {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Preview Card */}
        <div className="flex flex-col items-center">
          <label className="block text-xs uppercase tracking-widest text-cyan-500 mb-4 w-full text-center">Vista Previa de Tarjeta</label>
          
          <motion.div 
            ref={cardRef}
            layoutId="preview-card"
            className="w-[300px] aspect-[2/3] bg-black border-2 border-white/20 p-8 flex flex-col items-center justify-between relative overflow-hidden group"
          >
            {/* Design Elements */}
            <div className="absolute top-0 left-0 w-full h-1 bg-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.5)]"></div>
            <div className="absolute -top-12 -right-12 w-24 h-24 bg-cyan-500/5 rounded-full blur-3xl"></div>
            
            <div className="w-full">
              <div className="text-[10px] tracking-[0.3em] uppercase text-cyan-500/50 mb-1">NovaFrame</div>
              <div className="text-xl font-bold tracking-tighter uppercase leading-none border-b border-white/10 pb-2">Magic AR</div>
            </div>

            <div className="bg-white p-3 rounded-lg shadow-[0_0_20px_rgba(255,255,255,0.1)]">
              <QRCodeCanvas
                value={magicUrl}
                // 1024 px para que se imprima nítido; en pantalla se ve a 160.
                size={1024}
                style={{ width: 160, height: 160 }}
                level="H"
                // Sin este borde blanco muchos lectores no detectan el código.
                marginSize={4}
              />
            </div>

            <div className="w-full text-center">
              <div className="text-[9px] uppercase tracking-widest text-white/40 mb-3 leading-relaxed">
                Apunta tu cámara aquí para<br/>activar la Realidad Aumentada
              </div>
              <div className="py-2 border-t border-white/10">
                <div className="text-[10px] font-bold uppercase truncate">{product.name}</div>
              </div>
            </div>
          </motion.div>

          <div className="mt-8 flex gap-4 w-full max-w-[300px]">
            <button 
              onClick={downloadCard}
              className="flex-1 flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 text-xs uppercase tracking-widest transition-all"
            >
              <Download className="w-4 h-4" /> Bajar QR
            </button>
            <button 
              onClick={() => window.print()}
              className="p-3 bg-white/10 hover:bg-white/20 text-white transition-all border border-white/10"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-4 text-[10px] text-white/30 uppercase">Imprimir en papel 300g para mejor acabado</p>
        </div>
      </div>
    </div>
  );
}
