import { Module } from "@nestjs/common";
import { SearchController } from "./search.controller";
import { SearchService } from "./search.service";
import { SearchMapper } from "./search.mapper";

@Module({
  controllers: [SearchController],
  providers: [SearchService, SearchMapper],
})
export class SearchModule {}
