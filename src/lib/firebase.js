import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

// Inicializar la app no contacta a Firebase, así que es seguro hacerlo sin claves.
export const app = initializeApp(firebaseConfig);

// Next.js ejecuta este módulo durante el build para prerenderizar las páginas. Sin claves,
// Firestore lanza una excepción y tumbaría TODO el sitio, incluida la experiencia AR, que
// ni siquiera lo usa. Fuera de producción preferimos avisar: pedidos, soporte y admin fallarán en
// su propio try/catch hasta que se configuren las variables NEXT_PUBLIC_FIREBASE_*.
const hasFirebaseConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

// En producción sí detenemos el build: una tienda publicada que no puede guardar pedidos
// los perdería en silencio. Las vistas previas y las pruebas locales pueden seguir.
if (!hasFirebaseConfig && process.env.VERCEL_ENV === "production") {
  throw new Error("Faltan las variables NEXT_PUBLIC_FIREBASE_* en el proyecto de Vercel.");
}

if (!hasFirebaseConfig) {
  console.error(
    "[NovaFrame] Faltan las variables NEXT_PUBLIC_FIREBASE_*: pedidos, soporte y admin no funcionarán."
  );
}

export const db = hasFirebaseConfig ? getFirestore(app) : null;

// No exportamos `auth`: quien lo necesita llama a getAuth(app) en el navegador.
// Crearlo aquí validaba la clave durante el build y lo rompía.
