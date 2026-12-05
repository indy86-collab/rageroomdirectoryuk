import { AffiliateLink, AffiliateModule } from "./AffiliateTracking"
import {
  cityBrowseOffer,
  curatedProductUrl,
  getYourGuideCampaign,
  type CuratedRecommendation,
} from "@/lib/getyourguide-catalogue"
import { THIRD_PARTY_AFFILIATE_LINKS_ENABLED } from "@/lib/monetization"

export default function FeaturedOutingAffiliate({ product, placement, listingSlug }: {
  product: CuratedRecommendation
  placement: "listing" | "guide"
  listingSlug?: string
}) {
  if (!THIRD_PARTY_AFFILIATE_LINKS_ENABLED) return null

  const { city } = product
  const heading = `Make a day of it in ${city}`
  const campaignContext = { city, placement }
  const analytics = {
    ...campaignContext,
    listingSlug,
    provider: "getyourguide",
    campaign: getYourGuideCampaign({ ...campaignContext, recommendationId: "module" }),
  }
  const campaign = getYourGuideCampaign({ ...campaignContext, recommendationId: product.id })
  const browse = cityBrowseOffer(city, placement)

  return (
    <AffiliateModule analytics={analytics} label={heading} className="mb-6 rounded-lg border border-zinc-700 bg-[#181818] p-4 sm:mb-8 sm:p-6">
      <h2 className="text-xl font-bold text-white sm:text-2xl">{heading}</h2>
      <p className="mt-2 text-xs text-zinc-400">Sponsored links · We may earn a commission at no extra cost to you.</p>
      <AffiliateLink
        href={curatedProductUrl(product, campaign)}
        analytics={{ ...analytics, campaign, productId: product.productId, recommendationId: product.id }}
        className="mt-4 block rounded-md border border-zinc-700 bg-zinc-900 p-4 hover:border-orange-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400"
      >
        <h3 className="font-semibold text-white">{product.title}</h3>
        <p className="mt-1 text-sm text-zinc-300">{product.location} · {product.duration}</p>
        <p className="mt-2 text-sm leading-6 text-zinc-300">{product.description}</p>
        <p className="mt-1 text-sm text-zinc-400">{product.audience}</p>
        <span className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-orange-300">
          Check dates &amp; prices <span aria-hidden="true">↗</span>
        </span>
      </AffiliateLink>
      <AffiliateLink
        href={browse.href}
        analytics={{ ...analytics, campaign: browse.campaign, recommendationId: "browse-all" }}
        className="mt-1 inline-flex min-h-11 items-center text-sm text-zinc-300 underline underline-offset-4 hover:text-white"
      >
        Browse more activities in {city} on GetYourGuide
      </AffiliateLink>
    </AffiliateModule>
  )
}
