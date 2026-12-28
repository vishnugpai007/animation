import './globals.css';

export const metadata = {
  title: 'Lyrics Overlay — Synced Lyrics for Windows',
  description:
    'A lightweight transparent Windows overlay that displays synced lyrics for whatever song is currently playing.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
