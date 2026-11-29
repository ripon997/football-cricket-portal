import mongoose from "mongoose";

process.loadEnvFile(".env.local");

const command = process.argv[2] ?? "count";
const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not defined");
  process.exit(1);
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
const db = mongoose.connection.db;

const Match = db.collection("matches");
const LoginAttempt = db.collection("loginattempts");
const Admin = db.collection("admins");

if (command === "clean") {
  const matches = await Match.deleteMany({});
  const attempts = await LoginAttempt.deleteMany({});
  console.log(`deleted matches=${matches.deletedCount} loginattempts=${attempts.deletedCount}`);
}

const counts = {
  matches: await Match.countDocuments(),
  loginattempts: await LoginAttempt.countDocuments(),
  admins: await Admin.countDocuments(),
};
console.log(JSON.stringify(counts));
await mongoose.disconnect();
