import { DownloadTrackFormat } from "./download-format.type";

export interface SearchTracksByName {
  query: string;
  limit?: number;
}

export interface SaveTrackParams {
  id: string;
  format: DownloadTrackFormat;
}
