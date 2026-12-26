import "@fontsource-variable/manrope"
import "@fontsource-variable/noto-sans-bengali"
import "./style.css"
import "./workspace.css"
export const metadata = {
  title: "BanikAI · From conversation to commerce",
  description: "A bilingual commerce workspace for home-based sellers in Bangladesh.",
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
