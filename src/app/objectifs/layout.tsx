import type { Metadata, Viewport } from "next";
import { Bodoni_Moda } from "next/font/google";
import "./objectifs.css";

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Le manifeste est déclaré ici et pas à la racine : c'est cette page que l'on
// installe sur l'écran d'accueil, avec sa propre icône.
export const metadata: Metadata = {
  title: "Objectifs 2027",
  description: "Mes objectifs de l'année.",
  manifest: "/goals/manifest.webmanifest",
  icons: { apple: "/goals/icon-180.png" },
  appleWebApp: { capable: true, title: "2027", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#14100e",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function GoalsLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${bodoni.variable} goals`}>{children}</div>;
}
