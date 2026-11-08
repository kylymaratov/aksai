use axum::{
    body::Body,
    extract::Query,
    http::{HeaderMap, HeaderValue, Request, StatusCode, header},
    response::IntoResponse,
};
use std::path::PathBuf;
use tower_http::services::ServeFile;
use validator::Validate;

use crate::api::query_dto::{StreamAudioQueryParams, StreamCanvasQueryParams, verify_signed_url};

fn get_cache_dir() -> PathBuf {
    let home_dir = std::env::var("HOME")
        .or_else(|_| std::env::var("USERPROFILE"))
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("."));
    home_dir.join(".cache/aksai")
}

pub async fn stream_audio(
    Query(params): Query<StreamAudioQueryParams>,
    req: Request<Body>,
) -> impl IntoResponse {
    if let Err(status) = verify_signed_url(&params) {
        let msg = match status {
            StatusCode::GONE => "Link has expired",
            StatusCode::BAD_REQUEST => "Invalid token format",
            StatusCode::UNAUTHORIZED => "Invalid link signature (Token invalid)",
            _ => "Internal server error during signature verification",
        };
        return (status, msg).into_response();
    }

    let file_path = get_cache_dir().join(&params.eid).join("audio.webm");

    if !file_path.exists() {
        return (
            StatusCode::NOT_FOUND,
            format!("File not found {} in cache", params.eid),
        )
            .into_response();
    }

    let service = ServeFile::new(&file_path);

    use tower_service::Service;

    let mut service = service;
    match service.call(req).await {
        Ok(response) => {
            let (mut parts, body) = response.into_parts();

            parts.headers.insert(
                axum::http::header::CONTENT_TYPE,
                axum::http::HeaderValue::from_static("audio/webm"),
            );

            axum::http::Response::from_parts(parts, body).into_response()
        }
        Err(err) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Error sending audio: {}", err),
        )
            .into_response(),
    }
}

pub async fn stream_canvas(
    Query(params): Query<StreamCanvasQueryParams>,
    req: Request<Body>,
) -> impl IntoResponse {
    if let Err(status) = verify_signed_url(&params) {
        let msg = match status {
            StatusCode::GONE => "Link has expired",
            StatusCode::BAD_REQUEST => "Invalid token format",
            StatusCode::UNAUTHORIZED => "Invalid link signature (Token invalid)",
            _ => "Internal server error during signature verification",
        };
        return (status, msg).into_response();
    }

    if let Err(err) = params.validate() {
        return (
            StatusCode::BAD_REQUEST,
            format!("Validation error: {}", err),
        )
            .into_response();
    }

    let file_path = get_cache_dir().join(&params.eid).join("canvas.webm");

    if !file_path.exists() {
        return (
            StatusCode::NOT_FOUND,
            format!("Canvas file not found for {} in cache", params.eid),
        )
            .into_response();
    }

    let service = ServeFile::new(&file_path);

    use tower_service::Service;

    let mut service = service;
    match service.call(req).await {
        Ok(response) => {
            let (mut parts, body) = response.into_parts();

            parts.headers.insert(
                axum::http::header::CONTENT_TYPE,
                axum::http::HeaderValue::from_static("video/webm"),
            );

            axum::http::Response::from_parts(parts, body).into_response()
        }
        Err(err) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Error sending canvas: {}", err),
        )
            .into_response(),
    }
}
