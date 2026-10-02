import { Optional } from "@nestjs/common";
import { IsNotEmpty, Max, Min } from "class-validator";

export class SearchTrackDto {
  @IsNotEmpty()
  query: string;

  @Optional()
  limit?: number;
}
