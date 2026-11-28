import { APP_NAME, BRAND_ICON } from "@/lib/brand";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: `${APP_NAME} — Votre espace personnel intelligent`,
  description: `Un espace de travail personnel pour organiser vos tâches, planifier votre journée et collaborer avec votre agent ${APP_NAME}.`,
  icons: { icon: BRAND_ICON },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101016",
  colorScheme: "dark",
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
