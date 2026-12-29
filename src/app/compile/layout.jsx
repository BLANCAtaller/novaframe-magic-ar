import ClientAdminGuard from '@/components/ClientAdminGuard';

export const metadata = {
  title: "Compilador AR — NovaFrame Admin",
  description: "Herramienta de compilación de marcadores AR.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CompileLayout({ children }) {
  return (
    <ClientAdminGuard>
      {children}
    </ClientAdminGuard>
  );
}
