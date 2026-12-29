"use client";

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SAMPLE_PRODUCTS } from '@/types';
import { Play, Pause, Maximize, AlertCircle, CheckCircle, Video, Image as ImageIcon, Crosshair, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export default function ARPreviewAdmin() {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [overlayOpacity, setOverlayOpacity] = useState(0.8);
  const [targetHealth, setTargetHealth] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const videoRef = useRef(null);

  // Filter products that have arData
  const arProducts = SAMPLE_PRODUCTS.filter(p => p.arData?.enabled);
  const nonArProducts = SAMPLE_PRODUCTS.filter(p => !p.arData?.enabled);

  // Select first AR product by default
  useEffect(() => {
    if (arProducts.length > 0 && !selectedProduct) {
      handleProductSelect(arProducts[0]);
    }
  }, []);

  const handleProductSelect = (product) => {
    setSelectedProduct(product);
    setIsPlaying(false);
    setTargetHealth(null);
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  // Simulate target analysis
  const analyzeTarget = () => {
    if (!selectedProduct) return;
    setIsAnalyzing(true);
    setTargetHealth(null);
    
    // Simulate network/processing delay
    setTimeout(() => {
      // Fake heuristic: products with 'dark' theme might have lower contrast, etc.
      const isDark = selectedProduct.theme === 'Dark';
      const isComplex = selectedProduct.tags?.length > 2;
      
      let score = 85;
      if (isDark) score -= 15;
      if (isComplex) score += 10;
      
      setTargetHealth({
        score: Math.min(100, Math.max(0, score)),
        status: score > 75 ? 'Óptimo' : score > 50 ? 'Aceptable' : 'Pobre',
        features: Math.floor(Math.random() * 500) + 200 // Mock feature points
      });
      setIsAnalyzing(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-neon-pink selection:text-white flex flex-col">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-gray-400 hover:text-white transition-colors">
              ← Dashboard
            </Link>
            <div className="h-4 w-px bg-white/20"></div>
            <h1 className="text-lg font-bold tracking-widest uppercase">
              <span className="text-neon-pink">AR</span> Live Preview
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-2 w-2 rounded-full bg-neon-cyan animate-pulse"></span>
            <span className="text-xs tracking-widest text-gray-400 uppercase">Engine Active</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full flex overflow-hidden h-[calc(100vh-64px)]">
        
        {/* Sidebar: Product Selection */}
        <aside className="w-80 border-r border-white/10 bg-black/20 overflow-y-auto flex flex-col">
          <div className="p-4 border-b border-white/5">
            <h2 className="text-xs text-gray-500 uppercase tracking-widest mb-4">Obras con AR Activo</h2>
            <div className="space-y-2">
              {arProducts.map(product => (
                <button
                  key={product.id}
                  onClick={() => handleProductSelect(product)}
                  className={`w-full text-left p-3 rounded-lg border transition-all duration-300 flex items-center justify-between ${
                    selectedProduct?.id === product.id
                      ? 'border-neon-cyan bg-neon-cyan/10'
                      : 'border-white/5 hover:border-white/20 hover:bg-white/5'
                  }`}
                >
                  <div className="truncate">
                    <p className="text-sm font-medium truncate">{product.name}</p>
                    <p className="text-xs text-gray-500 truncate">{product.nodeId}</p>
                  </div>
                  <ChevronRight className={`w-4 h-4 ${selectedProduct?.id === product.id ? 'text-neon-cyan' : 'text-gray-600'}`} />
                </button>
              ))}
              {arProducts.length === 0 && (
                <p className="text-xs text-gray-500 italic p-4 text-center">No hay obras con AR habilitado.</p>
              )}
            </div>
          </div>

          <div className="p-4">
            <h2 className="text-xs text-gray-500 uppercase tracking-widest mb-4">Obras sin AR (Testing)</h2>
            <div className="space-y-2 opacity-60">
              {nonArProducts.map(product => (
                <button
                  key={product.id}
                  onClick={() => handleProductSelect(product)}
                  className={`w-full text-left p-3 rounded-lg border transition-all duration-300 ${
                    selectedProduct?.id === product.id
                      ? 'border-white/40 bg-white/10'
                      : 'border-white/5 hover:border-white/20 hover:bg-white/5'
                  }`}
                >
                  <p className="text-sm font-medium truncate">{product.name}</p>
                  <p className="text-xs text-gray-500 truncate">{product.nodeId}</p>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Preview Area */}
        <div className="flex-1 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-zinc-900 via-black to-black p-6 flex flex-col relative">
          
          {selectedProduct ? (
            <div className="flex-1 flex flex-col items-center justify-center relative">
              
              {/* Controls Bar */}
              <div className="absolute top-0 w-full flex items-center justify-between z-20">
                <div className="flex items-center gap-4 bg-black/60 backdrop-blur-md border border-white/10 rounded-full px-4 py-2">
                  <span className="text-xs font-bold tracking-widest text-gray-300 uppercase">{selectedProduct.name}</span>
                  {selectedProduct.arData && (
                    <span className="text-[10px] bg-neon-cyan/20 text-neon-cyan px-2 py-0.5 rounded-full border border-neon-cyan/30 uppercase tracking-wider">
                      Target {selectedProduct.arData.targetIndex}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md border border-white/10 rounded-full px-4 py-2">
                  <span className="text-xs text-gray-400">Opacidad AR</span>
                  <input 
                    type="range" 
                    min="0" max="1" step="0.05"
                    value={overlayOpacity}
                    onChange={(e) => setOverlayOpacity(parseFloat(e.target.value))}
                    className="w-24 accent-neon-pink"
                  />
                </div>
              </div>

              {/* Visualization Canvas */}
              <div className="relative mt-12 mb-8 w-full max-w-2xl aspect-[3/4] flex items-center justify-center">
                {/* Physical Artwork (Image) */}
                <div className="absolute inset-0 shadow-2xl shadow-neon-pink/10 rounded-sm overflow-hidden border border-white/10 bg-zinc-900 flex items-center justify-center">
                  <img 
                    src={selectedProduct.imageUrl} 
                    alt={selectedProduct.name}
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute top-4 left-4 bg-black/80 p-2 rounded-md backdrop-blur-md border border-white/10 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-gray-400" />
                    <span className="text-[10px] tracking-widest text-gray-400 uppercase">Target Físico</span>
                  </div>
                </div>

                {/* AR Video Overlay */}
                {selectedProduct.arData ? (
                  <motion.div 
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                    style={{ opacity: overlayOpacity }}
                  >
                    <video 
                      ref={videoRef}
                      src={selectedProduct.arData.video}
                      className="w-full h-full object-contain mix-blend-screen"
                      loop
                      muted
                      playsInline
                    />
                    <div className="absolute bottom-4 right-4 bg-black/80 p-2 rounded-md backdrop-blur-md border border-neon-cyan/30 flex items-center gap-2">
                      <Video className="w-4 h-4 text-neon-cyan" />
                      <span className="text-[10px] tracking-widest text-neon-cyan uppercase">Capa AR</span>
                    </div>
                  </motion.div>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-none opacity-0 hover:opacity-100 transition-opacity">
                    <div className="bg-black/80 px-4 py-3 rounded-lg border border-red-500/30 flex items-center gap-3">
                      <AlertCircle className="w-5 h-5 text-red-400" />
                      <span className="text-sm text-red-200">No hay video AR configurado para esta obra. Usa el Hub Central para editar.</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Player Controls */}
              {selectedProduct.arData && (
                <div className="flex items-center gap-4">
                  <button 
                    onClick={togglePlay}
                    className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center hover:bg-neon-cyan hover:text-black transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_0_30px_rgba(0,255,255,0.4)]"
                  >
                    {isPlaying ? <Pause className="w-6 h-6 ml-0.5" /> : <Play className="w-6 h-6 ml-1" />}
                  </button>
                  <button 
                    onClick={() => {
                      if (videoRef.current) {
                        videoRef.current.currentTime = 0;
                        videoRef.current.play();
                        setIsPlaying(true);
                      }
                    }}
                    className="px-6 py-3 rounded-full border border-white/20 hover:bg-white/10 transition-colors text-sm font-medium tracking-wide uppercase"
                  >
                    Reiniciar Loop
                  </button>
                </div>
              )}

            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
              <Crosshair className="w-16 h-16 mb-4 opacity-20" />
              <p className="tracking-widest uppercase text-sm">Selecciona una obra para analizar</p>
            </div>
          )}

          {/* Diagnostic Panel */}
          <AnimatePresence>
            {selectedProduct && (
              <motion.div 
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 50, opacity: 0 }}
                className="absolute bottom-6 right-6 w-80 bg-black/80 backdrop-blur-xl border border-white/10 rounded-xl p-5 shadow-2xl"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold tracking-widest uppercase text-gray-400">Análisis MindAR</h3>
                  <button 
                    onClick={analyzeTarget}
                    disabled={isAnalyzing}
                    className="text-[10px] bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-md uppercase tracking-wider transition-colors disabled:opacity-50"
                  >
                    {isAnalyzing ? 'Analizando...' : 'Ejecutar Test'}
                  </button>
                </div>

                {isAnalyzing ? (
                  <div className="h-24 flex items-center justify-center">
                    <div className="flex gap-1">
                      {[0, 1, 2].map(i => (
                        <motion.div
                          key={i}
                          animate={{ height: ['8px', '24px', '8px'] }}
                          transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                          className="w-1.5 bg-neon-pink rounded-full"
                        />
                      ))}
                    </div>
                  </div>
                ) : targetHealth ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-400">Confianza de Tracking</span>
                        <span className={targetHealth.score > 75 ? 'text-green-400' : 'text-yellow-400'}>
                          {targetHealth.score}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }} 
                          animate={{ width: `${targetHealth.score}%` }} 
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className={`h-full ${targetHealth.score > 75 ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-yellow-500'}`}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white/5 p-2 rounded-lg border border-white/5">
                        <span className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1">Estado</span>
                        <span className="text-sm font-medium flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-green-400" />
                          {targetHealth.status}
                        </span>
                      </div>
                      <div className="bg-white/5 p-2 rounded-lg border border-white/5">
                        <span className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1">Features</span>
                        <span className="text-sm font-medium">{targetHealth.features} pts</span>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="h-24 flex items-center justify-center text-xs text-gray-600 text-center px-4">
                    Ejecuta el análisis para verificar la viabilidad de la imagen como marcador AR.
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </main>
    </div>
  );
}
