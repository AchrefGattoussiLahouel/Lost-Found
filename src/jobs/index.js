import { schedule, stopAll } from "./scheduler.js";
import postJobs from "./post.jobs.js";

const allJobs = [...postJobs];

export const startJobs = () => {
  allJobs.forEach(schedule);
  console.log(`[jobs] ${allJobs.length} Scheduled jobs`);
};

export const stopJobs = stopAll;