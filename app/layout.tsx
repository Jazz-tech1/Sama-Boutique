import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ThemeToggle from "./ThemeToggle";
import AccountMenu from "./components/AccountMenu";
import SamaCalculator from "./components/SamaCalculator";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sama-Boutique",
  description: "Gestion simple de votre boutique",
};

const themeScript = `
(function () {
  try {
    var saved = localStorage.getItem("theme");
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var dark = saved ? saved === "dark" : prefersDark;
    if (dark) document.documentElement.classList.add("dark");
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <nav className="border-b bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
            <Link href="/" className="text-xl font-bold text-[#14251E]">
              Sama-Boutique
            </Link>

            <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2">
              <Link href="/" className="text-[#14251E] hover:underline">
                Accueil
              </Link>
              <Link href="/produits" className="text-[#14251E] hover:underline">
                Produits
              </Link>
              <Link href="/ventes" className="text-[#14251E] hover:underline">
                Ventes
              </Link>
              <Link href="/lebalma" className="text-[#14251E] hover:underline">
                Lebalma
              </Link>
              <ThemeToggle />
            </div>
          </div>
        </nav>
        <main className="flex-1">{children}</main>
<SamaCalculator />
      </body>
    </html>
  );
}