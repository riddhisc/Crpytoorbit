import { api } from "@/api/client";

/**
 * Imports run in the background after the upload returns, so one status read right away would
 * usually see an empty, unfinished job. Poll until it is done or has failed.
 */
export async function waitForJob(jobId: string) {
  for (let attempt = 0; attempt < 90; attempt += 1) {
    const job = await api.job(jobId);
    if (job.status === "done") return job;
    if (job.status === "failed") throw new Error(job.error || "The import failed. Check the file and try again.");
    await new Promise((resolve) => window.setTimeout(resolve, 1000));
  }
  throw new Error("The import is taking longer than expected. Refresh in a moment to see the result.");
}
