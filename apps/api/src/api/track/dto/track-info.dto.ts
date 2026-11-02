import type { TrackType } from "@/common/types/track.types";
import { IsEnum, IsNotEmpty, Matches } from "class-validator";

export class GetTrackInfoDto {
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9_-]{10,11}$/)
  eid: string;
}
