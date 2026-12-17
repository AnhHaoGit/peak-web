import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/Providers";
import "./globals.css";

const sfRounded = localFont({
  variable: "--font-sf-rounded",
  src: [
    { path: "../fonts/SF-Pro-Rounded-Regular.otf", weight: "400" },
    { path: "../fonts/SF-Pro-Rounded-Medium.otf", weight: "500" },
    { path: "../fonts/SF-Pro-Rounded-Semibold.otf", weight: "600" },
    { path: "../fonts/SF-Pro-Rounded-Bold.otf", weight: "700" },
    { path: "../fonts/SF-Pro-Rounded-Heavy.otf", weight: "800" },
  ],
});

export const metadata: Metadata = {
  title: "Peak",
  description: "Track your workouts",
  appleWebApp: { capable: true, title: "Peak", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sfRounded.variable} antialiased`}>
      <body className="min-h-dvh bg-background">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
