import "@fontsource-variable/instrument-sans";
import "lenis/dist/lenis.css";
import "./style.css";
export const metadata = {
  title: "AgroMax OS — Yüzeyin ötesini gör.",
  description:
    "Uydu gözleminden saha doğrulamasına tarımsal karar sistemi ve teknoloji raporu.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
