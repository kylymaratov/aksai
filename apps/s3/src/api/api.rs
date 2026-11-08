use crate::api::{state::AppState, stream_api};
use axum::{
    Router,
    http::{Method, StatusCode, header},
    response::IntoResponse,
    routing::get,
};
use sqlx::PgPool;
use std::sync::Arc;
use tokio::sync::Semaphore;
use tower_http::cors::CorsLayer;

const ALLOW_ORIGIN: &str = "http://localhost:3000";

pub fn create_api(db_pool: PgPool) -> Router {
    let semaphore = Arc::new(Semaphore::new(3));

    let state = AppState { db_pool, semaphore };

    let cors = CorsLayer::new()
        .allow_origin(ALLOW_ORIGIN.parse::<axum::http::HeaderValue>().unwrap())
        .allow_methods([Method::GET, Method::POST])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION])
        .expose_headers([
            header::CONTENT_LENGTH,
            header::CONTENT_TYPE,
            header::CONTENT_RANGE,
        ]);

    let api_routes = Router::new()
        .route("/track/listen", get(stream_api::stream_audio))
        .route("/canvas/play", get(stream_api::stream_canvas))
        .with_state(state);

    Router::new()
        .nest("/s3", api_routes)
        .fallback(fallback_api)
        .layer(cors)
}

async fn fallback_api() -> impl IntoResponse {
    (StatusCode::NOT_FOUND, "Route not found")
}
