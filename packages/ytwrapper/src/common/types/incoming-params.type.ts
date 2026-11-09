export interface SearchTracksByNameParams {
  query: string;
  limit?: number;
}

export interface GetTrackDataParams {
  eid: string;
}

export interface GetTrackFromRelatedParam {
  eid: string;
  limit?: number;
}
