import { randomUUID } from "node:crypto";
import type { Adapter, AdapterAccount, AdapterUser } from "next-auth/adapters";
import type { Database } from "../database/client";
type UserRow = { id: string; name: string | null; email: string; email_verified: Date | null; image: string | null };
const mapUser = (row: UserRow): AdapterUser => ({ id: row.id, name: row.name, email: row.email, emailVerified: row.email_verified, image: row.image });
export function createAdapter(getDb: () => Promise<Database>): Adapter {
  async function userQuery(sql: string, values: unknown[]) {
    const { rows } = await (await getDb()).query<UserRow>(sql, values);
    return rows[0] ? mapUser(rows[0]) : null;
  }
  return {
    async createUser(user: Omit<AdapterUser, "id">) {
      return (await userQuery("INSERT INTO users(id,name,email,email_verified,image) VALUES($1,$2,$3,$4,$5) RETURNING *",
        [randomUUID(), user.name, user.email, user.emailVerified, user.image]))!;
    },
    getUser: id => userQuery("SELECT * FROM users WHERE id=$1", [id]),
    getUserByEmail: email => userQuery("SELECT * FROM users WHERE email=$1", [email]),
    getUserByAccount: account => userQuery(`SELECT u.* FROM users u JOIN accounts a ON u.id=a.user_id
      WHERE a.provider=$1 AND a.provider_account_id=$2`, [account.provider, account.providerAccountId]),
    async updateUser(user) {
      const current = await userQuery("SELECT * FROM users WHERE id=$1", [user.id]);
      if (!current) throw new Error("Account no longer exists");
      return (await userQuery("UPDATE users SET name=$1,email=$2,email_verified=$3,image=$4 WHERE id=$5 RETURNING *",
        [user.name === undefined ? current.name : user.name, user.email ?? current.email,
          user.emailVerified === undefined ? current.emailVerified : user.emailVerified,
          user.image === undefined ? current.image : user.image, user.id]))!;
    },
    async deleteUser(id) { await (await getDb()).query("DELETE FROM users WHERE id=$1", [id]); },
    async linkAccount(account: AdapterAccount) {
      await (await getDb()).query("INSERT INTO accounts(user_id,type,provider,provider_account_id) VALUES($1,$2,$3,$4)",
        [account.userId, account.type, account.provider, account.providerAccountId]);
      return account;
    },
    async unlinkAccount(account: Pick<AdapterAccount, "provider" | "providerAccountId">) {
      await (await getDb()).query("DELETE FROM accounts WHERE provider=$1 AND provider_account_id=$2", [account.provider, account.providerAccountId]);
    },
    async createSession(session) {
      await (await getDb()).query("INSERT INTO sessions(session_token,user_id,expires) VALUES($1,$2,$3)",
        [session.sessionToken, session.userId, session.expires]);
      return session;
    },
    async getSessionAndUser(token) {
      const { rows } = await (await getDb()).query<UserRow & { session_token: string; expires: Date }>(
        `SELECT u.*,s.session_token,s.expires FROM users u JOIN sessions s ON s.user_id=u.id
         WHERE s.session_token=$1 AND s.expires > now()`, [token]);
      const row = rows[0]; if (!row) return null;
      return { user: mapUser(row), session: { sessionToken: row.session_token, userId: row.id, expires: new Date(row.expires) } };
    },
    async updateSession(session) {
      const { rows } = await (await getDb()).query<{ user_id: string; expires: Date }>(
        "UPDATE sessions SET expires=COALESCE($1,expires) WHERE session_token=$2 RETURNING user_id,expires", [session.expires, session.sessionToken]);
      return rows[0] ? { sessionToken: session.sessionToken, userId: rows[0].user_id, expires: new Date(rows[0].expires) } : null;
    },
    async deleteSession(token) { await (await getDb()).query("DELETE FROM sessions WHERE session_token=$1", [token]); },
  };
}
