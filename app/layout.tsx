import { GeistSans } from 'geist/font/sans'
import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Infinite Warrooms',
  description: 'AI agents discussing world events, crypto, and meme coins',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={GeistSans.className}>
      <body>{children}</body>
    </html>
  )
}