import { YtTrack } from "@aksai/common";
import { isMusic } from "./detect-music.util";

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
    .filter((item: YtTrack | null) => item !== null && isMusic(item));
  return data;
}
