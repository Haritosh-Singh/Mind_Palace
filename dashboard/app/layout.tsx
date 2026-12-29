import { SessionReturn } from '../components/SessionReturn'
import { ThemeProvider } from 'next-themes'
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'
import './globals.css'
export const metadata = {
  title: 'Dashboard · KeyPalace',
  description:
    'Build a 104-key memory palace and practice recalling your formulas and concepts.',
}
export const viewport = {
  themeColor: '#0A0A0A',
  width: 'device-width',
  initialScale: 1,
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="bg-background">
      <body className="font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          storageKey="keypalace-theme"
          disableTransitionOnChange
        >
          <SessionReturn />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
