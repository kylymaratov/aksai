import { IsNotEmpty, Matches } from "class-validator";

export class GetTrackClipDto {
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9_-]{10,11}$/)
  eid: string;
}
