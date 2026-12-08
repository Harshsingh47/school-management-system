export interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  DIRECT_URL?: string;
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_ACCESS_EXPIRES_IN: string;
  JWT_REFRESH_EXPIRES_DAYS: number;
  CORS_ORIGIN: string;
  MAX_FAILED_LOGIN_ATTEMPTS: number;
  LOCKOUT_MINUTES: number;
}

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const required = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
  for (const key of required) {
    if (!config[key] || String(config[key]).trim() === '') {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  return {
    PORT: Number(config.PORT ?? 4000),
    NODE_ENV: String(config.NODE_ENV ?? 'development'),
    DATABASE_URL: String(config.DATABASE_URL),
    DIRECT_URL: config.DIRECT_URL ? String(config.DIRECT_URL) : undefined,
    JWT_ACCESS_SECRET: String(config.JWT_ACCESS_SECRET),
    JWT_REFRESH_SECRET: String(config.JWT_REFRESH_SECRET),
    JWT_ACCESS_EXPIRES_IN: String(config.JWT_ACCESS_EXPIRES_IN ?? '15m'),
    JWT_REFRESH_EXPIRES_DAYS: Number(config.JWT_REFRESH_EXPIRES_DAYS ?? 7),
    CORS_ORIGIN: String(config.CORS_ORIGIN ?? 'http://localhost:3000'),
    MAX_FAILED_LOGIN_ATTEMPTS: Number(config.MAX_FAILED_LOGIN_ATTEMPTS ?? 5),
    LOCKOUT_MINUTES: Number(config.LOCKOUT_MINUTES ?? 15),
  };
}
