import { DownloadTrackStatus } from "@aksai/common";

export interface DownloadTrackReturn {
  status: DownloadTrackStatus;
  filePath: string;
  cached: boolean;
}

export interface DownloadTrackClipReturn {
  status: DownloadTrackStatus;
  filePath: string;
  cached: boolean;
}
