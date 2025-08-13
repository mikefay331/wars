
import { Redis } from '@upstash/redis';

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!
});

export async function xadd(stream: string, data: Record<string, unknown>) {
  return await redis.xadd(stream, '*', 'data', JSON.stringify(data));
}

export async function xread(stream: string, id: string, blockMs = 25000) {
  return await redis.xread({ key: stream, id }, { block: blockMs, count: 10 });
}
