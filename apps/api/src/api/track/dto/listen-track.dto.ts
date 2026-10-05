import { Type } from "class-transformer";
import { IsInt, IsNotEmpty, IsString, Matches } from "class-validator";

export class ListenTrackDto {
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9_-]{10,11}$/)
  eid: string;

  @IsNotEmpty()
  @Type(() => Number)
  @IsInt()
  expires: number;

  @IsNotEmpty()
  @IsString()
  hash: string;
}
