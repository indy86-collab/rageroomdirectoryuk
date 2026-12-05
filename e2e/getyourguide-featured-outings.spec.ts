import { expect, test } from "@playwright/test"

const featured = process.env.NEXT_PUBLIC_GYG_FEATURED_OUTINGS_ENABLED === "true"
const pilots = [
  {
    path: "/listing/raging-bath",
    city: "Bath",
    precedingSelector: 'a[href="https://www.ragingbath.com/book-online"]',
    precedingText: "Check availability →",
    productId: "1315837",
    productPath: "/en-gb/bath-l517/victor-s-lair-escape-room-and-museum-entry-in-bath-t1315837/",
    campaign: "rr2_listing_bath_general_victors-lair",
  },
  {
    path: "/guides/best-rage-rooms-sheffield",
    city: "Sheffield",
    precedingSelector: 'section[aria-labelledby="sheffield-comparison"]',
    precedingText: "Compare Rage Rooms in and Near Sheffield",
    productId: "977801",
    productPath: "/sheffield-l95510/strange-sheffield-ghost-tours-city-centre-t977801/",
    campaign: "rr2_guide_sheffield_general_strange-sheffield",
  },
]

for (const pilot of pilots) {
  test(`${pilot.city} outing respects rollout and opens the attributed activity with analytics declined`, async ({ page, context }) => {
    const productUrl = new URL(pilot.productPath, "https://www.getyourguide.com")
    productUrl.searchParams.set("partner_id", "IZRRCJT")
    productUrl.searchParams.set("cmp", pilot.campaign)
    const providerRequests: string[] = []
    context.on("request", request => {
      if (request.url().includes("widget.getyourguide.com")) providerRequests.push(request.url())
    })
    await context.route(/getyourguide\.com|googletagmanager|google-analytics|cloudflareinsights|vercel-scripts|_vercel\/insights|googlesyndication|doubleclick/, route => route.fulfill({
      contentType: "text/html",
      body: "<title>Mock booking destination</title>",
    }))

    await page.goto(pilot.path)
    await page.getByRole("button", { name: "Reject analytics" }).click()
    const module = page.getByRole("region", { name: `Make a day of it in ${pilot.city}` })
    if (!featured) {
      await expect(module).toHaveCount(0)
      await expect(page.locator("[data-affiliate-module]").first()).toBeVisible()
      return
    }

    const preceding = page.locator(pilot.precedingSelector).filter({ hasText: pilot.precedingText }).first()
    await expect(preceding).toBeVisible()
    expect(await preceding.evaluate((element, name) => {
      const offer = document.querySelector(`[aria-label="${name}"]`)
      return offer !== null && Boolean(element.compareDocumentPosition(offer) & Node.DOCUMENT_POSITION_FOLLOWING)
    }, `Make a day of it in ${pilot.city}`)).toBe(true)
    await expect(module).toContainText("We may earn a commission")
    await expect(module.getByRole("link")).toHaveCount(2)
    await expect(module.getByRole("link", { name: /Browse more activities/ })).toHaveAttribute("href", /cmp=rr2_.*_browse-all/)
    const offer = module.getByRole("link", { name: /Check dates & prices/ })
    await expect(offer).toHaveAttribute("rel", /sponsored/)
    await expect(offer).toHaveAttribute("href", productUrl.href)

    const [destination] = await Promise.all([page.waitForEvent("popup"), offer.click()])
    await expect(destination).toHaveURL(productUrl.href)
    await expect(page.locator('script[data-consent-provider="getyourguide"]')).toHaveCount(0)
    expect(providerRequests).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  })
}

test("consented featured offer reports its product, campaign and source page", async ({ page }) => {
  test.skip(!featured, "Enable the featured outings switch to measure the pilot")
  const pilot = pilots[1]
  await page.route(/getyourguide\.com|googletagmanager|google-analytics|cloudflareinsights|vercel-scripts|_vercel\/insights|googlesyndication|doubleclick/, route => route.fulfill({
    contentType: "application/javascript",
    body: "/* Mock analytics provider */",
  }))
  await page.addInitScript(() => {
    const tracked: { name: string; properties: Record<string, string> }[] = []
    Object.defineProperty(window, "__featuredOutingEvents", { value: tracked })
    window.gtag = ((command: string, name: string, properties: Record<string, string>) => {
      if (command === "event") tracked.push({ name, properties })
    }) as typeof window.gtag
  })
  await page.goto(pilot.path)
  await page.getByRole("button", { name: "Accept analytics" }).click()
  const offer = page.getByRole("link", { name: /Check dates & prices/ }).filter({ hasText: "Strange Sheffield" })
  await offer.scrollIntoViewIfNeeded()
  await offer.evaluate(element => element.addEventListener("click", event => event.preventDefault(), { once: true }))
  await offer.click()

  await expect.poll(() => page.evaluate(() => (window as unknown as {
    __featuredOutingEvents: { name: string; properties: Record<string, string> }[]
  }).__featuredOutingEvents)).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: "affiliate_offer_view", properties: expect.objectContaining({ product_id: pilot.productId, campaign_id: pilot.campaign }) }),
    expect.objectContaining({ name: "affiliate_click", properties: expect.objectContaining({ product_id: pilot.productId, campaign_id: pilot.campaign, source_path: pilot.path }) }),
  ]))
})
