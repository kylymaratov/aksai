export interface SearchTracksByNameParams {
  query: string;
  limit?: number;
}

export interface GetTrackDataParams {
  eid: string;
}

export interface GetMixTracksParams {
  playlistUrl: string;
  limit?: number;
}
