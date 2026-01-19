import { Webhook } from "svix";
import { WebhookEvent } from "@clerk/nextjs/server";
import { Pool } from "pg";

const pool = new Pool({
	connectionString: process.env.DATABASE_URL,
});

export async function POST(req: Request) {
	const payload = await req.text();

	const headers = {
		"svix-id": req.headers.get("svix-id")!,
		"svix-timestamp": req.headers.get("svix-timestamp")!,
		"svix-signature": req.headers.get("svix-signature")!,
	};

	const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!);

	let event;
	try {
		event = wh.verify(payload, headers);
	} catch {
		return new Response("Invalid signature", { status: 400 });
	}

	// Replay protection
	const timestamp = Number(headers["svix-timestamp"]);
	if (Date.now() / 1000 - timestamp > 300) {
		return new Response("Expired event", { status: 400 });
	}

	const evt = event as WebhookEvent;
	const { type, data } = evt;
	const eventId = headers["svix-id"];

	// Idempotency
	const res = await pool.query(
		`INSERT INTO webhook_events (event_id)
     VALUES ($1) ON CONFLICT DO NOTHING`,
		[eventId]
	);

	if (res.rowCount === 0) {
		return new Response("Duplicate event", { status: 200 });
	}

	if (type === "user.created" || type === "user.updated") {
		await pool.query(
			`
      INSERT INTO users (clerk_id, email, first_name, last_name, image_url)
      VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT (clerk_id)
      DO UPDATE SET
        email = EXCLUDED.email,
        first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        image_url = EXCLUDED.image_url,
        updated_at = NOW()
      `,
			[data.id, data.email_addresses?.[0]?.email_address, data.first_name, data.last_name, data.image_url]
		);
	}

	if (type === "user.deleted") {
		await pool.query(`DELETE FROM users WHERE clerk_id = $1`, [data.id]);
	}

	return new Response("OK");
}
