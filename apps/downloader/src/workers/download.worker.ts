import cron from "node-cron";
import { downloadTask } from "../tasks/download-track.task";
import { MAX_CONCURENCY } from "../common/constants/global.contant";

cron.schedule("*/5 * * * * *", async () => {
  await downloadTask(MAX_CONCURENCY, "AUDIO");
});

cron.schedule("*/10 * * * * *", async () => {
  await downloadTask(MAX_CONCURENCY, "CLIP");
});
