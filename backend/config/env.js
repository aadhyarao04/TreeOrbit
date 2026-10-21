const MINIMUM_JWT_SECRET_LENGTH = 32;

export const validateEnvironment = (env = process.env) => {
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter(
    (key) => !env[key]?.trim()
  );

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (env.JWT_SECRET.trim().length < MINIMUM_JWT_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be at least ${MINIMUM_JWT_SECRET_LENGTH} characters long`);
  }

  const port = Number(env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  return {
    port,
    nodeEnv: env.NODE_ENV || 'development',
    mongoUri: env.MONGO_URI,
    corsOrigins: (env.CORS_ORIGINS || (env.NODE_ENV === 'production'
      ? ''
      : 'http://localhost:5173,http://127.0.0.1:5173'))
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
};
