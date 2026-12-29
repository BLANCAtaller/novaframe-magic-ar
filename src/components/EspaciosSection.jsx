'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { cn } from '@/lib/utils';

const espacios = [
  {
    id: 'sala',
    label: 'Sala',
    labelEN: 'Living Room',
    img: '/mockups/living_room.png',
    desc: 'El centro de tu hogar merece una pieza que inspire.',
    descEN: 'The heart of your home deserves art that inspires.',
  },
  {
    id: 'pasillo',
    label: 'Pasillo',
    labelEN: 'Hallway',
    img: '/mockups/hallway.png',
    desc: 'Transforma cada llegada en una experiencia visual.',
    descEN: 'Turn every arrival into a visual experience.',
  },
  {
    id: 'loft',
    label: 'Loft / Oficina',
    labelEN: 'Loft / Office',
    img: '/mockups/loft.png',
    desc: 'Dale carácter a tu espacio de trabajo o estudio.',
    descEN: 'Give character to your workspace or studio.',
  },
];

export default function EspaciosSection({ lang = 'ES' }) {
  const [active, setActive] = useState('sala');
  const current = espacios.find(e => e.id === active);

  return (
    <section className="py-24 bg-black relative overflow-hidden">
      {/* Subtle grid background */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(#0ff 1px, transparent 1px), linear-gradient(90deg, #0ff 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      <div className="max-w-7xl mx-auto px-6 relative z-10">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neon-cyan/10 border border-neon-cyan/20 text-neon-cyan text-xs font-mono font-bold tracking-widest mb-6">
            <span className="w-2 h-2 rounded-full bg-neon-cyan animate-pulse" />
            {lang === 'ES' ? 'ESPACIOS A DECORAR' : 'SPACES TO DECORATE'}
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4 font-mono tracking-tight">
            {lang === 'ES' ? 'Arte para cada rincón' : 'Art for every corner'}
          </h2>
          <p className="text-white/50 text-lg max-w-xl mx-auto font-sans">
            {lang === 'ES'
              ? 'Desde tu sala hasta tu oficina — NovaFrame transforma cualquier espacio.'
              : 'From your living room to your office — NovaFrame transforms any space.'}
          </p>
        </motion.div>

        {/* Tab selector */}
        <div className="flex justify-center gap-3 mb-10 flex-wrap">
          {espacios.map(e => (
            <button
              key={e.id}
              onClick={() => setActive(e.id)}
              className={cn(
                "px-5 py-2 rounded text-sm font-mono font-bold tracking-wider border transition-all",
                active === e.id
                  ? "bg-neon-cyan text-black border-neon-cyan"
                  : "bg-transparent text-white/50 border-white/20 hover:border-neon-cyan/50 hover:text-white"
              )}
            >
              {lang === 'ES' ? e.label : e.labelEN}
            </button>
          ))}
        </div>

        {/* Mockup image */}
        <motion.div
          key={active}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="relative w-full max-w-4xl mx-auto rounded-lg overflow-hidden border border-white/10 shadow-[0_0_60px_rgba(0,255,255,0.08)]"
        >
          <Image
            src={current.img}
            alt={lang === 'ES' ? current.label : current.labelEN}
            width={1200}
            height={700}
            className="w-full h-auto object-cover"
            priority
          />
          {/* Overlay label */}
          <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
            <p className="text-white font-sans text-base md:text-lg">
              {lang === 'ES' ? current.desc : current.descEN}
            </p>
          </div>
        </motion.div>

        {/* Quality commitment text */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="mt-16 max-w-3xl mx-auto text-center px-4"
        >
          <p className="text-white/70 text-base md:text-lg font-sans leading-relaxed">
            {lang === 'ES' ? (
              <>
                Nuestro compromiso con la excelencia. Utilizamos{' '}
                <span className="text-neon-cyan font-semibold">tecnología de vanguardia</span>{' '}
                y materiales de{' '}
                <span className="text-neon-cyan font-semibold">primera calidad</span>{' '}
                para imprimir tus cuadros, garantizando colores vivos, detalles nítidos y{' '}
                <span className="text-neon-cyan font-semibold">durabilidad excepcional</span>.
                Además, ofrecemos una amplia{' '}
                <span className="text-neon-cyan font-semibold">variedad de tamaños y formatos</span>{' '}
                para adaptarnos a cualquier espacio, desde el salón de tu hogar hasta tu oficina.
              </>
            ) : (
              <>
                Our commitment to excellence. We use{' '}
                <span className="text-neon-cyan font-semibold">cutting-edge technology</span>{' '}
                and{' '}
                <span className="text-neon-cyan font-semibold">premium materials</span>{' '}
                to print your artwork, ensuring vivid colors, sharp details and{' '}
                <span className="text-neon-cyan font-semibold">exceptional durability</span>.
                We offer a wide{' '}
                <span className="text-neon-cyan font-semibold">variety of sizes and formats</span>{' '}
                to fit any space.
              </>
            )}
          </p>
        </motion.div>

      </div>
    </section>
  );
}
