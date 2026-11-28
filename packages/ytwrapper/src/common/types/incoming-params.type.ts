import { TrackContent } from "@aksai/common";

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

export interface DownloadTrackContentParam {
  eid: string;
  filesSavePath?: string;
  type?: TrackContent;
}
