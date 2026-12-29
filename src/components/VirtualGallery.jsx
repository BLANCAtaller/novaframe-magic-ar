'use client';

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutGrid, ZoomIn, Eye, Sliders, ChevronLeft, ChevronRight, Sparkles, RefreshCw } from 'lucide-react';
import Image from 'next/image';

const SAMPLE_GALLERY_ART = [
  {
    id: 'art-1',
    title: 'Holographic Dreams',
    author: 'NovaStudio',
    size: '120 x 120 cm',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop',
    lightColor: 'rgba(0, 255, 244, 0.4)',
  },
  {
    id: 'art-2',
    title: 'Cyberpunk Genesis',
    author: 'K. Tanaka',
    size: '150 x 100 cm',
    image: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?q=80&w=600&auto=format&fit=crop',
    lightColor: 'rgba(255, 0, 127, 0.4)',
  },
  {
    id: 'art-3',
    title: 'Organic Fluidity',
    author: 'Elena R.',
    size: '80 x 120 cm',
    image: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?q=80&w=600&auto=format&fit=crop',
    lightColor: 'rgba(168, 85, 247, 0.4)',
  },
  {
    id: 'art-4',
    title: 'Neon Odyssey',
    author: 'A. Vance',
    size: '180 x 90 cm',
    image: 'https://images.unsplash.com/photo-1549490349-8643362247b5?q=80&w=600&auto=format&fit=crop',
    lightColor: 'rgba(234, 179, 8, 0.4)',
  },
  {
    id: 'art-5',
    title: 'Ethereal Resonance',
    author: 'S. Patel',
    size: '100 x 100 cm',
    image: 'https://images.unsplash.com/photo-1618005198143-e528346436f1?q=80&w=600&auto=format&fit=crop',
    lightColor: 'rgba(34, 197, 94, 0.4)',
  },
  {
    id: 'art-6',
    title: 'Quantum Void',
    author: 'Dr. Chronos',
    size: '200 x 200 cm',
    image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=600&auto=format&fit=crop',
    lightColor: 'rgba(59, 130, 246, 0.4)',
  }
];

