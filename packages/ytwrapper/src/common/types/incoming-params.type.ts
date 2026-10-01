import { SaveTrackFormat } from "./save-format.type";

export interface SearchTracksByName {
  query: string;
  limit?: number;
}

export interface SaveTrackParams {
  id: string;
  format: SaveTrackFormat;
}
