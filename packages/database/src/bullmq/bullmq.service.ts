import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Job, JobsOptions, Queue } from "bullmq";

@Injectable()
export class BullMqService {
  constructor(
    @InjectQueue("downloads")
    private readonly queue: Queue,
  ) {}

  async add<T>(name: string, data: T, options?: JobsOptions): Promise<Job<T>> {
    return this.queue.add(name, data, options);
  }

  async addBulk<T>(
    jobs: Array<{
      name: string;
      data: T;
      opts?: JobsOptions;
    }>,
  ) {
    return this.queue.addBulk(jobs);
  }

  async get(jobId: string) {
    return this.queue.getJob(jobId);
  }

  async remove(jobId: string) {
    const job = await this.get(jobId);

    if (!job) return false;

    await job.remove();
    return true;
  }

  async retry(jobId: string) {
    const job = await this.get(jobId);

    if (!job) return false;

    await job.retry("failed");
    return true;
  }

  async changePriority(jobId: string, priority: number) {
    const job = await this.get(jobId);

    if (!job) return false;

    await job.changePriority({ priority });
    return true;
  }

  // Получить состояние задачи
  async getState(jobId: string) {
    const job = await this.get(jobId);

    if (!job) return null;

    return {
      id: job.id,
      name: job.name,
      data: job.data,
      progress: job.progress,
      state: await job.getState(),
      failedReason: job.failedReason,
      returnvalue: job.returnvalue,
      timestamp: job.timestamp,
      processedOn: job.processedOn,
      finishedOn: job.finishedOn,
    };
  }

  async getCounts() {
    return this.queue.getJobCounts(
      "waiting",
      "active",
      "completed",
      "failed",
      "delayed",
    );
  }

  async clean(
    grace = 0,
    limit = 1000,
    status: "completed" | "failed" = "completed",
  ) {
    return this.queue.clean(grace, limit, status);
  }

  async pause() {
    return this.queue.pause();
  }

  async resume() {
    return this.queue.resume();
  }
}
