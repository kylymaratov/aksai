import { SaveTrackFormat } from "../types/save-format.type";

export function getSaveFormat(format: SaveTrackFormat): string {
  switch (format) {
    case SaveTrackFormat.AudioLow:
      return "wa[ext=webm]";

    case SaveTrackFormat.AudioHigh:
      return "ba[ext=webm]";

    case SaveTrackFormat.VideoOnlyLow:
      return "wv[ext=webm]";

    case SaveTrackFormat.VideoOnlyMedium:
      return "bv[ext=webm][height<=720]";

    case SaveTrackFormat.VideoOnlyHigh:
      return "bv[ext=webm]";

    case SaveTrackFormat.VideoOnly1080p:
      return "bv[ext=webm][height<=1080]";

    case SaveTrackFormat.WithAudioLow:
      return "b[ext=webm]";

    case SaveTrackFormat.WithAudioMedium:
      return "bv[ext=webm][height<=720]+ba[ext=webm]";

    case SaveTrackFormat.WithAudioHigh:
      return "bv[ext=webm]+ba[ext=webm]";

    case SaveTrackFormat.WithAudio1080p:
      return "bv[ext=webm][height<=1080]+ba[ext=webm]";
  }
}
