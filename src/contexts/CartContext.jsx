'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { addLine, cartCount, cartTotal, detailLines, lineKey, sanitizeLines } from '@/lib/cart';

const STORAGE_KEY = 'novaframe_carrito';
const CartContext = createContext(null);

function readStorage() {
  try {
    return sanitizeLines(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    // Guardado dañado o navegador sin almacenamiento: se empieza vacío.
    return [];
  }
}

export function CartProvider({ children }) {
  // Se empieza vacío y se lee después de montar: el HTML estático no conoce el
  // carrito, y leerlo antes hacía que React descartara la página (error 418).
  const [lines, setLines] = useState([]);
  const [ready, setReady] = useState(false);
  const [lastRemoved, setLastRemoved] = useState(null); // para deshacer aunque el carrito quede vacío
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setLines(readStorage());
    setReady(true);
    // Mantiene igual el carrito cuando la tienda está abierta en dos pestañas.
    const onStorage = (e) => { if (e.key === STORAGE_KEY) setLines(readStorage()); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Sin espacio o en modo privado: el carrito sigue vivo en esta visita.
    }
  }, [lines, ready]);

  const add = useCallback((line) => { setLines((prev) => addLine(prev, line)); setLastRemoved(null); }, []);
  const remove = useCallback((key) => {
    setLastRemoved(lines.find((l) => lineKey(l) === key) ?? null);
    setLines((prev) => prev.filter((l) => lineKey(l) !== key));
  }, [lines]);
  const setQuantity = useCallback((key, quantity) => setLines((prev) => sanitizeLines(
    prev.map((l) => (lineKey(l) === key ? { ...l, quantity } : l)),
  )), []);
  const clear = useCallback(() => { setLines([]); setLastRemoved(null); }, []);

  const value = useMemo(() => ({
    ready,
    items: detailLines(lines), // [{ key, slug, size, quantity, piece, unitPrice, total }]
    lines,
    count: cartCount(lines),
    total: cartTotal(lines),
    has: (slug) => lines.some((l) => l.slug === slug),
    add, remove, setQuantity, clear, lastRemoved,
    isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false),
  }), [ready, lines, lastRemoved, isOpen, add, remove, setQuantity, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart necesita CartProvider');
  return value;
}
