import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function num(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) throw new Error(`Environment variable ${name} must be a number`);
  return parsed;
}

export const config = {
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  port: num('PORT', 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',

  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',

  // Embedding provider is deliberately unset until chosen — see docs/decisions.md.
  embeddingProvider: process.env.EMBEDDING_PROVIDER ?? '',
  embeddingDimension: num('EMBEDDING_DIMENSION', 1024),

  // Content-lock thresholds. Tuned against real course material in Phase 3.
  retrievalTopK: num('RETRIEVAL_TOP_K', 8),
  declineSimilarityThreshold: num('DECLINE_SIMILARITY_THRESHOLD', 0.35),
  declineMinChunks: num('DECLINE_MIN_CHUNKS', 2),
} as const;
