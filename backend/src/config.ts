export type Config = {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  corsOrigins: string[] | true;
  accessTtl: string;
  refreshTtlDays: number;
  loginRateLimit: number;
  /** Rocket.Chat (Omnichannel). Bỏ trống ROCKETCHAT_URL = tắt tích hợp. */
  rocketchat: { url: string; adminUserId: string; adminToken: string };
};

export function loadConfig(env = process.env): Config {
  const jwtSecret = env.JWT_SECRET ?? '';
  if (jwtSecret.length < 32) throw new Error('JWT_SECRET phải có ít nhất 32 ký tự.');
  const origins = (env.CORS_ORIGINS ?? '*').split(',').map((s) => s.trim()).filter(Boolean);
  return {
    port: Number(env.PORT ?? 3000),
    databaseUrl: env.DATABASE_URL ?? '',
    jwtSecret,
    corsOrigins: origins.includes('*') ? true : origins,
    accessTtl: env.ACCESS_TTL ?? '15m',
    refreshTtlDays: Number(env.REFRESH_TTL_DAYS ?? 30),
    loginRateLimit: Number(env.LOGIN_RATE_LIMIT ?? 10),
    rocketchat: {
      url: (env.ROCKETCHAT_URL ?? '').replace(/\/+$/, ''),
      adminUserId: env.ROCKETCHAT_ADMIN_USER_ID ?? '',
      adminToken: env.ROCKETCHAT_ADMIN_TOKEN ?? '',
    },
  };
}