export default function VirtualGallery() {
  const [activeLayout, setActiveLayout] = useState('lineal'); // lineal, triptico, salon, expo
  const [activeSize, setActiveSize] = useState('mediano'); // monumento, mediano, mosaico
  const [ambientLight, setAmbientLight] = useState(0.4); // 0.1 to 1
  const [spotlightColor, setSpotlightColor] = useState('cyan'); // cyan, pink, amber, white
  const [currentWallIndex, setCurrentWallIndex] = useState(0);

  const getSpotlightColorRGBA = () => {
    switch (spotlightColor) {
      case 'cyan': return 'rgba(6, 182, 212, 0.3)';
      case 'pink': return 'rgba(236, 72, 153, 0.3)';
      case 'amber': return 'rgba(245, 158, 11, 0.3)';
      default: return 'rgba(255, 255, 255, 0.2)';
    }
  };

  const handleNextWall = () => {
    setCurrentWallIndex((prev) => (prev + 1) % 3);
  };

  const handlePrevWall = () => {
    setCurrentWallIndex((prev) => (prev - 1 + 3) % 3);
  };

  // Define wall configurations based on layout & size
  const getWallItems = (wallId) => {
    // Shuffled sets depending on layout
    if (activeLayout === 'lineal') {
      return [SAMPLE_GALLERY_ART[wallId % SAMPLE_GALLERY_ART.length]];
    } else if (activeLayout === 'triptico') {
      return [
        SAMPLE_GALLERY_ART[(wallId * 2) % SAMPLE_GALLERY_ART.length],
        SAMPLE_GALLERY_ART[(wallId * 2 + 1) % SAMPLE_GALLERY_ART.length]
      ];
    } else if (activeLayout === 'salon') {
      return [
        SAMPLE_GALLERY_ART[wallId % SAMPLE_GALLERY_ART.length],
        SAMPLE_GALLERY_ART[(wallId + 2) % SAMPLE_GALLERY_ART.length],
        SAMPLE_GALLERY_ART[(wallId + 4) % SAMPLE_GALLERY_ART.length]
      ];
    } else { // expo
      return [
        SAMPLE_GALLERY_ART[(wallId * 3) % SAMPLE_GALLERY_ART.length]
      ];
    }
  };

  // Calculate grid styles or flex structures for artworks inside a wall
  const getFrameScale = () => {
    if (activeSize === 'monumento') return 'scale-110 md:scale-125';
    if (activeSize === 'mosaico') return 'scale-90 md:scale-95';
    return 'scale-100';
  };

  return (
    <section className="relative min-h-screen bg-[#050505] text-white overflow-hidden py-24 flex flex-col justify-between border-b border-white/5">
      {/* Grid Pattern and Ambient Atmospheric Lighting */}
      <div 
        className="absolute inset-0 opacity-20 pointer-events-none transition-all duration-1000"
        style={{
          backgroundImage: 'radial-gradient(circle at center, rgba(255,255,255,0.02) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />
      
      {/* Luxury Ambient Wall Lighting Shadow overlays */}
      <div 
        className="absolute inset-0 pointer-events-none transition-all duration-1000"
        style={{
          background: `radial-gradient(circle at 50% 10%, ${getSpotlightColorRGBA()} 0%, rgba(0,0,0,0) 70%), 
                      radial-gradient(circle at 10% 80%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.98) 100%)`,
          opacity: ambientLight,
        }}
      />

      {/* Title Header */}
      <div className="max-w-7xl mx-auto px-6 w-full relative z-20 text-center mb-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="space-y-3"
        >
          <div className="text-[10px] font-mono tracking-[0.5em] text-cyan-400 uppercase font-black flex items-center justify-center gap-3">
            <span className="w-8 h-[1px] bg-cyan-400/50" />
            SALA_VIRTUAL_NOVAFRAME
            <span className="w-8 h-[1px] bg-cyan-400/50" />
          </div>
          <h2 className="text-4xl md:text-6xl font-black italic tracking-tighter text-white uppercase leading-none">
            EXPERIENCIA <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500">GALERÍA 3D</span>
          </h2>
          <p className="text-white/40 text-sm font-mono max-w-xl mx-auto">
            Desliza las paredes virtuales, personaliza el acomodo y contempla las obras en tiempo real con iluminación interactiva.
          </p>
        </motion.div>
      </div>

      {/* Main Interactive Virtual Gallery Space (3D Scene simulation) */}
      <div className="relative w-full h-[550px] md:h-[650px] flex items-center justify-center overflow-visible z-10 my-4">
        
        {/* Navigation Arrows for slide effect */}
        <button 
          onClick={handlePrevWall}
          className="absolute left-4 md:left-12 z-40 p-4 rounded-full border border-white/10 bg-black/60 hover:bg-cyan-500/20 hover:border-cyan-500/40 text-white/70 hover:text-cyan-400 transition-all active:scale-95 flex items-center justify-center backdrop-blur-md"
        >
          <ChevronLeft size={24} />
        </button>

        <button 
          onClick={handleNextWall}
          className="absolute right-4 md:right-12 z-40 p-4 rounded-full border border-white/10 bg-black/60 hover:bg-cyan-500/20 hover:border-cyan-500/40 text-white/70 hover:text-cyan-400 transition-all active:scale-95 flex items-center justify-center backdrop-blur-md"
        >
          <ChevronRight size={24} />
        </button>

        {/* 3D Scene Wrapper */}
        <div 
          className="w-full max-w-[80vw] h-full flex items-center justify-center relative"
          style={{
            perspective: '1500px',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Floor Reflection and Shadows */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[120%] h-[120px] bg-gradient-to-t from-black via-black/90 to-transparent blur-md opacity-90 pointer-events-none z-10" />
          <div className="absolute bottom-[20px] left-1/2 -translate-x-1/2 w-[90%] h-[20px] bg-cyan-500/5 blur-2xl rounded-full pointer-events-none" />

          {/* Virtual Wall Panels (3 dynamic columns that slide and rotate) */}
          <div className="relative w-full h-[90%] flex items-center justify-center">
            {[-1, 0, 1].map((offset) => {
              const wallIndex = (currentWallIndex + offset + 3) % 3;
              const isCenter = offset === 0;
              
              // Calculate custom 3D rotation, translation, and opacity for a deep architectural look
              let rotateY = offset * 45;
              let translateZ = isCenter ? 150 : -200;
              let translateX = offset * 110;
              let opacity = isCenter ? 1 : 0.25;
              let scale = isCenter ? 1 : 0.85;

              // Responsive adjustments
              if (typeof window !== 'undefined' && window.innerWidth < 768) {
                rotateY = offset * 65;
                translateZ = isCenter ? 50 : -350;
                translateX = offset * 90;
                opacity = isCenter ? 1 : 0.05;
                scale = isCenter ? 1 : 0.75;
              }

              const artworks = getWallItems(wallIndex);

              return (
                <motion.div
                  key={`wall-${wallIndex}`}
                  animate={{
                    rotateY,
                    z: translateZ,
                    x: `${translateX}%`,
                    opacity,
                    scale,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 70,
                    damping: 20,
                  }}
                  className="absolute w-[280px] md:w-[480px] h-full rounded-2xl bg-gradient-to-b from-[#121212] to-[#0a0a0a] border border-white/5 shadow-[0_50px_100px_rgba(0,0,0,0.8)] overflow-hidden p-6 flex flex-col justify-between"
                  style={{
                    transformStyle: 'preserve-3d',
                    backfaceVisibility: 'hidden',
                  }}
                >
                  {/* Subtle concrete texture pattern on wall */}
                  <div className="absolute inset-0 opacity-[0.02] pointer-events-none bg-[radial-gradient(#fff_1px,transparent_1px)] bg-[size:10px_10px]" />
                  
                  {/* Spotlight shadow gradient on the wall panel */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

                  {/* Header of Wall Panel */}
                  <div className="relative z-10 flex justify-between items-center border-b border-white/5 pb-3">
                    <span className="text-[9px] font-mono text-cyan-400 tracking-widest uppercase">
                      MURO_EXHIBICIÓN_0{wallIndex + 1}
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  </div>

                  {/* Wall Art Arrangement (Acomodo de Cuadros) */}
                  <div className={`relative z-10 flex-1 flex items-center justify-center p-4 transition-all duration-500`}>
                    <div 
                      className={`grid w-full h-full gap-4 justify-center items-center ${
                        activeLayout === 'triptico' ? 'grid-cols-2' : 
                        activeLayout === 'salon' ? 'grid-cols-2 grid-rows-2' : 'grid-cols-1'
                      }`}
                    >
                      {artworks.map((art, idx) => (
                        <motion.div
                          key={`${art.id}-${idx}`}
                          whileHover={isCenter ? { 
                            scale: 1.05, 
                            z: 40,
                            boxShadow: '0 30px 60px rgba(0,255,255,0.15)'
                          } : {}}
                          className={`relative overflow-hidden rounded border border-white/10 group cursor-pointer transition-all duration-300 ${getFrameScale()} mx-auto`}
                          style={{
                            aspectRatio: activeLayout === 'salon' ? '1/1' : '4/3',
                            width: activeLayout === 'triptico' ? '90%' : activeLayout === 'salon' ? '85%' : '100%',
                            boxShadow: `0 20px 40px -10px rgba(0,0,0,0.8), 0 0 15px ${art.lightColor}`,
                            transformStyle: 'preserve-3d',
                          }}
                        >
                          {/* Inner glowing edge of premium frame */}
                          <div className="absolute inset-0 border border-cyan-400/20 group-hover:border-cyan-400/50 transition-colors z-20" />
                          <div className="absolute inset-[3px] border border-black/80 z-20" />

                          <Image
                            src={art.image}
                            alt={art.title}
                            fill
                            className="object-cover transition-transform duration-1000 group-hover:scale-110 saturate-[1.1]"
                          />

                          {/* Reflector Spotlight glow overlay */}
                          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none" />

                          {/* Hover info panel */}
                          {isCenter && (
                            <div className="absolute inset-0 bg-black/95 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 z-30">
                              <span className="text-[8px] font-mono text-cyan-400 tracking-[0.3em] uppercase mb-1">
                                {art.author}
                              </span>
                              <h4 className="text-sm font-bold text-white tracking-tight leading-none uppercase italic">
                                {art.title}
                              </h4>
                              <p className="text-[9px] font-mono text-white/40 mt-1">
                                {art.size}
                              </p>
                              <div className="mt-3 flex gap-2 border-t border-white/10 pt-2 items-center justify-between">
                                <span className="text-[7px] font-mono text-white/50 tracking-wider">MARCO_INTELIGENTE</span>
                                <Eye size={10} className="text-cyan-400" />
                              </div>
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Wall Panel Footer metadata */}
                  <div className="relative z-10 border-t border-white/5 pt-3 flex justify-between items-center text-[8px] font-mono text-white/30 tracking-widest">
                    <span>PERSPECTIVE: 3D_DRAG</span>
                    <span>SIZE: {activeSize.toUpperCase()}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Controls Interface (Panel de Personalización) */}
      <div className="max-w-6xl mx-auto px-6 w-full relative z-20 mt-6 bg-black/40 border border-white/5 backdrop-blur-xl p-6 rounded-2xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
          
          {/* Controls - Layout/Arrangement (Acomodos) */}
          <div className="space-y-3">
            <div className="text-[10px] font-mono text-cyan-400 tracking-widest uppercase flex items-center gap-2">
              <LayoutGrid size={12} /> ACOMODO DE CUADROS
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'lineal', label: 'Línea Clásica' },
                { id: 'triptico', label: 'Muro Dúo' },
                { id: 'salon', label: 'Estilo Salón' },
              ].map((layout) => (
                <button
                  key={layout.id}
                  onClick={() => setActiveLayout(layout.id)}
                  className={`px-3 py-1.5 text-[10px] font-mono tracking-wider uppercase border transition-all ${
                    activeLayout === layout.id
                      ? 'border-cyan-400 bg-cyan-500/10 text-cyan-400 font-bold'
                      : 'border-white/10 bg-transparent text-white/60 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {layout.label}
                </button>
              ))}
            </div>
          </div>

          {/* Controls - Sizes (Tamaños) */}
          <div className="space-y-3">
            <div className="text-[10px] font-mono text-cyan-400 tracking-widest uppercase flex items-center gap-2">
              <ZoomIn size={12} /> TAMAÑOS DE MARCO
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'monumento', label: 'Monumental (XL)' },
                { id: 'mediano', label: 'Clásico (M)' },
                { id: 'mosaico', label: 'Mosaico (S)' },
              ].map((size) => (
                <button
                  key={size.id}
                  onClick={() => setActiveSize(size.id)}
                  className={`px-3 py-1.5 text-[10px] font-mono tracking-wider uppercase border transition-all ${
                    activeSize === size.id
                      ? 'border-cyan-400 bg-cyan-500/10 text-cyan-400 font-bold'
                      : 'border-white/10 bg-transparent text-white/60 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {size.label}
                </button>
              ))}
            </div>
          </div>

          {/* Controls - Ambient Reflector Light (Iluminación) */}
          <div className="space-y-3">
            <div className="text-[10px] font-mono text-cyan-400 tracking-widest uppercase flex items-center gap-2">
              <Sliders size={12} /> POTENCIA REFLECTOR
            </div>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={ambientLight}
                onChange={(e) => setAmbientLight(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 bg-white/10 h-1 rounded-lg cursor-pointer"
              />
              <span className="text-xs font-mono text-cyan-400">{Math.round(ambientLight * 100)}%</span>
            </div>
          </div>

          {/* Controls - Spotlight Color (Tono de Sala) */}
          <div className="space-y-3">
            <div className="text-[10px] font-mono text-cyan-400 tracking-widest uppercase flex items-center gap-2">
              <Sparkles size={12} /> TONALIDAD DE SALA
            </div>
            <div className="flex gap-2">
              {[
                { id: 'cyan', color: 'bg-cyan-500', shadow: 'shadow-cyan-500/50' },
                { id: 'pink', color: 'bg-pink-500', shadow: 'shadow-pink-500/50' },
                { id: 'amber', color: 'bg-amber-500', shadow: 'shadow-amber-500/50' },
                { id: 'white', color: 'bg-white', shadow: 'shadow-white/50' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSpotlightColor(item.id)}
                  className={`w-6 h-6 rounded-full ${item.color} ${item.shadow} border shadow-lg transition-transform ${
                    spotlightColor === item.id ? 'scale-125 border-white ring-2 ring-cyan-400/50' : 'border-transparent opacity-60 hover:opacity-100 hover:scale-110'
                  }`}
                />
              ))}
            </div>
          </div>

        </div>
      </div>

    </section>
  );
}
