const handles = new Map(); 

const execute = async (job) => {
  const state = handles.get(job.name);
  if (state.running) return;                 
  state.running = true;

  const startedAt = Date.now();
  try {
    const count = await job.run();
    if (count) console.log(`[job:${job.name}] ${count} treated in ${Date.now() - startedAt} ms`);
  } catch (err) {
    console.error(`[job:${job.name}] Error`, err);   
  } finally {
    state.running = false;
  }
};

export const schedule = (job) => {
  if (handles.has(job.name)) throw new Error(`Job already scheduled: ${job.name}`);

  const state = { timer: null, running: false };
  handles.set(job.name, state);

  state.timer = setInterval(() => execute(job), job.intervalMs);
  state.timer.unref();                       
  execute(job);                              
};

export const stopAll = () => {
  for (const { timer } of handles.values()) clearInterval(timer);
  handles.clear();
};