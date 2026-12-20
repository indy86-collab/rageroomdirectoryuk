import { orderDiscoveryListings } from "@/lib/discovery-order"
import { Metadata } from "next"
import { slugToCity, cityToSlug } from "@/lib/location"
import { getCityContent, getGenericCityContent } from "@/lib/city-content"
import CityPriceComparison from "@/components/CityPriceComparison"
import InArticleAd from "@/components/InArticleAd"
import { isAdEligiblePath } from "@/lib/adsense"
import { DISPLAY_AD_PROVIDER } from "@/lib/display-ads"
import ListingsGrid from "@/components/ListingsGrid"
import Breadcrumbs from "@/components/Breadcrumbs"
import FAQ from "@/components/FAQ"
import { getCityFAQs } from "@/lib/faqs"
import UGCButtons from "@/components/UGCButtons"
import CityRelatedLinks from "@/components/CityRelatedLinks"
import DigitalGuidesChooser from "@/components/DigitalGuidesChooser"
import ListingLeadCapture from "@/components/ListingLeadCapture"
import RageResetCTA from "@/components/RageResetCTA"
import Link from "next/link"
import TrackedDiscoveryLink from "@/components/TrackedDiscoveryLink"
import { buildOgImageUrl } from "@/lib/seo-schema"
import { absoluteUrl, listingUrl } from "@/lib/site-url"
import { isIndexableLocationPage } from "@/lib/location-indexing"
import CommercialOffers from "@/components/CommercialOffers"
import NearbyActivitiesAffiliate from "@/components/NearbyActivitiesAffiliate"
import { getEligibleLocationDiscoveryPages } from "@/lib/location-discovery"
import { getCityGuidePath, hasEditorialCityGuide } from "@/lib/city-guides"
import { getCityHeroImagePath } from "@/lib/city-images"
import LocationHero from "@/components/LocationHero"
import { getAuthorisedListingImage } from "@/lib/listing-quality"

const nearbySmashGuides = {
  manchester: {
    description: "Compare rage rooms near Manchester, with published prices and booking details. See Manchester axe throwing and paint splatter separately.",
    link: "/rage-room-prices/manchester",
    label: "Compare rage room prices near Manchester",
    alternatives: "axe throwing or paint splatter",
  },
  leeds: {
    description: "Find a smash room near Leeds in Linthwaite, Huddersfield, or browse axe throwing in Leeds itself. Check published prices and how to book.",
    link: "/listing/smash-it-huddersfield",
    label: "See SMASH IT in Linthwaite, Huddersfield",
    nearbySlug: "smash-it-huddersfield",
    alternatives: "axe throwing",
  },
  nottingham: {
    description: "Compare rage rooms near Nottingham, including Hatchet Harry’s in Derby. Find axe throwing and paint splatter in Nottingham separately.",
    link: "/listing/hatchet-harrys-rage-room-derby",
    label: "See Hatchet Harry’s rage room in Derby",
    nearbySlug: "hatchet-harrys-rage-room-derby",
    alternatives: "axe throwing or paint splatter",
  },
} satisfies Record<string, {
  description: string
  link: string
  label: string
  nearbySlug?: string
  alternatives: string
}>

function getNearbySmashGuide(slug: string, inCity: ListingWithActivities[], nearby: ListingWithActivities[]) {
  if (!Object.prototype.hasOwnProperty.call(nearbySmashGuides, slug)) return null
  if (inCity.some((listing) => listing.activities.includes("rage-room"))) return null
  const nearbyRooms = nearby.filter((listing) => listing.activities.includes("rage-room"))
  if (!nearbyRooms.length) return null
  const guide = nearbySmashGuides[slug as keyof typeof nearbySmashGuides]
  if ("nearbySlug" in guide && !nearbyRooms.some((listing) => listing.slug === guide.nearbySlug)) return null
  return guide
}

type ListingWithActivities = { slug: string | null; activities: readonly string[] }

interface CityPageProps {
  params: { slug: string }
}

function venueWord(count: number) {
  return count === 1 ? "Venue" : "Venues"
}

function citySearchHeading(cityName: string, hasNearbyOnly: boolean) {
  return hasNearbyOnly ? `Rage Rooms near ${cityName}` : `Rage Rooms in ${cityName}`
}

