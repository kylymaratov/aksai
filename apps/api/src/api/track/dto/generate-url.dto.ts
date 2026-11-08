import { IsEnum, IsNotEmpty, Matches } from "class-validator";

export class GetSignedUrlDto {
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9_-]{10,11}$/)
  eid: string;

  @IsNotEmpty()
  @IsEnum(["AUDIO", "CANVAS"])
  type: "AUDIO" | "CANVAS";
}
