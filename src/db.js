import { createClient } from '@libsql/client';

// Turso database configuration
const TURSO_DATABASE_URL = 'libsql://beiwanglu-jisuapp.aws-ap-northeast-1.turso.io';
const TURSO_AUTH_TOKEN = 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3NzIwMTExNDAsImlkIjoiMDE5Yzk0MTYtMTkwMS03YjgyLWFlMWEtZGE2NjUyMjBjMTIxIiwicmlkIjoiYzNiOGJhYjYtMGY3MC00YzllLTgwNTktYjM2ZWJmZGYwNGNkIn0._1oEFdT9WzmkyWfWtr51LgKvZ8ZNd0T_7UOZa2XEZHYdt-qlRZF8sW47snr4W5zZJHsxcAGhCoJJcmUTQ5lAAQ';

// Create Turso client
export const tursoClient = createClient({
  url: TURSO_DATABASE_URL,
  authToken: TURSO_AUTH_TOKEN,
});

// Initialize database schema
export async function initializeDatabase() {
  try {
    // Create users table
    await tursoClient.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `);

    // Create memos table with user_id foreign key
    await tursoClient.execute(`
      CREATE TABLE IF NOT EXISTS memos (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '无标题',
        content TEXT NOT NULL DEFAULT '',
        is_deleted INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create index for faster queries
    await tursoClient.execute(`
      CREATE INDEX IF NOT EXISTS idx_memos_user_id ON memos(user_id)
    `);

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database:', error);
  }
}
