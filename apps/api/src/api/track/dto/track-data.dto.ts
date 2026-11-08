import { IsNotEmpty, Matches } from "class-validator";

export class GetTrackDataDto {
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9_-]{10,11}$/)
  eid: string;
}
