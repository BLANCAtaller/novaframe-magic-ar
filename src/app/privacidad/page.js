import { WORKSHOP } from '@/config/store';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';

export const metadata = {
  title: 'Aviso de privacidad',
  description: 'Qué datos pide NovaFrame, para qué los usa y cómo pedir que los corrijamos o los borremos.',
  alternates: { canonical: '/privacidad/' },
};

const WHATSAPP = `https://wa.me/${NOVAFRAME_WHATSAPP}?text=${encodeURIComponent('Hola, quiero hacer una solicitud sobre mis datos personales.')}`;
const PHONE = `+52 ${NOVAFRAME_WHATSAPP.slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3')}`;
const link = 'font-bold underline decoration-neon-blue underline-offset-4 hover:text-neon-blue';

function Part({ title, children }) {
  return (
    <section className="border-t border-white/15 py-8">
      <h2 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h2>
      <div className="mt-4 space-y-4 text-lg leading-relaxed text-white/85">{children}</div>
    </section>
  );
}

// Contenido que pide el artículo 15 de la Ley Federal de Protección de Datos Personales en Posesión
// de los Particulares. Si la tienda empieza a pedir otro dato o a usar otro servicio, cambiarlo aquí.
export default function Privacidad() {
  return (
    <article lang="es-MX" className="mx-auto max-w-[46rem] px-4 pb-24 pt-10 sm:px-6 lg:pt-16">
      <h1 className="text-[clamp(2.6rem,9vw,5rem)] font-black leading-[0.9] tracking-tighter">Aviso de privacidad</h1>
      <p className="mb-10 mt-6 text-lg text-white/85">Última actualización: 29 de diciembre de 2026.</p>

      <Part title="Quién cuida tus datos">
        <p>Jesus Rodriguez (NovaFrame), con domicilio en Mexicas 7129, colonia {WORKSHOP.area}, C.P. {WORKSHOP.postalCode}, {WORKSHOP.city}, México, es responsable de tus datos personales.</p>
      </Part>
      <Part title="Qué datos usamos">
        <p>Tu nombre, tu teléfono, la dirección de entrega si pides que te lo llevemos o enviemos, y lo que escribas en la nota del pedido o nos mandes por WhatsApp, como fotos, nombres, fechas o canciones para tu cuadro.</p>
        <p>No pedimos datos sensibles ni datos de tarjeta. Si nos mandas fotos de otras personas, asegúrate de tener su permiso.</p>
      </Part>
      <Part title="Para qué los usamos">
        <p>Para preparar, cobrar y entregar tu pedido, y para responderte. Sin ellos no podemos atenderlo, y por eso no necesitamos pedirte un permiso aparte.</p>
        <p>No los usamos para mandarte publicidad ni mostramos tus fotos. Si algún día quisiéramos enseñar tu cuadro, te pediríamos permiso antes.</p>
      </Part>
      <Part title="Dónde quedan">
        <p>Tu pedido llega a NovaFrame por WhatsApp, y una copia puede guardarse en Google Firebase, el servicio donde llevamos los pedidos. No vendemos tus datos. Los damos a la paquetería solo para entregarte.</p>
        <p>Lo que escribes en el carrito se guarda en tu propio teléfono o computadora para que no lo escribas de nuevo. Las fotos que pruebas en «Tu foto», «Regalos» y «Arma tu pared», y la imagen de la cámara, no salen de tu dispositivo. Si agregas «Tu foto» al carrito, guardamos ahí mismo una copia lista para que tú nos la mandes, y se borra cuando confirmas que enviaste el pedido.</p>
      </Part>
      <Part title="Visitas a la página">
        <p>Contamos las visitas con Vercel Web Analytics: qué página se abrió, desde qué país, tipo de dispositivo y de qué sitio llegaste. No usa cookies y no nos dice quién eres.</p>
      </Part>
      <Part title="Tus derechos">
        <p>Puedes pedirnos ver tus datos, corregirlos, borrarlos u oponerte a que los usemos. También puedes limitar su uso o retirar tu permiso.</p>
        <p>Escríbenos por <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className={link}>WhatsApp al {PHONE}</a> con tu nombre, un medio para responderte, qué datos son y qué quieres que hagamos. Te pediremos comprobar que eres tú. Respondemos en un máximo de 20 días y, si procede, lo hacemos en los 15 días siguientes.</p>
      </Part>
      <Part title="Si este aviso cambia">
        <p>Publicaremos la nueva versión en esta misma página, con su fecha.</p>
      </Part>
    </article>
  );
}