function citySearchTitle(
  cityName: string,
  counts: { hasNearbyOnly: boolean; isEmpty: boolean; inCityCount: number; nearbyCount: number }
) {
  if (counts.hasNearbyOnly) {
    return `Rage Rooms near ${cityName} — ${counts.nearbyCount} ${venueWord(counts.nearbyCount)}`
  }
  if (counts.isEmpty) return `Rage Rooms near ${cityName}`
  const nearby = counts.nearbyCount > 0 ? ` + ${counts.nearbyCount} Nearby` : ""
  return `Rage Rooms in ${cityName} — ${counts.inCityCount} ${venueWord(counts.inCityCount)}${nearby}`
}

export async function generateMetadata({
  params,
}: CityPageProps): Promise<Metadata> {
  const cityName = slugToCity(params.slug)
  const { getListingsNearCity } = await import("@/lib/listings")
  const { inCity, nearby, allForSchema } = await getListingsNearCity(cityName)
  const inCityCount = inCity.length
  const nearbyCount = nearby.length
  const hasNearbyOnly = inCity.length === 0 && nearby.length > 0
  const isEmpty = allForSchema.length === 0
  const isIndexable = isIndexableLocationPage({
    city: cityName,
    inCity,
    nearby,
  })
  const primaryCount = hasNearbyOnly ? nearbyCount : inCityCount
  const pricedListings = allForSchema.filter((l) => l.price != null) as Array<
    typeof allForSchema[number] & { price: number }
  >
  const minPrice = pricedListings.length
    ? Math.min(...pricedListings.map((l) => l.price))
    : null

  const nearbySmashGuide = getNearbySmashGuide(params.slug, inCity, nearby)
  const heading = citySearchHeading(cityName, hasNearbyOnly || Boolean(nearbySmashGuide))
  const title = nearbySmashGuide
    ? `${heading}: Prices & Booking`
    : citySearchTitle(cityName, { hasNearbyOnly, isEmpty, inCityCount, nearbyCount })

  const ogImage = buildOgImageUrl({
    title: heading,
    subtitle: nearbySmashGuide ? "Nearby smash rooms and local alternatives" : isEmpty
      ? "Browse verified UK venues nearby"
      : hasNearbyOnly
        ? `${nearbyCount} nearby ${nearbyCount === 1 ? "venue" : "venues"} · Compare prices & book`
        : `${inCityCount} in-city${nearbyCount > 0 ? ` + ${nearbyCount} nearby` : ""} · Compare prices & book`,
    badge: "City",
    ...(!nearbySmashGuide && minPrice ? { price: `From £${minPrice.toFixed(0)}` } : {}),
  })

  return {
    title,
    description: nearbySmashGuide?.description ?? (hasNearbyOnly
      ? `Compare rage rooms near ${cityName}. ${nearbyCount} verified ${nearbyCount === 1 ? "venue" : "venues"}, with published prices and booking links.`
      : isEmpty
        ? `No verified rage room in ${cityName} yet. Browse nearby UK venues or suggest a missing one.`
        : `Compare rage rooms in ${cityName}. ${inCityCount} verified ${inCityCount === 1 ? "venue" : "venues"}${nearbyCount > 0 ? ` and ${nearbyCount} nearby` : ""}, with prices, age limits and booking links.`),
    alternates: { canonical: `/city/${cityToSlug(cityName)}` },
    ...(!isIndexable ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: `${heading} | RageRoom Directory`,
      description: nearbySmashGuide?.description ?? (hasNearbyOnly
        ? `Browse ${nearbyCount} verified rage rooms near ${cityName}. Compare prices and book with the venue.`
        : `Browse verified rage rooms in ${cityName}${nearbyCount > 0 ? ` and ${nearbyCount} nearby` : ""}. Compare prices and book with the venue.`),
      type: "website",
      images: [{ url: ogImage, width: 1200, height: 630, alt: heading }],
    },
    twitter: {
      card: "summary_large_image",
      title: heading,
      description: nearbySmashGuide?.description ?? (hasNearbyOnly
        ? `${nearbyCount} verified venues near ${cityName}. Compare activities and prices.`
        : `${primaryCount} verified ${primaryCount === 1 ? "venue" : "venues"} in ${cityName}${nearbyCount > 0 ? ` plus ${nearbyCount} nearby` : ""}.`),
      images: [ogImage],
    },
  }
}

export const revalidate = 3600
export const dynamicParams = true

export async function generateStaticParams() {
  const { getDistinctCities } = await import("@/lib/listings")
  const { mergeCitiesWithPriority } = await import("@/lib/priority-seo-cities")
  const cities = mergeCitiesWithPriority(await getDistinctCities())
  return cities.map((city) => ({ slug: cityToSlug(city) }))
}

