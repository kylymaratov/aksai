import { Module } from "@nestjs/common";
import { DbQueryService } from "./dbquery.service";

@Module({
  providers: [DbQueryService],
  exports: [DbQueryService],
})
export class DbQueryModule {}
