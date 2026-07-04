import './globals.css';

export const metadata = {
  title: 'Tapplaud',
  description: 'One tap to your Google review page.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
