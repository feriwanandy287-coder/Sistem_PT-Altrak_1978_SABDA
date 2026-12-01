import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/app/globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "SABDA - Sistem Administrasi Banjarmasin Data Application",
  description: "Sistem informasi terpadu untuk administrasi dan operasional Banjarmasin.",
};

import { ToastProvider } from "@/context/ToastContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { ThemeProvider } from "next-themes";
import { QueryProvider } from "@/providers/QueryProvider";
import { CommandMenu } from "@/components/CommandMenu";
import SessionGuard from "@/components/SessionGuard";
import "@fortawesome/fontawesome-free/css/all.min.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/assets/img/altrak-logo.png" />
      </head>
      <body className={`${inter.variable} font-inter antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <QueryProvider>
            <LanguageProvider>
              <ToastProvider>
                <CommandMenu />
                <SessionGuard />
                <div className="animate-in fade-in zoom-in-95 duration-700 ease-out">
                  {children}
                </div>
              </ToastProvider>
            </LanguageProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
