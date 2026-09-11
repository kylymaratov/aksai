import { DownloadFormat } from "./download-format.type";

export interface SearchTracksByName {
  query: string;
  limit?: number;
}

export interface SearchArtistsByName {
  query: string;
  limit?: number;
}

export interface DownloadParams {
  id: string;
  format: DownloadFormat;
}
