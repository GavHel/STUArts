"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FAVORITES_KEY, readFavorites, toggleFavorite } from "@/lib/artwork-favorites";
import styles from "../experience.module.css";

export type Artwork = {
  title: string;
  artist: string;
  medium: string;
  image: string;
  alt: string;
  profileHref?: string;
  description?: string | null;
  year?: number | null;
  priceCad?: number | null;
  id?: string;
};

type DiscoverGalleryProps = {
  works: Artwork[];
  showArtistLinks?: boolean;
  detailView?: boolean;
};

const categories = ["All work", "Painting", "Ceramics", "Photography", "Mixed media"];
type SortOrder = "newest" | "price-low" | "price-high";

export function sortArtworks(works: Artwork[], order: SortOrder) {
  if (order === "newest") return works;
  return [...works].sort((a, b) => {
    if (a.priceCad == null) return b.priceCad == null ? 0 : 1;
    if (b.priceCad == null) return -1;
    return order === "price-low" ? a.priceCad - b.priceCad : b.priceCad - a.priceCad;
  });
}

export function DiscoverGallery({ works, showArtistLinks = true, detailView = false }: DiscoverGalleryProps) {
  const searchParams = useSearchParams();
  const sharedId = showArtistLinks && !detailView ? searchParams.get("artwork") : null;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All work");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [favoritesStatus, setFavoritesStatus] = useState<"loading" | "ready" | "error">("loading");
  const [shareResult, setShareResult] = useState<{ id: string; url: string; copied: boolean } | null>(null);
  const hasSaveableWorks = works.some((work) => work.id);

  useEffect(() => {
    function loadFavorites() {
      try {
        setSavedIds(readFavorites(window.localStorage));
        setFavoritesStatus("ready");
      } catch (error) {
        console.error("Unable to load saved artwork.", error);
        setFavoritesStatus("error");
      }
    }

    const timer = window.setTimeout(loadFavorites, 0);
    const onStorage = (event: StorageEvent) => {
      if (event.key === FAVORITES_KEY || event.key === null) loadFavorites();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  function saveArtwork(id: string) {
    try {
      setSavedIds(toggleFavorite(window.localStorage, id));
      setFavoritesStatus("ready");
    } catch (error) {
      console.error("Unable to update saved artwork.", error);
      setFavoritesStatus("error");
    }
  }

  async function shareArtwork(id: string) {
    const url = new URL(`/artworks/${encodeURIComponent(id)}`, window.location.origin);
    const href = url.toString();
    try {
      if (!navigator.clipboard) throw new Error("Clipboard is unavailable.");
      await navigator.clipboard.writeText(href);
      setShareResult({ id, url: href, copied: true });
    } catch (error) {
      console.error("Unable to copy artwork link.", error);
      setShareResult({ id, url: href, copied: false });
    }
  }

  const filteredWorks = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filtered = works.filter((work) => {
      const matchesCategory =
        category === "All work" ||
        (category === "Painting"
          ? /paint|oil|acrylic|watercolor/i.test(work.medium)
          : work.medium.toLocaleLowerCase().includes(category.toLocaleLowerCase()));
      const matchesQuery =
        !normalizedQuery ||
        `${work.title} ${work.artist} ${work.medium}`
          .toLocaleLowerCase()
          .includes(normalizedQuery);
      return matchesCategory && matchesQuery && (!savedOnly || (work.id && savedIds.includes(work.id))) &&
        (sharedId === null || work.id === sharedId);
    });
    return sortArtworks(filtered, sortOrder);
  }, [category, query, savedIds, savedOnly, sharedId, sortOrder, works]);

  return (
    <section id="all-work">
      {!detailView ? <><div className={styles.sectionTop}>
        <div>
          <p className={styles.eyebrow}>A LITTLE OF EVERYTHING</p>
          <h2>Artworks to get lost in</h2>
        </div>
        <span className={styles.resultCount} aria-live="polite">
          {filteredWorks.length} {filteredWorks.length === 1 ? "artwork" : "artworks"}
        </span>
      </div>

      {sharedId !== null ? (
        <p className={styles.sharedNotice}>
          Showing a shared artwork. <Link href="/discover#all-work">Show all artwork</Link>
        </p>
      ) : null}
      <form className={styles.searchBar} role="search" onSubmit={(event) => event.preventDefault()}>
        <input
          aria-label="Search artists, artwork, and mediums"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search artists, artwork, or a medium..."
          type="search"
          value={query}
        />
        {query && (
          <button
            aria-label="Clear search"
            className={styles.clearSearch}
            onClick={() => setQuery("")}
            type="button"
          >
            Clear
          </button>
        )}
      </form>

      <div aria-label="Filter artwork by medium" className={styles.filterRow}>
        {categories.map((item) => (
          <button
            aria-pressed={category === item}
            className={`${styles.filterChip} ${category === item ? styles.filterActive : ""}`}
            key={item}
            onClick={() => setCategory(item)}
            type="button"
          >
            {item}
          </button>
        ))}
      </div>

      {hasSaveableWorks ? (
        <div className={styles.favoritesControls}>
          <button
            aria-pressed={savedOnly}
            className={`${styles.filterChip} ${savedOnly ? styles.filterActive : ""}`}
            disabled={favoritesStatus !== "ready" && !savedOnly}
            onClick={() => setSavedOnly((current) => !current)}
            type="button"
          >
            Saved artwork only
          </button>
          <span>Saved in this browser on this device.</span>
          <label className={styles.sortControl}>
            Sort artwork
            <select value={sortOrder} onChange={(event) => {
              const value = event.target.value;
              if (value === "newest" || value === "price-low" || value === "price-high") setSortOrder(value);
            }}>
              <option value="newest">{works.every((work) => work.id) ? "Newest first" : "Default order"}</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>
      ) : null}</> : null}
      {hasSaveableWorks && favoritesStatus === "error" ? (
        <p className={styles.favoritesError} role="alert">
          Saved artwork is unavailable. Check your browser storage settings and reload the page.
        </p>
      ) : null}

      {filteredWorks.length ? (
        <div className={detailView ? styles.artworkDetail : styles.workGrid}>
          {filteredWorks.map((work) => (
            <article className={styles.workCard} key={work.id ?? `${work.artist}-${work.title}`}>
              {work.id && !detailView ? (
                <Link className={styles.workImage} href={`/artworks/${encodeURIComponent(work.id)}`} aria-label={`View details for ${work.title}`}>
                  <Image src={work.image} alt={work.alt} fill sizes="(max-width: 650px) 45vw, (max-width: 900px) 45vw, 25vw" unoptimized />
                </Link>
              ) : (
                <div className={styles.workImage}>
                  <Image
                  src={work.image}
                  alt={work.alt}
                  fill
                  sizes={detailView ? "(max-width: 650px) 90vw, 60vw" : "(max-width: 650px) 45vw, (max-width: 900px) 45vw, 25vw"}
                  unoptimized
                  />
                </div>
              )}
              <div className={styles.workInfo}>
                {detailView ? <h1>{work.title}</h1> : <h3>{work.title}</h3>}
                <p>
                  {work.medium} <span>·</span> {work.artist}
                  {work.year ? <> <span>·</span> {work.year}</> : null}
                </p>
                {work.description ? (
                  <p className={styles.workDescription}>{work.description}</p>
                ) : null}
                {work.priceCad != null ? (
                  <strong className={styles.workPrice}>
                    {new Intl.NumberFormat("en-CA", {
                      style: "currency",
                      currency: "CAD",
                      maximumFractionDigits: 0,
                    }).format(work.priceCad)}
                  </strong>
                ) : null}
                <div className={styles.workActions}>
                  {work.id && !detailView ? (
                    <Link href={`/artworks/${encodeURIComponent(work.id)}`} aria-label={`Read about ${work.title}`}>
                      View details ↗
                    </Link>
                  ) : null}
                  {showArtistLinks && (work.profileHref ? (
                    <Link href={work.profileHref}>Meet the artist ↗</Link>
                  ) : (
                    <span className={styles.profilePending}>Artist profile coming soon</span>
                  ))}
                  {work.id ? (
                    <>
                      <Link href={`/studio?artwork=${encodeURIComponent(work.id)}#wall-preview-title`} aria-label={`View ${work.title} on your wall`}>
                        View on your wall ↗
                      </Link>
                      <button
                        aria-label={`Save ${work.title}`}
                        aria-pressed={savedIds.includes(work.id)}
                        className={styles.favoriteButton}
                        disabled={favoritesStatus !== "ready"}
                        onClick={() => { if (work.id) saveArtwork(work.id); }}
                        type="button"
                      >
                        {savedIds.includes(work.id) ? "Saved ♥" : "Save ♡"}
                      </button>
                      <button
                        aria-label={`Share ${work.title}`}
                        className={styles.favoriteButton}
                        onClick={() => { if (work.id) void shareArtwork(work.id); }}
                        type="button"
                      >
                        Share ↗
                      </button>
                    </>
                  ) : null}
                </div>
                {detailView ? <p>Saved artwork stays in this browser on this device.</p> : null}
                {shareResult && shareResult.id === work.id ? (
                  <div className={styles.shareFeedback}>
                    <p role={shareResult.copied ? "status" : "alert"}>
                      {shareResult.copied ? "Link copied." : "Could not copy the link. Copy it manually below."}
                    </p>
                    {!shareResult.copied ? (
                      <input aria-label={`Link to ${work.title}`} readOnly value={shareResult.url} onFocus={(event) => event.currentTarget.select()} />
                    ) : null}
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className={styles.emptyResults} role="status">
          {sharedId !== null && !works.some((work) => work.id === sharedId)
            ? "This shared artwork is unavailable or no longer published."
            : savedOnly
            ? "No saved artwork matches these filters. Turn off Saved artwork only to save a piece, or adjust your filters."
            : "No artworks match those filters. Try another search or choose “All work”."}
        </p>
      )}
    </section>
  );
}
