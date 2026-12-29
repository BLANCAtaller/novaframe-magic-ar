'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { ScanLine, Aperture, Eye, Smartphone, Shield, Zap, Volume2, ChevronRight, Layers, Sparkles } from 'lucide-react';
import Image from 'next/image';
import { useLang } from '@/contexts/LanguageContext';
import translations from '@/lib/translations';
import { SAMPLE_PRODUCTS } from '@/types';

/* ════════════════════════════════════════════════════════════════════
   DIMENSIONES SUSPENDIDAS — AR GATEWAY SECTION
   ════════════════════════════════════════════════════════════════════
   Premium AR launch section embedded in the main page.
   Shows AR-enabled artworks and launches the AR experience.
   ════════════════════════════════════════════════════════════════════ */

const AR_FEATURES = [
  { icon: ScanLine, labelES: 'Escaneo MindAR', labelEN: 'MindAR Scan', color: '#9d4edd' },
  { icon: Layers, labelES: 'Capas Digitales', labelEN: 'Digital Layers', color: '#1ed760' },
  { icon: Volume2, labelES: 'Audio Inmersivo', labelEN: 'Immersive Audio', color: '#ff2a85' },
  { icon: Shield, labelES: 'Sin App', labelEN: 'No App', color: '#00d4ff' },
];

const STEPS_DATA = {
  ES: [
    { icon: Smartphone, title: 'Prepara tu dispositivo', desc: 'Buena iluminación y estabilidad frente al cuadro.' },
    { icon: ScanLine, title: 'Apunta al cuadro', desc: 'Centra la obra NovaFrame hasta que sea reconocida.' },
    { icon: Eye, title: 'Observa la magia', desc: 'El contenido oculto cobra vida sobre la lona.' },
  ],
  EN: [
    { icon: Smartphone, title: 'Prepare your device', desc: 'Good lighting and stability in front of the frame.' },
    { icon: ScanLine, title: 'Aim at the frame', desc: 'Center the NovaFrame piece until it\'s recognized.' },
    { icon: Eye, title: 'Watch the magic', desc: 'Hidden content comes alive on the canvas.' },
  ],
};

// Floating particle component for ambience
const FloatingParticle = ({ delay, x, size }) => {
  return (
    <motion.div
      className="absolute rounded-full"
      style={{
        width: size,
        height: size,
        left: `${x}%`,
        background: 'radial-gradient(circle, rgba(157,78,221,0.6) 0%, transparent 70%)',
        filter: 'blur(1px)',
      }}
      initial={{ bottom: '-5%', opacity: 0 }}
      animate={{
        bottom: '105%',
        opacity: [0, 0.8, 0.8, 0],
      }}
      transition={{
        duration: 8 + Math.random() * 4,
        repeat: Infinity,
        delay,
        ease: 'linear',
      }}
    />
  );
};