export default async function CityPage({ params }: CityPageProps) {
  const cityName = slugToCity(params.slug)
  const { getAllListingsForAdmin, getListingsNearCity } = await import("@/lib/listings")
  const { inCity, nearby, allForSchema } = await getListingsNearCity(cityName)
  const directoryListings = await getAllListingsForAdmin()
  const locationDiscoveryPages = getEligibleLocationDiscoveryPages(directoryListings).filter(
    (page) => page.location.slug === cityToSlug(cityName)
  )
  const listings = allForSchema
  const hasNearbyOnly = inCity.length === 0 && nearby.length > 0
  const isEmpty = listings.length === 0
  const hasRageRoom = listings.some((listing) => listing.activities.includes("rage-room"))
  const hasLocalRageRoom = inCity.some((listing) => listing.activities.includes("rage-room"))

  const nearbySmashGuide = getNearbySmashGuide(params.slug, inCity, nearby)
  const cityUrl = absoluteUrl(`/city/${cityToSlug(cityName)}`)

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${cityUrl}#itemlist`,
    name: nearbySmashGuide ? `Activities in and around ${cityName}` : citySearchHeading(cityName, hasNearbyOnly),
    description: nearbySmashGuide?.description ?? (hasNearbyOnly
      ? `Rage rooms near ${cityName}, with published prices and booking links`
      : `Rage rooms in ${cityName}, with published prices and booking links`),
    numberOfItems: listings.length,
    itemListOrder: "https://schema.org/ItemListOrderDescending",
    itemListElement: listings.map((listing, index) => {
      const url = listingUrl(listing.slug || listing.id)
      return {
        "@type": "ListItem",
        position: index + 1,
        url,
        item: {
          "@type": ["LocalBusiness", "EntertainmentBusiness"],
          "@id": `${url}#localbusiness`,
          name: listing.name,
          url,
          image: getAuthorisedListingImage(listing) || absoluteUrl("/og-image.png"),
          address: {
            "@type": "PostalAddress",
            ...(listing.streetAddress ? { streetAddress: listing.streetAddress } : {}),
            addressLocality: listing.city,
            ...(listing.region ? { addressRegion: listing.region } : {}),
            ...(listing.postcode ? { postalCode: listing.postcode } : {}),
            addressCountry: "GB",
          },
          ...(listing.price != null && listing.priceCurrency === "GBP" && listing.priceUnit
            ? {
                offers: {
                  "@type": "Offer",
                  priceCurrency: listing.priceCurrency,
                  price: listing.price.toFixed(2),
                  description: `Starting price ${listing.priceUnit.replace("-", " ")}`,
                  url,
                },
              }
            : {}),
        },
      }
    }),
  }

  const cityHeroImage = getCityHeroImagePath(cityName)
  const cityFAQs = getCityFAQs(cityName)
  const cityContent =
    getCityContent(cityName) ||
    getGenericCityContent(cityName, hasNearbyOnly ? nearby.length : inCity.length, {
      nearbyOnly: hasNearbyOnly,
    })

  const priceRange = listings
    .filter((listing) => listing.price != null && listing.priceUnit === "per-person")
    .map((listing) => listing.price as number)
  const minPrice = priceRange.length > 0 ? Math.min(...priceRange) : null
  const maxPrice = priceRange.length > 0 ? Math.max(...priceRange) : null

  // AggregateOffer schema: the "from £X — up to £Y" signal for a whole city.
  // Unlocks richer SERP price badging and gives LLMs an at-a-glance price
  // range for the market, which is one of the most commonly asked questions.
  const aggregateOfferSchema =
    !nearbySmashGuide && minPrice !== null && maxPrice !== null
      ? {
          "@context": "https://schema.org",
          "@type": "AggregateOffer",
          "@id": `${cityUrl}#aggregateoffer`,
          priceCurrency: "GBP",
          lowPrice: minPrice.toFixed(2),
          highPrice: maxPrice.toFixed(2),
          offerCount: priceRange.length,
          url: cityUrl,
          description: "Published per-person starting prices only; room and group prices are excluded.",
          itemOffered: {
            "@type": "Service",
            name: hasNearbyOnly
              ? `Rage rooms near ${cityName}`
              : `Rage rooms in ${cityName}`,
            serviceType: "Rage room",
            areaServed: { "@type": "City", name: cityName },
          },
        }
      : null

  return (
    <div className="py-6 sm:py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "All Venues", href: "/listings" },
            { label: cityName },
          ]}
        />

        {cityHeroImage && <LocationHero city={cityName} image={cityHeroImage} />}
        
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
        />
        {aggregateOfferSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(aggregateOfferSchema),
            }}
          />
        )}

        <h1 className="text-3xl sm:text-4xl font-bold mb-3 sm:mb-4 text-white">
          {citySearchHeading(cityName, hasNearbyOnly || Boolean(nearbySmashGuide))}
        </h1>

        {nearbySmashGuide ? (
          <p className="mb-5 max-w-3xl text-zinc-300">
            We don’t currently list a smash room in {cityName} itself.{" "}
            <Link href={nearbySmashGuide.link} className="font-semibold text-orange-400 underline underline-offset-4 hover:text-orange-300">
              {nearbySmashGuide.label}
            </Link>
            {". For "}{nearbySmashGuide.alternatives} in {cityName}, see the local venues below.
          </p>
        ) : (
          <p className="mb-5 text-zinc-300">{hasNearbyOnly ? `No rage room is listed in ${cityName} yet. These are the nearest verified venues.` : `Compare rage rooms in and around ${cityName}, including prices, age limits and booking links.`}</p>
        )}
        {/* Quick stats bar */}
        {!isEmpty && (
          <div className="bg-[#181818] rounded-lg border border-zinc-800 p-4 mb-6 flex flex-wrap gap-4 sm:gap-8">
            <div>
              <p className="text-zinc-400 text-xs uppercase tracking-wider">
                {hasNearbyOnly ? "Nearby Venues" : `In ${cityName}`}
              </p>
              <p className="text-white text-xl font-bold">
                {hasNearbyOnly ? nearby.length : inCity.length}
              </p>
            </div>
            {!hasNearbyOnly && nearby.length > 0 && (
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">
                  Nearby venues
                </p>
                <p className="text-white text-xl font-bold">{nearby.length}</p>
              </div>
            )}
            {!nearbySmashGuide && minPrice !== null && (
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Starting From</p>
                <p className="text-orange-500 text-xl font-bold">£{minPrice.toFixed(0)}</p>
              </div>
            )}
            {!nearbySmashGuide && maxPrice !== null && minPrice !== maxPrice && (
              <div>
                <p className="text-zinc-400 text-xs uppercase tracking-wider">Up To</p>
                <p className="text-orange-500 text-xl font-bold">£{maxPrice.toFixed(0)}</p>
              </div>
            )}
          </div>
        )}

        {hasRageRoom && DISPLAY_AD_PROVIDER === "adsense" && isAdEligiblePath(`/city/${params.slug}`) && (
          <InArticleAd />
        )}

        {!isEmpty && (
          <CityPriceComparison
            listings={nearbySmashGuide || hasNearbyOnly ? nearby : inCity}
            cityName={cityName}
            nearbyOnly={Boolean(nearbySmashGuide) || hasNearbyOnly}
            locationSlug={params.slug}
          />
        )}

        {!isEmpty ? (
          <>
            {inCity.length > 0 && (
              <section aria-label={`Verified venues in ${cityName}`}><h2 className="mb-4 text-xl font-bold">In {cityName}</h2>
                <ListingsGrid
                  listings={orderDiscoveryListings(inCity)}
                  discoveryContext={{
                    surface: "directory",
                    pageType: "city",
                    discoveryLocation: params.slug,
                  }}
                />
              </section>
            )}

            {hasLocalRageRoom && (
              <div className="mt-8 mb-6">
                <NearbyActivitiesAffiliate city={cityName} placement="city" />
              </div>
            )}

            {nearby.length > 0 && (
              <section
                aria-label={`Verified venues near ${cityName}`}
                className={inCity.length > 0 ? "mt-10" : undefined}
              >
                <h2 className="text-2xl font-bold text-white mb-4">
                  {inCity.length > 0
                    ? `Verified Venues Near ${cityName}`
                    : `Nearest Verified Venues to ${cityName}`}
                </h2>
                <ListingsGrid
                  listings={nearby}
                  discoveryContext={{
                    surface: "directory",
                    pageType: "city",
                    discoveryLocation: params.slug,
                  }}
                />
              </section>
            )}

            {!hasLocalRageRoom && <CommercialOffers intent="alternatives" city={cityName} placement="city_alternatives" />}

            {locationDiscoveryPages.length > 0 && (
              <nav className="mt-8 mb-6 rounded-lg border border-zinc-800 bg-[#181818] p-4 sm:p-6" aria-label={`Experiences available in ${cityName}`}>
                <h2 className="text-xl font-bold text-white">Experiences available in {cityName}</h2>
                <p className="mt-2 text-sm text-zinc-400">Explore focused pages only where the verified local inventory supports useful comparison.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {locationDiscoveryPages.map((page) => (
                    <TrackedDiscoveryLink
                      key={page.href}
                      eventName="location_discovery_click"
                      sourcePageType="city"
                      destinationIdentifier={`${page.category.slug}:${page.location.slug}`}
                      destinationPath={page.href}
                      className="inline-flex min-h-11 items-center rounded-md border border-zinc-700 px-4 py-2 text-sm font-bold text-zinc-200 hover:border-rage-500/50 hover:text-rage-300"
                    >
                      {page.category.shortLabel} ({page.listings.length})
                    </TrackedDiscoveryLink>
                  ))}
                </div>
              </nav>
            )}
            
            <section className="mt-10 mb-6" aria-label="Local planning advice">
              <h2 className="mb-3 text-2xl font-bold">Planning a visit to {cityName}</h2>
              {hasRageRoom && <p className="mb-4 max-w-3xl text-zinc-300">{cityContent.localContext}</p>}
              {hasEditorialCityGuide(cityName) && <Link href={getCityGuidePath(cityName)} className="inline-flex min-h-11 items-center text-rage-300 underline">Read the {cityName} rage room guide →</Link>}
            </section>
            {/* Travel tip */}
            <div className="mt-8 mb-6">
              <div className="bg-[#181818] rounded-lg overflow-hidden border border-zinc-800 p-4 sm:p-6">
                <h2 className="text-lg font-bold text-white mb-2">Getting There</h2>
                <p className="text-base text-zinc-300">
                  {hasNearbyOnly
                    ? `The nearest listed venues may require a short train journey or drive from ${cityName}. Check each listing for postcode, parking, public transport options and booking availability before travelling.`
                    : cityContent.travelTip}
                </p>
              </div>
            </div>

            <div className="mt-8 mb-6 space-y-4">
              {hasRageRoom && <ListingLeadCapture
                source={`city:${params.slug}`}
                idPrefix={`city-${params.slug}`}
                city={cityName}
              />}
              {hasRageRoom && <RageResetCTA surface="city" variant="secondary" />}
              {hasRageRoom && <DigitalGuidesChooser highlight="firstVisit" />}
            </div>

            {/* Cross-links */}
            <div className="mt-4 mb-6 flex flex-wrap gap-3">
              <Link
                href="/listings"
                className="text-sm text-orange-500 hover:text-orange-600 underline"
              >
                Browse All UK Venues
              </Link>
              {hasRageRoom && (
                <>
                  <span className="text-zinc-600">|</span>
                  <Link
                    href="/guides/how-much-do-rage-rooms-cost-uk"
                    className="text-sm text-orange-500 hover:text-orange-600 underline"
                  >
                    UK Rage Room Pricing Guide
                  </Link>
                  <span className="text-zinc-600">|</span>
                  <Link
                    href="/guides/what-happens-in-a-rage-room"
                    className="text-sm text-orange-500 hover:text-orange-600 underline"
                  >
                    Rage Room First-Time Guide
                  </Link>
                </>
              )}
            </div>

            {/* Deep internal linking: this city's dedicated guide + related
                city pages + full topical guide cluster. Boosts crawl depth
                and topical authority. */}
            {hasRageRoom && <CityRelatedLinks cityName={cityName} />}
          </>
        ) : (
          <div className="bg-[#181818] rounded-lg overflow-hidden border border-zinc-800 p-8 text-center">
            <p className="text-xl text-white mb-4">
              No verified venues found in {cityName} yet
            </p>
            <p className="text-zinc-400 mb-6">
              We&apos;re always adding verified rage rooms and closely related destructive experiences. Explore the UK map or tell us if we are missing a venue in {cityName}.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/near-me"
                className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-6 py-3 rounded-md transition-colors text-center"
              >
                Find Rage Rooms Near Me
              </Link>
              <Link
                href="/list-your-rage-room"
                className="bg-[#1a1a1a] hover:bg-[#2a2a2a] text-white border border-zinc-700 font-semibold px-6 py-3 rounded-md transition-colors text-center"
              >
                List Your Rage Room
              </Link>
            </div>
          </div>
        )}

        {hasRageRoom && <FAQ items={cityFAQs} title={`Frequently Asked Questions About Rage Rooms in ${cityName}`} />}

        {isEmpty && <CommercialOffers intent="alternatives" city={cityName} placement="city_alternatives" />}
        <div className="mt-12">
          <UGCButtons />
        </div>
      </div>
    </div>
  )
}
