import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

async function check() {
  const host = process.env.DB_HOST;
  const database = process.env.DB_NAME;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;

  console.log("Connecting securely to database:", host, database, user);

  try {
    const conn = await mysql.createConnection({
      host,
      database,
      user,
      password,
      port: 3306,
    });

    const [companies]: any = await conn.query("SELECT id, name, code, parent_id FROM companies");
    console.log("=== COMPANIES IN DATABASE ===");
    console.table(companies);

    const [users]: any = await conn.query("SELECT id, name, email, company_id, role FROM users LIMIT 15");
    console.log("=== USERS IN DATABASE ===");
    console.table(users);

    await conn.end();
  } catch (err) {
    console.error("DIAGNOSTIC FAILED:", err);
  }
}

check();
