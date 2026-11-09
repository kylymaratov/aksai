import { IsNotEmpty, IsOptional, Matches } from "class-validator";

export class GetRelatedTracksDto {
  @Matches(/^[a-zA-Z0-9_-]{10,11}$/)
  trackEid: string;

  @IsOptional()
  limit?: number;
}
