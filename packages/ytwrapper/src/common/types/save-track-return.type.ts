import { Track } from "@aksai/database";
import { SaveTrackStatus } from "./save-status.type";

export interface SaveTrackAudioReturn {
  status: SaveTrackStatus;
  filePath: string;
  cached: boolean;
  track: Track;
}

export interface SaveTrackClipReturn {
  status: SaveTrackStatus;
  filePath: string;
  cached: boolean;
}
