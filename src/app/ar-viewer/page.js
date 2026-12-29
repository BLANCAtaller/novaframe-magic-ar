'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smartphone, ScanLine, Aperture, Shield, ChevronRight, Zap, Eye, ArrowLeft, Volume2, Pause, Play } from 'lucide-react';
import Link from 'next/link';

/* ════════════════════════════════════════════════════════════════════
   DIMENSIONES SUSPENDIDAS — AR PORTAL
   ════════════════════════════════════════════════════════════════════
   Entry portal for the WebAR experience.
   Provides context, instructions, and launches the AR viewer.
   ════════════════════════════════════════════════════════════════════ */

const STEPS = [
  {
    icon: Smartphone,
    title: 'Prepara tu dispositivo',
    description: 'Asegúrate de tener buena iluminación y sostén tu teléfono de forma estable frente al cuadro.',
    color: '#9d4edd',
  },
  {
    icon: ScanLine,
    title: 'Apunta hacia tu cuadro',
    description: 'Centra la obra NovaFrame en la pantalla de tu dispositivo hasta que sea reconocida automáticamente.',
    color: '#1ed760',
  },
  {
    icon: Eye,
    title: 'Observa la magia',
    description: 'El contenido oculto cobra vida sobre la lona. Usa los controles para pausar, silenciar o ajustar el volumen.',
    color: '#ff2a85',
  },
];

const FEATURES = [
  { icon: Zap, label: 'Sin App', desc: 'Funciona directo desde el navegador' },
  { icon: Shield, label: 'Privado', desc: 'La cámara no graba ni almacena datos' },
  { icon: Volume2, label: 'Audio', desc: 'Controla reproducción y volumen' },
];

export default function ArViewerPortal() {
  const [activeStep, setActiveStep] = useState(0);

  // Auto-cycle steps
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const launchAR = () => {
    window.location.href = '/ar/index.html';
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white flex flex-col relative overflow-hidden">
      
      {/* ═══════════ BACKGROUND EFFECTS ═══════════ */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#9d4edd] rounded-full blur-[180px] opacity-[0.06]" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-[#ff2a85] rounded-full blur-[160px] opacity-[0.03]" />
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-[#030303] to-transparent" />
        
        {/* Grid Pattern */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px'
          }}
        />
      </div>

      {/* ═══════════ HEADER ═══════════ */}
      <header className="relative z-10 px-6 py-5 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-white/40 hover:text-white/80 transition-colors text-xs font-mono tracking-widest uppercase"
        >
          <ArrowLeft size={14} />
          <span className="hidden sm:inline">Volver</span>
        </Link>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#9d4edd] animate-pulse" />
          <span className="text-[8px] font-mono text-white/25 tracking-[0.3em] uppercase">
            NOVAFRAME AR v2.0
          </span>
        </div>
      </header>

      {/* ═══════════ MAIN CONTENT ═══════════ */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 relative z-10 pb-8">
        
        {/* Title Block */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#9d4edd]/8 border border-[#9d4edd]/15 mb-6">
            <Aperture size={11} className="text-[#9d4edd]" />
            <span className="text-[9px] font-mono tracking-[0.3em] uppercase text-[#9d4edd]/80">
              Realidad Aumentada
            </span>
          </div>
          
          <h1 className="text-4xl sm:text-6xl font-black tracking-tighter uppercase leading-[0.9] mb-5">
            Dimensiones<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#9d4edd] via-[#c77dff] to-[#ff2a85]">
              Suspendidas
            </span>
          </h1>
          
          <p className="text-white/35 text-sm sm:text-base max-w-sm mx-auto leading-relaxed">
            Desbloquea la capa oculta de tu obra NovaFrame. 
            Apunta tu cámara al cuadro y observa cómo cobra vida.
          </p>
        </motion.div>

        {/* ═══════════ INTERACTIVE STEPS ═══════════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="w-full max-w-md mb-10"
        >
          <div className="bg-white/[0.025] backdrop-blur-xl border border-white/[0.05] rounded-2xl p-5 sm:p-6">
            {/* Step Indicators */}
            <div className="flex items-center gap-2 mb-5">
              {STEPS.map((step, i) => (
                <button
                  key={i}
                  onClick={() => setActiveStep(i)}
                  className="flex-1 h-[3px] rounded-full transition-all duration-500 relative overflow-hidden"
                  style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}
                >
                  {activeStep === i && (
                    <motion.div
                      layoutId="step-progress"
                      className="absolute inset-0 rounded-full"
                      style={{ backgroundColor: step.color }}
                      transition={{ type: 'spring', bounce: 0.15, duration: 0.6 }}
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Step Content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.25 }}
                className="flex items-start gap-4"
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border"
                  style={{
                    backgroundColor: `${STEPS[activeStep].color}12`,
                    borderColor: `${STEPS[activeStep].color}25`,
                  }}
                >
                  {React.createElement(STEPS[activeStep].icon, {
                    size: 18,
                    style: { color: STEPS[activeStep].color },
                  })}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white mb-1">
                    {STEPS[activeStep].title}
                  </h3>
                  <p className="text-xs text-white/35 leading-relaxed">
                    {STEPS[activeStep].description}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* ═══════════ LAUNCH BUTTON ═══════════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="flex flex-col items-center gap-5"
        >
          <button
            onClick={launchAR}
            className="group relative px-10 py-4 bg-gradient-to-r from-[#9d4edd] to-[#7b2cbf] rounded-2xl font-bold text-base tracking-tight text-white shadow-[0_16px_48px_rgba(157,78,221,0.25)] hover:shadow-[0_20px_64px_rgba(157,78,221,0.4)] transition-all duration-500 hover:scale-[1.02] active:scale-[0.98] flex items-center gap-3 overflow-hidden"
          >
            {/* Shimmer Effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            
            <Aperture size={20} className="relative z-10" />
            <span className="relative z-10">Activar Cámara AR</span>
            <ChevronRight size={16} className="relative z-10 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Feature pills */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {FEATURES.map((feat, i) => (
              <div key={i} className="flex items-center gap-1.5 text-white/20">
                {React.createElement(feat.icon, { size: 9 })}
                <span className="text-[8px] font-mono tracking-widest uppercase">
                  {feat.label}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

      </main>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="relative z-10 px-6 py-4 border-t border-white/[0.03]">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <span className="text-[7px] font-mono text-white/15 tracking-wider">WebAR · MindAR Engine</span>
          <span className="text-[7px] font-mono text-white/10 tracking-wider">© NovaFrame 2026</span>
        </div>
      </footer>
    </div>
  );
}
