'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

const LanguageContext = createContext();
const STORAGE_KEY = 'novaframe-idioma';

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('ES');

  // Se lee después de montar: el HTML siempre sale en español y leerlo antes rompería la hidratación.
  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === 'EN') setLang('EN');
    } catch { /* Sin almacenamiento (modo privado) se queda en español. */ }
  }, []);

  const toggleLang = (newLang) => {
    setLang(newLang);
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
    } catch { /* Solo se pierde la preferencia al recargar. */ }
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang: toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLang = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLang must be used within a LanguageProvider');
  }
  return context;
};

/** Texto en los dos idiomas donde se usa: `const t = useT(); t('Comprar', 'Buy')`. */
export const useT = () => {
  const { lang } = useLang();
  return (es, en) => (lang === 'EN' ? en : es);
};
