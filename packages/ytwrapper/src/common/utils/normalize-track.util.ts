import { Track } from "@aksai/common";
import { parseSearchTrackOutput } from "./parse-spawn-output.util";
import { normalizeTrackTitle } from "./normalize-track-title.util";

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
