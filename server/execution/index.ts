import { config } from '../config.ts'
import { DockerExecutor } from './docker.ts'
import { Judge0Executor } from './judge0.ts'
import type { Executor } from './types.ts'

export function createExecutor(): Executor {
  if (config.EXECUTOR === 'docker') {
    return new DockerExecutor({ image: config.SANDBOX_IMAGE, maxConcurrent: config.SANDBOX_CONCURRENCY })
  }
  return new Judge0Executor({
    url: config.JUDGE0_URL,
    apiKey: config.JUDGE0_API_KEY,
    rapidApiHost: config.JUDGE0_RAPIDAPI_HOST,
  })
}
