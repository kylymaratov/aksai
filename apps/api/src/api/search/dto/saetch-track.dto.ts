import { IsNotEmpty, Max, Min } from "class-validator";


export class SearchTrackDto {
    @IsNotEmpty()
    query: string;

    @Max(20)
    @Min(10)
    limit: number
}