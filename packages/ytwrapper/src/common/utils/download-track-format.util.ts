import { DownloadTrackFormat } from "../types/download-format.type";

export function getDownloadFormat(format: DownloadTrackFormat): string {
  switch (format) {
    case DownloadTrackFormat.AudioLow:
      return "wa[ext=webm]";

    case DownloadTrackFormat.AudioHigh:
      return "ba[ext=webm]";

    case DownloadTrackFormat.VideoOnlyLow:
      return "wv[ext=webm]";

    case DownloadTrackFormat.VideoOnlyMedium:
      return "bv[ext=webm][height<=720]";

    case DownloadTrackFormat.VideoOnlyHigh:
      return "bv[ext=webm]";

    case DownloadTrackFormat.VideoOnly1080p:
      return "bv[ext=webm][height<=1080]";

    case DownloadTrackFormat.WithAudioLow:
      return "b[ext=webm]";

    case DownloadTrackFormat.WithAudioMedium:
      return "bv[ext=webm][height<=720]+ba[ext=webm]";

    case DownloadTrackFormat.WithAudioHigh:
      return "bv[ext=webm]+ba[ext=webm]";

    case DownloadTrackFormat.WithAudio1080p:
      return "bv[ext=webm][height<=1080]+ba[ext=webm]";
  }
}
