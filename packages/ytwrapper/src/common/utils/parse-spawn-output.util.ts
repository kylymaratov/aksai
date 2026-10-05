import { Track } from "@aksai/common";
import { detectTrack } from "./detect-music.util";

export function parseSearchTrackOutput(output: any): any[] {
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
    .filter((item: Track | null) => item !== null && detectTrack(item));
  return data;
}
