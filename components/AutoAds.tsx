"use client"

import Script from "next/script"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { ADSENSE_SCRIPT_SRC, isAutoAdEligiblePath, isLiveAdsenseHost } from "@/lib/adsense"
import { DISPLAY_AD_PROVIDER } from "@/lib/display-ads"

export default function AutoAds({ publishedBlogPost = false }: { publishedBlogPost?: boolean }) {
  const pathname = usePathname()
  const [liveHost, setLiveHost] = useState(false)

  useEffect(() => {
    setLiveHost(isLiveAdsenseHost(window.location.hostname, process.env.NODE_ENV))
  }, [])

  const eligiblePage = publishedBlogPost || (pathname && isAutoAdEligiblePath(pathname))
  if (DISPLAY_AD_PROVIDER !== "adsense" || !liveHost || !eligiblePage) return null

  return (
    <Script
      id="adsense"
      src={ADSENSE_SCRIPT_SRC}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  )
}
