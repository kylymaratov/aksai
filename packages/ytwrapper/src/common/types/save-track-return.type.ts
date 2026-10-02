import { Track } from "@aksai/common";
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
