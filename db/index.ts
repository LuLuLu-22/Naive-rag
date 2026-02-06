import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL环境变量没配置");
}
const sql = neon(process.env.DATABASE_URL);
export const db = drizzle(sql, { schema });