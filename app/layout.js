import "./globals.css";

export const metadata = {
  title: "Events Happen — Dispatch",
  description: "Catering dispatch: orders, drivers, tracking.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
