mod api;
mod database;
mod worker;
mod ytwrapper;

use dotenvy::dotenv;
use std::{env, net::SocketAddr};

use crate::worker::worker::BackgroundWorker;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    dotenv().ok();

    let port = env::var("PORT")
        .unwrap_or_else(|_| "3000".to_string())
        .parse::<u16>()
        .expect("PORT must be a number");

    let db_pool = database::Database::init().await?;

    let background_worker = BackgroundWorker::new(db_pool.clone(), 5);
    background_worker.start();
    println!("Background Queue Poller & Cleanup Worker started successfully.");

    let api = api::create_api(db_pool);

    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    println!("S3 api running on http://{}", addr);

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, api).await?;

    Ok(())
}
