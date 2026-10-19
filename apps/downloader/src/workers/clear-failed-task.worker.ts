import cron from "node-cron";
import { clearFailedTasks } from "../tasks/clear-failed.task";

cron.schedule("*/30 * * * * *", async () => {
  await clearFailedTasks();
});
