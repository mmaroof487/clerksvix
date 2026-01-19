import { auth } from "@clerk/nextjs/server";
import { Pool } from "pg";

const pool = new Pool({
	connectionString: process.env.DATABASE_URL,
});

export default async function Dashboard() {
	const { userId } = await auth();
	if (!userId) return null;

	const { rows } = await pool.query(`SELECT * FROM users WHERE clerk_id = $1`, [userId]);

	if (rows.length === 0) {
		return (
			<div>
				<h1>Setting up your account…</h1>
				<p>Please refresh in a moment.</p>
			</div>
		);
	}

	const user = rows[0];

	return (
		<div>
			<h1>Welcome {user.first_name}</h1>
			<p>Email: {user.email}</p>
		</div>
	);
}
