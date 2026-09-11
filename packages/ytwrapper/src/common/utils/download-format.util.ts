import { DownloadFormat } from "../types/download-format.type";

export function getDownloadFormat(format: DownloadFormat): string {
  switch (format) {
    case DownloadFormat.AudioLow:
      return "wa[ext=webm]";

    case DownloadFormat.AudioHigh:
      return "ba[ext=webm]";

    case DownloadFormat.VideoOnlyLow:
      return "wv[ext=webm]";

    case DownloadFormat.VideoOnlyMedium:
      return "bv[ext=webm][height<=720]";

    case DownloadFormat.VideoOnlyHigh:
      return "bv[ext=webm]";

    case DownloadFormat.VideoOnly1080p:
      return "bv[ext=webm][height<=1080]";

    case DownloadFormat.WithAudioLow:
      return "b[ext=webm]";

    case DownloadFormat.WithAudioMedium:
      return "bv[ext=webm][height<=720]+ba[ext=webm]";

    case DownloadFormat.WithAudioHigh:
      return "bv[ext=webm]+ba[ext=webm]";

    case DownloadFormat.WithAudio1080p:
      return "bv[ext=webm][height<=1080]+ba[ext=webm]";
  }
}
