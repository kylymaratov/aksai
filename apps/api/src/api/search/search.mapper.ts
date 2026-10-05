import { Injectable } from "@nestjs/common";
import { Track } from "@aksai/common";

@Injectable()
export class SearchMapper {
  toSearchMap(query: string, data: Track[]) {
    return {
      query,
      data,
      foundCount: data.length,
    };
  }
}
