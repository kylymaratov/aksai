import { Track, YtTrack } from "@aksai/common";
import { isMusic } from "./detect-music.util";
import { clearTrackTitle } from "./clear-track-title.util";

function parseOutput(output: any): any[] {
  const data = output
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((row: any) => {
      try {
        return JSON.parse(row);
      } catch {
        return null;
      }
    })
    .filter((item: YtTrack | null) => item !== null && isMusic(item));
  return data;
}

export function normalizeSearchTracks(output: any): Track[] {
  return parseOutput(output).map((raw) => {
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
      artist: clearTrackTitle(artist) || "Unknown Artist",
      title: clearTrackTitle(title) || "Unknown Track",
    };
  });
}

export function normalizeSearchArtists(output: any): any {}
