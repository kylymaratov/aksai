import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { DownloadService } from "./download.service";

interface DownloadJobData {
  eid: string;
}

@Processor("downloads", {
  concurrency: 5,
})
export class DownloadProcessor extends WorkerHost {
  constructor(private readonly downloadService: DownloadService) {
    super();
  }

  async process(job: Job<DownloadJobData>) {
    const { eid } = job.data;

    return this.downloadService.download(eid, (progress) =>
      job.updateProgress(progress),
    );
  }
}
