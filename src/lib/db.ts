// src/lib/db.ts
import mysql from 'mysql2/promise';

// Ensure you have DATABASE_URL in your .env.local file
// e.g., DATABASE_URL="mysql://user:password@host:port/database_name"
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is not defined.");
}

// Create a connection pool
const pool = mysql.createPool(databaseUrl);

// Function to get a connection from the pool
export async function getConnection() {
  return pool.getConnection();
}

// Example function to query the database
// You'll build more specific query functions based on this pattern
export async function query(sql: string, params?: any[]) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.execute(sql, params);
    return rows;
  } catch (error) {
    console.error('Database query error:', error);
    throw error; // Re-throw the error to be handled by the caller
  } finally {
    connection.release(); // Release the connection back to the pool
  }
}

// It's good practice to gracefully close the pool when the application shuts down,
// though Next.js serverless functions might make this complex.
// For long-running servers, you might add:
// process.on('SIGINT', () => pool.end().then(() => process.exit(0)));
// process.on('SIGTERM', () => pool.end().then(() => process.exit(0)));

export default pool;
