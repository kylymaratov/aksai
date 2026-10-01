import {
  SearchArtistsByName,
  SearchTracksByName,
} from "../common/types/inc-params.type";
import type { Track } from "@aksai/common";
import { SEARCH_TRACKS_ARGS } from "../common/constants/yt.constant";
import { normalizeSearchTracks } from "../common/utils/normalize.util";
import { runInSpawn } from "../wrapper/child-process.wrapper";

export async function searchTracksByName(
  params: SearchTracksByName,
): Promise<Track[]> {
  try {
    const { done } = runInSpawn("yt-dlp", SEARCH_TRACKS_ARGS(params), true);

    const { output } = await done;

    const tracks = normalizeSearchTracks(output);

    return tracks;
  } catch (error) {
    throw error;
  }
}

export async function searchArtistsByName(params: SearchArtistsByName) {
  try {
  } catch (error) {
    throw error;
  }
}
