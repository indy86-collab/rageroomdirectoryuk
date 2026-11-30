import Header from "@/components/Header"
import Footer from "@/components/Footer"
import ExitIntentPrepPack from "@/components/ExitIntentPrepPack"
import AutoAds from "@/components/AutoAds"

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="site-shell relative w-full bg-dark-900">
      <Header />
      <main id="main-content" role="main" className="min-h-screen">
        {children}
      </main>
      <Footer />
      <AutoAds />
      <ExitIntentPrepPack />
    </div>
  )
}
