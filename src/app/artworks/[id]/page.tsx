import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { getPublishedCatalog } from "@/lib/catalog";
import { DiscoverGallery } from "@/app/discover/discover-gallery";
import styles from "@/app/experience.module.css";

type ArtworkPageProps = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "Artwork | STUArts",
  description: "Explore published artwork from STUArts artists.",
};

export default function ArtworkPage({ params }: ArtworkPageProps) {
  return (
    <main className={styles.page}>
      <SiteHeader active="discover" />
      <div className={styles.content}>
        <p className={styles.artworkBack}><Link href="/discover#all-work">← Back to artwork</Link></p>
        <Suspense fallback={<p className={styles.note} role="status">Loading artwork...</p>}>
          <PublishedArtwork params={params} />
        </Suspense>
      </div>
      <SiteFooter />
    </main>
  );
}

async function PublishedArtwork({ params }: ArtworkPageProps) {
  await connection();
  const { id } = await params;
  const catalog = await getPublishedCatalog();
  if (catalog.status === "unavailable") {
    return <p className={styles.emptyResults} role="status">The artwork catalog is temporarily unavailable. Please try again later.</p>;
  }
  const artwork = catalog.artworks.find((item) => item.id === id);
  const artist = artwork && catalog.artists.find((item) => item.id === artwork.artist_id);
  if (!artwork || !artist) notFound();

  return <DiscoverGallery detailView works={[{
    id: artwork.id,
    title: artwork.title,
    artist: artist.display_name,
    medium: artwork.medium,
    image: artwork.image_url,
    alt: artwork.image_alt,
    description: artwork.description,
    year: artwork.year,
    priceCad: artwork.price_cad,
    profileHref: `/artists/${artist.slug}`,
  }]} />;
}
