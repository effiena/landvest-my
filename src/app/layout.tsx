import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Script from "next/script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});


const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


export const metadata: Metadata = {
  title: "PropVest Malaysia",
  description: "Malaysia property and land marketplace for buyers, investors and property agents.",
  verification: {
    google: "0aMdccpacoT9M_i-J-KulwRXMxhw1wei-wCts-P4_Hc",
  },
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (

    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const savedTheme = localStorage.getItem("propvest-theme");
                document.documentElement.dataset.theme =
                  savedTheme === "dark" ? "dark" : "light";
              } catch {
                document.documentElement.dataset.theme = "light";
              }
            `,
          }}
        />
      </head>

      <body className="min-h-full flex flex-col">

        {children}
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1682589334458752"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
 
      </body>

    </html>

  );

}
