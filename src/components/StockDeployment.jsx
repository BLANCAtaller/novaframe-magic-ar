'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useVelocity, useMotionTemplate } from 'framer-motion';
import { 
  Activity, 
  ChevronRight,
  Database,
  Layers,
  Terminal as TerminalIcon,
  Filter,
  Package,
  RotateCcw,
  Truck,
  Headset,
  Maximize2,
  Grid,
  Globe,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  Heart,
  ShoppingCart,
  Eye,
  Star,
  ArrowUpRight,
  Sparkles,
  X,
  ChevronLeft,
  Clock
} from 'lucide-react';
import { AVAILABLE_STOCK, STOCK_CATEGORIES } from '@/data/stockPieces';
import Image from 'next/image';
import { useTerminal } from '@/contexts/TerminalContext';
import { useLang } from '@/contexts/LanguageContext';
import translations from '@/lib/translations';
import { cn, formatNumber } from '@/lib/utils';
import dynamic from 'next/dynamic';



export default function StockDeployment() {
  const { lang } = useLang();
  const t = translations[lang].stock;
  
  useEffect(() => {
    document.title = `${t.heroTitle} — NovaFrame`;
  }, [t.heroTitle]);

  const [selectedTheme, setSelectedTheme] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const { openProduct } = useTerminal();
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 12;

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Mouse tilt logic
  const xRaw = useMotionValue(0);
  const yRaw = useMotionValue(0);
  const smoothX = useSpring(xRaw, { stiffness: 80, damping: 25, mass: 2.5 });
  const smoothY = useSpring(yRaw, { stiffness: 80, damping: 25, mass: 2.5 });
  
  const rotateX = useTransform(smoothY, [-500, 500], [25, -25]);
  const rotateY = useTransform(smoothX, [-500, 500], [-25, 25]);
  
  const xVelocity = useVelocity(smoothX);
  const yVelocity = useVelocity(smoothY);
  const glitchOffsetX = useTransform(xVelocity, [-2000, 0, 2000], [20, 0, -20], { clamp: true });
  const glitchOffsetY = useTransform(yVelocity, [-2000, 0, 2000], [10, 0, -10], { clamp: true });
  const mouseSkewX = useTransform(xVelocity, [-2000, 0, 2000], [-10, 0, 10], { clamp: true });
  
  const textGlitchShadow = useMotionTemplate`${glitchOffsetX}px ${glitchOffsetY}px 0px rgba(6,182,212,0.6), calc(-1 * ${glitchOffsetX}px) calc(-1 * ${glitchOffsetY}px) 0px rgba(236,72,153,0.6)`;

  const handleMouseMove = (e) => {
    if (isMobile) return;
    const { clientX, clientY } = e;
    const moveX = clientX - window.innerWidth / 2;
    const moveY = clientY - window.innerHeight / 2;
    xRaw.set(moveX);
    yRaw.set(moveY);
  };

  const allProducts = useMemo(() => {
    let result = AVAILABLE_STOCK
      .filter(p => selectedTheme.length === 0 || selectedTheme.includes(p.category))
      .filter(p => !searchQuery || (p.name?.toLowerCase().includes(searchQuery.toLowerCase()) || p.description?.toLowerCase().includes(searchQuery.toLowerCase())));

    return result;
  }, [selectedTheme, searchQuery]);

  const { paginatedProducts, totalPages } = useMemo(() => {
    const total = Math.ceil(allProducts.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    return {
      paginatedProducts: allProducts.slice(start, end),
      totalPages: total
    };
  }, [allProducts, currentPage]);

  const toggleFilter = (item, state, setState) => {
    setState(state.includes(item) ? state.filter(i => i !== item) : [...state, item]);
  };

  const clearAllFilters = () => {
    setSelectedTheme([]);
    setSearchQuery('');
  };

  const activeFilterCount = selectedTheme.length + (searchQuery ? 1 : 0);

  const renderFilterPanel = () => (
    <div className="space-y-8">
      <div>
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-neon-cyan transition-colors" size={16} />
          <input 
            type="text"
            placeholder="BUSCAR EN STOCK..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-11 pr-4 focus:outline-none focus:border-neon-cyan/40 focus:bg-white/[0.08] transition-all placeholder:text-white/15 text-xs font-bold tracking-widest text-white"
          />
        </div>
      </div>

      <div>
        <h3 className="text-[10px] font-bold mb-4 flex items-center gap-2 text-white/40 tracking-[0.2em] uppercase">
          <Grid size={12} className="text-neon-pink" /> CATEGORÍA
        </h3>
        <div className="space-y-2">
          {STOCK_CATEGORIES.map(theme => (
            <button key={theme} onClick={() => toggleFilter(theme, selectedTheme, setSelectedTheme)}
              className={cn(
                "w-full flex items-center justify-between p-3 rounded-xl border transition-all text-[10px] font-mono font-bold",
                selectedTheme.includes(theme) 
                  ? "bg-neon-pink/10 border-neon-pink/40 text-neon-pink"
                  : "bg-white/[0.03] border-white/5 text-white/40 hover:bg-white/[0.06]"
              )}>
              <span>{theme.toUpperCase()}</span>
              {selectedTheme.includes(theme) && <div className="w-2 h-2 rounded-full bg-neon-pink" />}
            </button>
          ))}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button onClick={clearAllFilters} className="w-full py-3 border border-white/10 rounded-xl text-[10px] font-mono text-white/40 hover:text-white hover:border-white/30 transition-all tracking-widest uppercase">
          LIMPIAR ({activeFilterCount})
        </button>
      )}
    </div>
  );

  return (
    <div 
      onMouseMove={handleMouseMove}
      className="relative min-h-screen bg-black text-white selection:bg-neon-cyan/30 overflow-x-hidden perspective-1000"
    >
      {/* Background elements handled by RootLayout */}
      
      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-24">
        {/* Hero Section */}
        <section className="mb-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
            <div className="max-w-3xl">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-3 px-3 py-1 rounded-full border border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan text-[10px] font-black tracking-[0.3em] mb-6 shadow-[0_0_20px_rgba(6,182,212,0.15)]"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse" />
                {t.statusBadge}
              </motion.div>
              
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                style={{ 
                  rotateX: isMobile ? 0 : rotateX, 
                  rotateY: isMobile ? 0 : rotateY, 
                  textShadow: isMobile ? 'none' : textGlitchShadow,
                  skewX: isMobile ? 0 : mouseSkewX,
                  transformStyle: 'preserve-3d'
                }}
                className="text-5xl md:text-8xl font-black tracking-tighter mb-6 uppercase leading-[0.85] relative"
              >
                <span className="block">{t.heroTitle}</span>
                <span className="relative inline-block text-transparent bg-clip-text bg-gradient-to-r from-neon-cyan via-white to-white/20">
                  {t.heroSubtitle.split(' // ')[0]}
                  {/* Glitch layers */}
                  {!isMobile && (
                    <>
                      <span className="absolute inset-0 text-neon-cyan/30 translate-x-[2px] -z-10 blur-[1px] animate-pulse">
                        {t.heroSubtitle.split(' // ')[0]}
                      </span>
                      <span className="absolute inset-0 text-neon-pink/30 -translate-x-[2px] -z-10 blur-[1px] animate-pulse">
                        {t.heroSubtitle.split(' // ')[0]}
                      </span>
                    </>
                  )}
                </span>
              </motion.h1>
              
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-lg text-white/40 max-w-2xl leading-relaxed font-medium"
              >
                {t.heroDesc}
              </motion.p>
            </div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="lg:mb-2"
            >
              <div className="p-8 rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-neon-cyan/5 blur-3xl group-hover:bg-neon-cyan/10 transition-colors" />
                <div className="relative z-10 flex flex-col gap-1">
                  <span className="text-[10px] font-mono text-white/20 tracking-widest uppercase mb-2">{t.stockLabel}</span>
                  <span className="text-5xl font-black text-white tracking-tighter flex items-baseline gap-2">
                    {allProducts.length}
                    <span className="text-sm text-neon-cyan font-mono tracking-widest uppercase">Unidades</span>
                  </span>
                  <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-3">
                    <Truck size={14} className="text-neon-cyan" />
                    <span className="text-[10px] font-mono text-neon-cyan/60 tracking-widest uppercase">LOGÍSTICA_PRIORITARIA_ACTIVA</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Main Content Area */}
        <section id="stock-inventory" className="relative">
          <div className="flex flex-col lg:flex-row gap-12">
            {/* Desktop Filters Sidebar */}
            {!isMobile && (
              <aside className="w-64 shrink-0 h-fit sticky top-32">
                {renderFilterPanel()}
              </aside>
            )}

            {/* Product Grid Container */}
            <div className="flex-1">
              {/* Grid Header / Mobile Toggle */}
              <div className="flex items-center justify-between mb-10 pb-6 border-b border-white/5">
                <div className="flex items-center gap-4">
                  <LayoutGrid size={18} className="text-white/20" />
                  <span className="text-[10px] font-mono text-white/40 tracking-[0.3em] uppercase">VISTA_GRID // {allProducts.length} RESULTADOS</span>
                </div>
                
                {isMobile && (
                  <button 
                    onClick={() => setIsMobileFilterOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black tracking-widest uppercase"
                  >
                    <Filter size={14} /> FILTROS
                  </button>
                )}
              </div>

              {/* Grid */}
              <AnimatePresence mode="wait">
                {allProducts.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="h-96 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-3xl"
                  >
                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-6 border border-white/10">
                      <Search size={24} className="text-white/10" />
                    </div>
                    <p className="text-xs font-mono text-white/20 tracking-widest uppercase">{t.emptyState}</p>
                  </motion.div>
                ) : (
                  <motion.div 
                    layout
                    className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8"
                  >
                    {paginatedProducts.map((product, idx) => (
                      <motion.div 
                        key={product.id}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.3, delay: (idx % ITEMS_PER_PAGE) * 0.03 }}
                        onClick={() => openProduct(product, 'stock')}
                        className="group cursor-pointer"
                      >
                        <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] group-hover:border-neon-cyan/30 transition-all duration-500 bg-[#080808]">
                          <div className="relative w-full aspect-[3/4] overflow-hidden bg-[#050505]">
                            <Image src={product.imageUrl} alt={product.name} fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                              className="object-contain transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100" />
                            
                            {/* Scanning Line Effect */}
                            <div className="absolute inset-x-0 h-[1px] bg-neon-cyan/30 shadow-[0_0_10px_rgba(6,182,212,0.5)] z-20 animate-scan pointer-events-none" />
                            
                            {/* CRT Overlay */}
                            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.03),rgba(0,255,0,0.01),rgba(0,0,118,0.03))] bg-[length:100%_2px,3px_100%] pointer-events-none z-10 opacity-20" />

                            <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/20 to-transparent opacity-80" />
                            
                            {/* Stock Badge */}
                            <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
                              <span className="px-2.5 py-1 rounded-lg text-[8px] font-black tracking-widest uppercase border border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan backdrop-blur-sm flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                                <Clock size={10} className="animate-pulse" /> {t.readyLabel}
                              </span>
                            </div>

                            <div className="absolute top-4 right-4 z-10 flex flex-col gap-2 opacity-40 group-hover:opacity-100 transition-opacity duration-500">
                              <button className="w-9 h-9 bg-black/60 backdrop-blur-md border border-white/10 rounded-xl flex items-center justify-center text-white hover:text-neon-pink hover:border-neon-pink/30 transition-all shadow-xl">
                                <Heart size={14} />
                              </button>
                              <button className="w-9 h-9 bg-black/60 backdrop-blur-md border border-white/10 rounded-xl flex items-center justify-center text-white hover:text-neon-cyan hover:border-neon-cyan/30 transition-all shadow-xl">
                                <ShoppingCart size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="p-5">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[9px] font-mono text-white/25 uppercase tracking-widest">{product.category || 'GENERAL'}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-[8px] font-mono text-white/15 uppercase">{product.nodeId}</span>
                              </div>
                            </div>
                            
                            <h3 className="text-base font-black tracking-tight text-white mb-4 uppercase group-hover:text-neon-cyan transition-colors leading-tight">{product.name || 'UNKNOWN ARTIFACT'}</h3>
                            
                            {/* Price and Size Info - High Visibility */}
                            <div className="mb-4 flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/[0.05]">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-[7px] font-bold text-white/30 uppercase tracking-[0.2em]">TAMAÑO FÍSICO</span>
                                <span className="text-[10px] font-bold text-white tracking-widest flex items-center gap-1.5">
                                  <Maximize2 size={10} className="text-neon-pink" /> {product.size || '40x50cm'}
                                </span>
                              </div>
                              <div className="flex flex-col items-end gap-0.5">
                                <span className="text-[7px] font-bold text-neon-cyan uppercase tracking-[0.2em]">PRECIO STOCK</span>
                                <div className="flex items-baseline gap-1">
                                  <span className="text-lg font-black text-white tracking-tighter">
                                    ${formatNumber(product.price)}
                                  </span>
                                  <span className="text-[8px] font-bold text-neon-cyan tracking-widest uppercase">MXN</span>
                                </div>
                              </div>
                            </div>

                            <p className="text-[11px] text-white/30 leading-relaxed line-clamp-2 mb-5">{product.description || 'No data available.'}</p>
                            
                            <button className="w-full py-3.5 bg-neon-cyan text-black font-black text-[10px] tracking-[0.2em] uppercase rounded-xl flex items-center justify-center gap-2 hover:bg-white transition-all shadow-[0_8px_30px_rgba(6,182,212,0.2)] group/btn">
                                {t.buyNow} 
                                <ArrowUpRight size={14} className="transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-16 flex items-center justify-center gap-4">
                  <button onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}
                    className={cn("p-3 rounded-xl border transition-all", currentPage === 1 ? "opacity-20 cursor-not-allowed border-white/5" : "border-white/10 hover:border-neon-cyan text-white/40 hover:text-neon-cyan")}>
                    <ChevronLeft size={16} />
                  </button>
                  <div className="flex items-center gap-2">
                    {[...Array(totalPages)].map((_, i) => (
                      <button key={i} onClick={() => setCurrentPage(i + 1)}
                        className={cn("min-w-[44px] h-11 rounded-xl font-mono text-[10px] font-bold tracking-widest transition-all border",
                        currentPage === i + 1 ? "bg-neon-cyan/10 border-neon-cyan text-neon-cyan shadow-[0_0_15px_rgba(6,182,212,0.2)]" : "bg-white/5 border-white/5 text-white/40 hover:bg-white/10 hover:text-white")}>
                        {String(i + 1).padStart(2, '0')}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages}
                    className={cn("p-3 rounded-xl border transition-all", currentPage === totalPages ? "opacity-20 cursor-not-allowed border-white/5" : "border-white/10 hover:border-neon-cyan text-white/40 hover:text-neon-cyan")}>
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>


        {/* Global Footer Navigation */}
        <section className="mt-40 text-center">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }}>
            <h3 className="text-xs font-mono text-white/20 tracking-[0.5em] uppercase mb-8">FIN_DE_LÍNEA_INVENTARIO</h3>
            <button 
              onClick={() => window.location.href = '/top-deployments'}
              className="px-10 py-5 bg-white/[0.03] border border-white/10 rounded-2xl text-[10px] font-black tracking-[0.3em] uppercase hover:bg-white/10 hover:border-white/30 transition-all"
            >
              {t.backToCatalog}
            </button>
          </motion.div>
        </section>


      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {isMobileFilterOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" onClick={() => setIsMobileFilterOpen(false)} />
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              className="fixed top-0 left-0 bottom-0 w-80 bg-[#0a0a0a] border-r border-white/10 z-50 overflow-y-auto p-6"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-sm font-black tracking-widest uppercase">FILTROS STOCK</h3>
                <button onClick={() => setIsMobileFilterOpen(false)} className="p-2 text-white/40 hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>
              {renderFilterPanel()}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
