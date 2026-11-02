import { DownloadTrackFormat } from "./download-format.type";

export interface SearchTracksByName {
  query: string;
  limit?: number;
}

export interface DownloadTrackParams {
  eid: string;
  format: DownloadTrackFormat;
  cacheDirPath: string;
}

export interface DownloadtrackClipParams {
  eid: string;
  format: DownloadTrackFormat;
  cacheDirPath: string;
}
