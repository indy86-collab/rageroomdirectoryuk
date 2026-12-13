import Image from "next/image"

export default function LocationHero({
  city,
  image,
}: {
  city: string
  image: string
}) {
  return (
    <div className="relative mb-5 overflow-hidden rounded-lg border border-zinc-800 h-32 sm:h-44 bg-zinc-900">
      <Image
        src={image}
        alt={image === "/images/cities/doncaster.jpg" ? "Doncaster Mansion House" : `${city} skyline`}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 1152px"
        className="object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10"
      />
      {image === "/images/cities/doncaster.jpg" && (
        <p className="absolute bottom-1 right-2 rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">
          <a className="underline" href="https://commons.wikimedia.org/wiki/File:Doncaster_Mansion_House_-_geograph.org.uk_-_7293207.jpg">Doncaster Mansion House by JThomas</a>
          {" · "}
          <a className="underline" href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>
        </p>
      )}
    </div>
  )
}
