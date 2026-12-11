export function readStudioShare(params: Pick<URLSearchParams, "get">, artworkIds: string[]) {
  const requestedArtwork = params.get("artwork");
  const requestedWidth = params.get("width");
  const width = requestedWidth && /^\d+$/.test(requestedWidth) ? Number(requestedWidth) : 24;

  return {
    artworkId: artworkIds.find((id) => id === requestedArtwork) ?? artworkIds[0] ?? "",
    artworkUnavailable: requestedArtwork !== null && !artworkIds.includes(requestedArtwork),
    width: Number.isInteger(width) && width >= 12 && width <= 48 ? width : 24,
    autoPrepare: params.get("prepare") === "1" && requestedArtwork !== null && artworkIds.includes(requestedArtwork),
  };
}

export function studioShareUrl(origin: string, artworkId: string, width: number) {
  const url = new URL("/studio", origin);
  url.searchParams.set("artwork", artworkId);
  url.searchParams.set("width", String(width));
  url.searchParams.set("prepare", "1");
  url.hash = "wall-preview-title";
  return url.toString();
}
