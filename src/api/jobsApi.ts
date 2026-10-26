import { httpClient } from './httpClient';

export type JobRunStatus = 'RUNNING' | 'SUCCESS' | 'FAILED' | 'INTERRUPTED';
export interface JobRun {
	id: string | null; jobKey: string; status: JobRunStatus; startedAt: string; finishedAt: string | null;
	durationMs: number | null; error: string | null; node: string | null;
}
export interface JobInfo {
	key: string; className: string; method: string; type: 'CRON' | 'FIXED_DELAY' | 'FIXED_RATE' | 'OTHER'; schedule: string; intervalMs: number | null;
	nextRunAt: string | null; recordsEveryRun: boolean; running: boolean; lastRun: JobRun | null;
	runsSinceStart: number; failuresSinceStart: number; runs24h: number; failures24h: number;
}
export interface JobList { registered: number; runningNow: number; failedLastRun: number; jobs: JobInfo[] }
export interface JobRunPage { items: JobRun[]; total: number; page: number; size: number }
export interface JobRunQuery { jobKey?: string; status?: JobRunStatus; from?: string; to?: string; page: number; size: number }

export const jobsApi = {
	list: async () => (await httpClient.get<JobList>('/platform/jobs')).data,
	runs: async (query: JobRunQuery) => (await httpClient.get<JobRunPage>('/platform/jobs/runs', { params: query })).data,
};
