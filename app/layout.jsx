import './globals.css';

export const metadata = {
  title: 'Pastebin Lite — Share text simply',
  description: 'A minimal, fast way to save and share text snippets.'
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
