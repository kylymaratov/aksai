use sqlx::PgPool;
use std::sync::Arc;
use tokio::sync::Semaphore;

#[derive(Clone)]
pub struct AppState {
    pub db_pool: PgPool,
    pub semaphore: Arc<Semaphore>,
}
