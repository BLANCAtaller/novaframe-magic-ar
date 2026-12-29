'use client';
import React, { useEffect, useRef, useState } from 'react';
import { Compiler } from 'mind-ar/dist/mindar-image.prod.js';

export default function CompileView() {
  const [status, setStatus] = useState('Loading image...');
  const imgRef = useRef(null);

  useEffect(() => {
    const compile = async () => {
      try {
        if (!imgRef.current) return;
        setStatus('Compiling...');
        const compiler = new Compiler();
        
        const image = new Image();
        image.src = '/images/products/lego-alice/color/lego-alice-v1.webp';
        await new Promise((resolve) => {
          image.onload = resolve;
        });

        await compiler.compileImageTargets([image], (progress) => {
          setStatus(`Compiling: ${progress.toFixed(2)}%`);
        });

        const exportedBuffer = await compiler.exportData();
        // Se descarga en vez de subirse: la página es estática, y mandar la clave de
        // administrador desde aquí la dejaría visible para cualquiera en el código público.
        const url = URL.createObjectURL(new Blob([exportedBuffer]));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'reconocimiento.mind';
        link.click();
        URL.revokeObjectURL(url);
        setStatus('Listo: se descargó reconocimiento.mind');
      } catch (err) {
        setStatus(`Error: ${err.message}`);
        console.error(err);
      }
    };
    compile();
  }, []);

  return (
    <div style={{ color: 'white', padding: '50px' }}>
      <h1>{status}</h1>
      <img ref={imgRef} src="/images/products/lego-alice/color/lego-alice-v1.webp" style={{ width: '300px', display: 'none' }} />
    </div>
  );
}
