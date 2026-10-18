import { DownloadTrackFormat } from "./download-format.type";

export interface SearchTracksByName {
  query: string;
  limit?: number;
}

export interface DownloadTrackParams {
  id: string;
  format: DownloadTrackFormat;
  shouldConvert: boolean;
  cacheDirPath: string;
}

export interface DownloadtrackClipParams {
  id: string;
  duration: number;
  format: DownloadTrackFormat;
  cacheDirPath: string;
}
