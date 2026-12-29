'use client';

import React from 'react';
import dynamic from 'next/dynamic';

const StockDeployment = dynamic(() => import('@/components/StockDeployment'), { 
  ssr: false,
  loading: () => <div className="min-h-screen bg-black flex items-center justify-center text-neon-cyan font-mono text-xs tracking-[0.3em] uppercase">CARGANDO_RESERVA_TACTICA...</div>
});

export default function StockPage() {
  return (
    <StockDeployment />
  );
}
