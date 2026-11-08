import { RawTrack } from "@aksai/common";
import { detectTrack } from "./detect-track.util";
import { BASE_YT_URL } from "../constants/youtube.constant";

export function normalizeTrackData(output: any): RawTrack[] {
  const raws = Array.isArray(output) ? output : [output];

  return raws
    .filter((raw) => detectTrack(raw))
    .map((raw) => {
      const rawTitle = raw.title ?? "";
      const metaArtist = raw.artist ?? raw.creator ?? raw.uploader ?? "";

      const parts = rawTitle.split(/\s*[:\-–—|]\s*/);
      const [artist, ...titleParts] =
        parts.length > 1 ? parts : [metaArtist || "Unknown", rawTitle];

      const title = titleParts.length ? titleParts.join(" - ") : rawTitle;

      return {
        eid: raw.id,
        sourceUrl: raw.webpage_url || `${BASE_YT_URL}${raw.id}`,

        title: normalizeTrackTitle(title) || "Unknown Track",
        rawTitle,
        artist: normalizeTrackTitle(artist) || "Unknown Artist",
        thumbnail: raw.thumbnail ?? raw.thumbnails?.[0]?.url ?? "",
        channel: raw.channel ?? null,
        uploader: raw.uploader ?? null,
        description: raw.description ?? null,
        viewCount: raw.view_count ?? null,
        tags: raw.tags ?? null,
        categories: raw.categories ?? null,
        album: raw.album ?? null,
        releaseDate: raw.release_date ?? null,
        channelIsVerified: raw.channel_is_verified ?? null,
        genres: raw.genre ? [raw.genre] : (raw.genres ?? null),
        duration: raw.duration,
      };
    });
}

export function normalizeTrackTitle(rawTitle: string) {
  if (!rawTitle) return "";
  return rawTitle
    .replace(/\[[^\]]*\]|\([^)]*\)/g, "")
    .replace(
      /\b(official|video|music|audio|lyric|hd|4k|vevo|full|version|high|quality|hq|original|extended|mix|remastered|karaoke|amv|prod|by|out\s+now|premiere)\b/gi,
      "",
    )
    .replace(/(?:no\.?|#|№)\s*\d+/gi, "")
    .replace(/\b(?:ft\.?|feat\.?|featuring)\b\s+[^-\n]+/gi, "")
    .replace(/[^\w\s\u0400-\u04FF-]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}
