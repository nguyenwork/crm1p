export type Config = {
  smtp?: {host:string;port:number;user:string;password:string;from:string};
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
  const smtp = env.SMTP_ENABLED === 'true' ? {
    host:env.SMTP_HOST ?? '',port:Number(env.SMTP_PORT ?? 587),from:env.SMTP_FROM ?? '',
    user:env.SMTP_USER ?? '',password:env.SMTP_PASSWORD ?? ''
  } : undefined;
  if(smtp && (!smtp.host || !smtp.user || !smtp.password || !/^[^@\s]+@[^@\s]+$/.test(smtp.from) || !env.DATABASE_URL || env.SEED_DEMO==='true')) throw new Error('Kiểm tra SMTP. Chỉ bật gửi thư với PostgreSQL và không dùng seed demo.');
  return {
    smtp,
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
