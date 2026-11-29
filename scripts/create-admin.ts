import { resolve } from "node:path";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { Admin } from "@/models/Admin";

const MIN_PASSWORD_LENGTH = 12;
const BCRYPT_ROUNDS = 12;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} environment variable is not defined`);
  }
  return value;
}

/**
 * Create the admin account from ADMIN_EMAIL / ADMIN_PASSWORD.
 *
 * Idempotent: if the email already exists nothing is changed (so an accidental
 * re-run cannot lock the owner out or flip the password). Secrets are never
 * printed; only the email is reported.
 */
async function main(): Promise<void> {
  // Load .env.local exactly like Next.js does. loadEnvFile throws if the file is
  // missing, and it never prints file contents.
  process.loadEnvFile(resolve(process.cwd(), ".env.local"));

  const email = requireEnv("ADMIN_EMAIL").trim().toLowerCase();
  const password = requireEnv("ADMIN_PASSWORD");
  const name = process.env.ADMIN_NAME?.trim() || email;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("ADMIN_EMAIL is not a valid email address");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `ADMIN_PASSWORD is too weak: it must be at least ${MIN_PASSWORD_LENGTH} characters`
    );
  }

  await connectToDatabase();

  const existing = await Admin.findOne({ email }).lean().exec();
  if (existing) {
    console.log(`Admin ${email} already exists; no changes made.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await Admin.create({ email, passwordHash, name });

  console.log(`Admin ${email} created.`);
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Failed to create admin");
    process.exit(1);
  });
