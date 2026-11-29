import lifecycle from "../services/post.lifecycle.service.js";
import {JOB_INTERVALS}  from "../constants/post.js";

export default [
  { name: "post.deposit-required", intervalMs: JOB_INTERVALS.DEPOSIT_REQUIRED, run: lifecycle.requireDeposit },
  { name: "post.overdue",          intervalMs: JOB_INTERVALS.OVERDUE,          run: lifecycle.flagOverdue },
  { name: "post.expiration",       intervalMs: JOB_INTERVALS.EXPIRATION,       run: lifecycle.expireOutdated },
];