import { IsEnum, IsNotEmpty, Matches } from "class-validator";

export class GenerateTrackUrlDto {
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9_-]{10,11}$/)
  eid: string;

  @IsNotEmpty()
  @IsEnum(["audio", "canvas"])
  type: "audio" | "canvas";
}
