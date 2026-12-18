import type { Metadata, Viewport } from 'next';
import { cn } from '@/lib/utils';
import { I18nProvider } from '@/lib/i18n/provider';
import { getLocale } from '@/lib/i18n/server';
import { getMessages } from '@/lib/i18n/messages';
import { Toaster } from '@/components/ui/sonner';
import { archivo, archivoExt, jetBrainsMono, jetBrainsMonoExt } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Oliveira Platform',
    template: '%s · Oliveira',
  },
  description: 'One account for every Oliveira product.',
  icons: {
    // The SVG for browsers that take one; the PNGs and the .ico for those that do not.
    icon: [
      { url: '/brand/favicon.svg', type: 'image/svg+xml' },
      { url: '/brand/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/brand/favicon.ico', sizes: '16x16 32x32' },
    ],
    apple: [{ url: '/brand/apple-touch-icon.png', sizes: '180x180' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#12151B',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();

  return (
    // `data-theme="light"`: the only official theme. The dark one is reserved
    // in the tokens and has no switch.
    <html
      lang={locale}
      data-theme="light"
      className={cn(
        archivo.variable,
        archivoExt.variable,
        jetBrainsMono.variable,
        jetBrainsMonoExt.variable,
      )}
      suppressHydrationWarning
    >
      {/* suppressHydrationWarning: some browser extensions inject an attribute
          onto <body> before React hydrates. */}
      <body className="min-h-dvh font-sans antialiased" suppressHydrationWarning>
        <I18nProvider locale={locale} messages={getMessages(locale)}>
          {children}
          <Toaster />
        </I18nProvider>
      </body>
    </html>
  );
}
