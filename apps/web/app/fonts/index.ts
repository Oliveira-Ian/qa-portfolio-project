import localFont from 'next/font/local';

/*
 * The type of every product, served from files kept in this folder: building the
 * app needs no network. Archivo is the variable font with its width axis (the
 * display style is wdth 118, and wdth 88 is the narrow cut pt-BR table headers
 * may use); JetBrains Mono is for codes, ids, documents, dates, overlines and
 * badges.
 *
 * Each family is split as Google Fonts splits it. The `latin` file covers English
 * and Portuguese and is preloaded; the `latin-ext` one is a family of its own,
 * fetched only when a page holds one of the characters in its `unicode-range`
 * (a Polish name, say). It comes first in the stack (`oliveira-tokens.css`),
 * because the `latin` family ends in a system font that would answer for them.
 */
export const archivo = localFont({
  src: './archivo-latin.woff2',
  weight: '100 900',
  variable: '--font-archivo',
  display: 'swap',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
});

export const archivoExt = localFont({
  src: './archivo-latin-ext.woff2',
  weight: '100 900',
  variable: '--font-archivo-ext',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-stretch', value: '62% 125%' },
    {
      prop: 'unicode-range',
      value:
        'U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF',
    },
  ],
});

export const jetBrainsMono = localFont({
  src: './jetbrains-mono-latin.woff2',
  weight: '400 500',
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const jetBrainsMonoExt = localFont({
  src: './jetbrains-mono-latin-ext.woff2',
  weight: '400 500',
  variable: '--font-jetbrains-mono-ext',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF',
    },
  ],
});
