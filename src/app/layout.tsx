import type { Metadata } from "next";
import { Inter, Rajdhani } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { getPublicStoreData } from "@/lib/store-data";
import { hexToRgbTriplet } from "@/lib/validation";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-rajdhani",
});

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { settings } = await getPublicStoreData();
    return {
      title: `${settings.siteName} — Official Minecraft Server Store`,
      description: settings.heroSubtitle,
    };
  } catch {
    return {
      title: "Minecraft Server Store",
      description: "Official Minecraft Server Store",
    };
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let accentHex = "#ec4899";
  let accentRgb = "236 72 153";

  try {
    const { settings } = await getPublicStoreData();
    accentHex = settings.accentColor || "#ec4899";
    accentRgb = hexToRgbTriplet(accentHex);
  } catch {
    // Fallback to default theme variables
  }

  return (
    <html
      lang="en"
      className={`${inter.variable} ${rajdhani.variable}`}
      style={
        {
          "--accent-rgb": accentRgb,
          "--accent-hex": accentHex,
        } as React.CSSProperties
      }
    >
      <body className="min-h-screen font-sans text-ink-800 antialiased selection:bg-accent/30 selection:text-ink-900">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
