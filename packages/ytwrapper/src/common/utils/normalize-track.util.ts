import { Track } from "@aksai/common";
import { parseSearchTrackOutput } from "./parse-spawn-output.util";

export function normalizeSearchTrack(output: any): Track[] {
  return parseSearchTrackOutput(output).map((raw) => {
    const rawTitle = raw.title ?? "";
    const metaArtist = raw.artist ?? raw.creator ?? raw.uploader ?? "";

    const parts = rawTitle.split(/\s*[:\-–—|]\s*/);

    const [artist, ...titleParts] =
      parts.length > 1 ? parts : [metaArtist || "Unknown", rawTitle];

    const title = titleParts.length ? titleParts.join(" - ") : rawTitle;

    return {
      id: raw.id,
      duration: raw.duration,
      rawTitle,
      thumbnail: raw.thumbnail ?? raw.thumbnails?.[0]?.url,
      artist: normalizeTrackTitle(artist) || "Unknown Artist",
      title: normalizeTrackTitle(title) || "Unknown Track",
      acodec: "unknown",
      ext: "unknown",
      filesize: 0,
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
