import type { Metadata } from 'next';
import { AuthProvider } from '@/hooks/useAuth';
import './globals.css';

export const metadata: Metadata = {
  title: 'VidyaERP — Multi-School ERP SaaS Platform',
  description:
    'Enterprise multi-tenant School ERP platform for Indian educational institutions.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#F8FAFC] text-[#172033]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