export default function ARGateway() {
  const { lang } = useLang();
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: false, amount: 0.2 });
  const [activeStep, setActiveStep] = useState(0);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [isMobile, setIsMobile] = useState(false);

  // Get AR-enabled products
  const arProducts = SAMPLE_PRODUCTS.filter(p => p.arData && p.arData.enabled);

  const steps = STEPS_DATA[lang] || STEPS_DATA.ES;

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Auto-cycle steps
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep(prev => (prev + 1) % steps.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [steps.length]);

  const launchAR = () => {
    window.location.href = '/ar/index.html';
  };

  const goToPortal = () => {
    window.location.href = '/ar-viewer';
  };

  const isES = lang === 'ES';

  const stepColors = ['#9d4edd', '#1ed760', '#ff2a85'];

  return (
    <section
      ref={sectionRef}
      id="ar-experience"
      className="relative bg-black py-24 md:py-32 overflow-hidden"
    >
      {/* ═══════════ BACKGROUND EFFECTS ═══════════ */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Primary gradient orbs */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-[#9d4edd] rounded-full blur-[200px] opacity-[0.04]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[300px] bg-[#ff2a85] rounded-full blur-[180px] opacity-[0.03]" />
        <div className="absolute top-1/2 left-0 w-[300px] h-[300px] bg-[#1ed760] rounded-full blur-[160px] opacity-[0.02]" />

        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(157,78,221,0.15) 1px, transparent 1px),
              linear-gradient(90deg, rgba(157,78,221,0.15) 1px, transparent 1px)
            `,
            backgroundSize: '80px 80px'
          }}
        />

        {/* Floating particles */}
        {!isMobile && (
          <>
            <FloatingParticle delay={0} x={15} size={4} />
            <FloatingParticle delay={2} x={35} size={3} />
            <FloatingParticle delay={4} x={55} size={5} />
            <FloatingParticle delay={1} x={75} size={3} />
            <FloatingParticle delay={3} x={90} size={4} />
          </>
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* ═══════════ SECTION HEADER ═══════════ */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-10 sm:mb-16 md:mb-20"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-[#9d4edd]/8 border border-[#9d4edd]/20 mb-5 sm:mb-8">
            <Aperture size={14} className="text-[#9d4edd] animate-spin" style={{ animationDuration: '8s' }} />
            <span className="text-[10px] font-mono font-black tracking-[0.4em] uppercase text-[#9d4edd]/90">
              {isES ? 'REALIDAD AUMENTADA' : 'AUGMENTED REALITY'}
            </span>
            <div className="w-1.5 h-1.5 rounded-full bg-[#1ed760] animate-pulse shadow-[0_0_8px_rgba(30,215,96,0.8)]" />
          </div>

          {/* Title */}
          <h2 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tighter uppercase leading-[0.85] mb-6">
            {isES ? 'Dimensiones' : 'Suspended'}<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#9d4edd] via-[#c77dff] to-[#ff2a85]">
              {isES ? 'Suspendidas' : 'Dimensions'}
            </span>
          </h2>

          {/* Subtitle */}
          <p className="text-white/35 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            {isES
              ? 'Desbloquea la capa oculta de tus obras NovaFrame. Apunta tu cámara al cuadro y observa cómo cobra vida con contenido digital exclusivo.'
              : 'Unlock the hidden layer of your NovaFrame artworks. Point your camera at the frame and watch it come alive with exclusive digital content.'}
          </p>
        </motion.div>

        {/* ═══════════ MAIN CONTENT GRID ═══════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-16 items-start">
          
          {/* ── LEFT COLUMN: AR Preview & Artworks ── */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.2, duration: 0.7 }}
            className="lg:col-span-7"
          >
            {/* AR-Enabled Artworks Showcase */}
            <div className="relative mb-8">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-[2px] bg-[#9d4edd]" />
                <span className="text-[9px] font-mono font-black tracking-[0.4em] uppercase text-white/30">
                  {isES ? 'OBRAS CON AR ACTIVO' : 'AR-ENABLED ARTWORKS'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {arProducts.map((product, idx) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ delay: 0.3 + idx * 0.15, duration: 0.5 }}
                    onMouseEnter={() => setHoveredCard(idx)}
                    onMouseLeave={() => setHoveredCard(null)}
                    className="group relative rounded-2xl overflow-hidden cursor-pointer border border-white/5 hover:border-[#9d4edd]/40 transition-all duration-500"
                    onClick={launchAR}
                  >
                    {/* Image */}
                    <div className="relative aspect-square">
                      <Image
                        src={product.imageUrl}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      {/* Overlay gradient */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                      {/* AR Badge */}
                      <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#9d4edd]/80 backdrop-blur-md">
                        <Aperture size={10} className="text-white" />
                        <span className="text-[8px] font-bold text-white tracking-wider uppercase">AR</span>
                      </div>

                      {/* Hover scanning effect */}
                      <AnimatePresence>
                        {hoveredCard === idx && !isMobile && (
                          <motion.div
                            initial={{ top: '-100%' }}
                            animate={{ top: '200%' }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 1.5, ease: 'linear' }}
                            className="absolute left-0 right-0 h-1/3 bg-gradient-to-b from-transparent via-[#9d4edd]/20 to-transparent pointer-events-none"
                          />
                        )}
                      </AnimatePresence>

                      {/* Info */}
                      <div className="absolute bottom-0 left-0 right-0 p-3">
                        <h4 className="text-xs font-bold text-white truncate">{product.name}</h4>
                        <p className="text-[9px] text-white/40 mt-0.5">{product.category}</p>
                      </div>
                    </div>

                    {/* Glow on hover */}
                    {!isMobile && (
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl shadow-[inset_0_0_40px_rgba(157,78,221,0.15)] pointer-events-none" />
                    )}
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Feature Pills Row */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.6, duration: 0.5 }}
              className="flex flex-wrap gap-3"
            >
              {AR_FEATURES.map((feat, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-white/[0.12] transition-all duration-300 group"
                >
                  <feat.icon size={14} style={{ color: feat.color }} className="opacity-70 group-hover:opacity-100 transition-opacity" />
                  <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-white/40 group-hover:text-white/70 transition-colors">
                    {isES ? feat.labelES : feat.labelEN}
                  </span>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* ── RIGHT COLUMN: Steps + Launch ── */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.4, duration: 0.7 }}
            className="lg:col-span-5"
          >
            {/* Steps Card */}
            <div className="bg-white/[0.02] backdrop-blur-xl border border-white/[0.06] rounded-3xl p-6 sm:p-8 mb-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[9px] font-mono font-black tracking-[0.3em] uppercase text-white/20">
                  {isES ? 'PROTOCOLO AR' : 'AR PROTOCOL'}
                </span>
              </div>

              {/* Step progress indicators */}
              <div className="flex items-center gap-2 mb-6">
                {steps.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveStep(i)}
                    className="flex-1 h-[3px] rounded-full transition-all duration-500 relative overflow-hidden"
                    style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}
                  >
                    {activeStep === i && (
                      <motion.div
                        layoutId="ar-step-progress"
                        className="absolute inset-0 rounded-full"
                        style={{ backgroundColor: stepColors[i] }}
                        transition={{ type: 'spring', bounce: 0.15, duration: 0.6 }}
                      />
                    )}
                  </button>
                ))}
              </div>

              {/* Step content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStep}
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-start gap-4 min-h-[80px]"
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: `${stepColors[activeStep]}12`,
                      borderColor: `${stepColors[activeStep]}30`,
                    }}
                  >
                    {React.createElement(steps[activeStep].icon, {
                      size: 20,
                      style: { color: stepColors[activeStep] },
                    })}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white mb-1.5">
                      {steps[activeStep].title}
                    </h3>
                    <p className="text-xs text-white/35 leading-relaxed">
                      {steps[activeStep].desc}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Launch Buttons */}
            <div className="flex flex-col gap-3">
              {/* Primary: Launch AR directly */}
              <button
                onClick={launchAR}
                className="group relative w-full px-8 py-4 bg-gradient-to-r from-[#9d4edd] to-[#7b2cbf] rounded-2xl font-bold text-sm tracking-tight text-white shadow-[0_16px_48px_rgba(157,78,221,0.25)] hover:shadow-[0_20px_64px_rgba(157,78,221,0.4)] transition-all duration-500 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3 overflow-hidden"
              >
                {/* Shimmer */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                <Aperture size={18} className="relative z-10" />
                <span className="relative z-10">
                  {isES ? 'Activar Cámara AR' : 'Launch AR Camera'}
                </span>
                <ChevronRight size={16} className="relative z-10 group-hover:translate-x-1 transition-transform" />
              </button>

              {/* Secondary: Go to full portal page */}
              <button
                onClick={goToPortal}
                className="group w-full px-8 py-3.5 rounded-2xl font-bold text-xs tracking-widest uppercase text-white/50 hover:text-white border border-white/[0.06] hover:border-[#9d4edd]/30 bg-white/[0.02] hover:bg-[#9d4edd]/5 transition-all duration-300 flex items-center justify-center gap-3"
              >
                <Sparkles size={14} className="opacity-50 group-hover:opacity-100 transition-opacity" />
                <span>{isES ? 'Ver Portal Completo' : 'View Full Portal'}</span>
              </button>
            </div>

            {/* Tech specs mini */}
            <div className="mt-6 flex items-center justify-between px-2">
              <div className="flex items-center gap-2 text-white/15">
                <div className="w-1 h-1 rounded-full bg-[#1ed760] animate-pulse" />
                <span className="text-[8px] font-mono tracking-[0.3em] uppercase">WebAR // MindAR v1.2</span>
              </div>
              <span className="text-[8px] font-mono tracking-[0.3em] uppercase text-white/10">
                {isES ? 'SIN_DESCARGA' : 'NO_DOWNLOAD'}
              </span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ═══════════ BOTTOM DIVIDER ═══════════ */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#9d4edd]/20 to-transparent" />
    </section>
  );
}
