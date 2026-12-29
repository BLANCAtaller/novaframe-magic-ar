'use client';
import AddToCartButton from '@/components/carrito/AddToCartButton';
import { useLang } from '@/contexts/LanguageContext';
export default function P() {
  const { setLang } = useLang();
  return <div className="space-y-6 p-6" style={{ minHeight: '160vh' }}>
    <button onClick={() => setLang('EN')} id="en">EN</button>
    <div style={{ height: 250 }} />
    <div id="a"><AddToCartButton slug="geisha-pop-art" /></div>
    <div id="b"><AddToCartButton slug="matias-bubble-bath" size="60x80cm" /></div>
    <div id="c"><AddToCartButton slug="tu-foto" size="90x120cm" /></div>
    <div id="h"><AddToCartButton slug="tu-foto" size="90x120cm" landscape /></div><div id="d"><AddToCartButton slug="alicia" /></div>
  </div>;
}
