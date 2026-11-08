use sqlx::postgres::{PgPool, PgPoolOptions};
use std::time::Duration;

pub struct Database;

impl Database {
    pub async fn init() -> anyhow::Result<PgPool> {
        let database_url = std::env::var("DATABASE_URL").expect("DATABASE_URL not found in .env");

        let pool = PgPoolOptions::new()
            .max_connections(20)
            .min_connections(5)
            .acquire_timeout(Duration::from_secs(5))
            .idle_timeout(Duration::from_secs(600))
            .connect(&database_url)
            .await?;

        println!("Database successfilly connected");

        Ok(pool)
    }
}
