import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import "./globals.css"

export const metadata: Metadata = {
  title: "RainBNB - Tron DApp",
  description: "RainBNB Tron Blockchain DApp - Pool Investment Platform",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="h-full w-full overflow-x-hidden"> 
      <body
        className={`font-sans ${GeistSans.variable} ${GeistMono.variable} min-h-screen antialiased overflow-x-hidden`}
      >
        {children}
      </body>
    </html>
  )
}
