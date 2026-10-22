import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Metaly ",
  description: "Plataforma profesional para la gestión financiera y de inventario de Metaly.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark h-full">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full antialiased bg-[#111317] text-[#e2e2e8]">
        {children}
      </body>
    </html>
  );
}
