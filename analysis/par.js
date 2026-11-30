// tiny worker pool: pool(scriptPath, jobs, workers) runs require(scriptPath).work(job) for every job and resolves with the results in order
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
if (!isMainThread && workerData && workerData.__par) { const m = require(workerData.file); for (const j of workerData.jobs) parentPort.postMessage({ i: j.i, r: m.work(j.job) }); parentPort.postMessage({ done: 1 }); }
exports.pool = (file, jobs, W = 3) => new Promise(res => { const out = new Array(jobs.length); let left = W;
  for (let k = 0; k < W; k++) new Worker(__filename, { workerData: { __par: 1, file, jobs: jobs.map((job, i) => ({ job, i })).filter((_, i) => i % W === k) } })
    .on('message', m => { if (m.done) { if (!--left) res(out); } else out[m.i] = m.r; }).on('error', e => { console.error(e); process.exit(1); }); });
