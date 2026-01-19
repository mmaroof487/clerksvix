use axum::{
    body::Bytes,
    http::{HeaderMap, StatusCode},
    routing::post,
    Router,
};
use serde::Deserialize;
use sqlx::{Pool, Postgres};
use svix::webhooks::Webhook;
use dotenvy::dotenv;
use std::env;

#[derive(Deserialize)]
struct ClerkEvent {
    r#type: String,
    data: ClerkUser,
}

#[derive(Deserialize)]
struct ClerkUser {
    id: String,
    email_addresses: Option<Vec<Email>>,
    first_name: Option<String>,
    last_name: Option<String>,
}

#[derive(Deserialize)]
struct Email {
    email_address: String,
}

#[tokio::main]
async fn main() {
    dotenv().ok();

    let db = Pool::<Postgres>::connect(
        &env::var("DATABASE_URL").unwrap()
    )
    .await
    .unwrap();

    let app = Router::new()
        .route("/api/webhooks/clerk", post({
            let db = db.clone();
            move |headers, body| webhook_handler(headers, body, db)
        }));

    axum::Server::bind(&"0.0.0.0:3001".parse().unwrap())
        .serve(app.into_make_service())
        .await
        .unwrap();
}
