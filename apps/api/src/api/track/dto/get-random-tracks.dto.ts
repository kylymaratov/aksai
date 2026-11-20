import { IsNotEmpty, IsOptional } from "class-validator";

export class GetRandomTracksDto {
  @IsOptional()
  limit?: number;
}
