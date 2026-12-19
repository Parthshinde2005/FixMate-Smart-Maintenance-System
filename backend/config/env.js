/**
 * Validates required environment variables on server startup.
 * Fails fast with clear instructions instead of crashing later on requests.
 */
function validateEnv() {
  const required = ['MONGODB_URI', 'JWT_SECRET'];
  const missing = required.filter((key) => !process.env[key] || !String(process.env[key]).trim());

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Copy backend/.env.example to backend/.env and configure the values.'
    );
  }

  if (process.env.NODE_ENV === 'production') {
    const jwtSecret = process.env.JWT_SECRET.trim();
    const placeholderPattern = /(?:replace|change|your|example|placeholder|secret_key)/i;

    if (jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long in production.');
    }

    if (placeholderPattern.test(jwtSecret) || /^(.)\1+$/.test(jwtSecret)) {
      throw new Error('JWT_SECRET must not be a placeholder or repetitive value in production.');
    }
  }
}

module.exports = { validateEnv };
