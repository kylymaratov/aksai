use axum::http::StatusCode;
use chrono::Utc;
use hmac::{Hmac, KeyInit, Mac};
use regex::Regex;
use serde::Deserialize;
use sha2::Sha256;
use validator::Validate;

type HmacSha256 = Hmac<Sha256>;

lazy_static::lazy_static! {
    pub static ref YT_ID_REGEX: Regex = Regex::new(r"^[a-zA-Z0-9_-]{11}$").unwrap();

    pub static ref TRACK_SIGNED_SECRET: String = std::env::var("TRACK_SIGNED_SECRET")
        .unwrap_or_else(|_| "fallback_track_secret".to_string());

    pub static ref CANVAS_SIGNED_SECRET: String = std::env::var("CANVAS_SIGNED_SECRET")
        .or_else(|_| std::env::var("CANVAS_SIGED_SECRET"))
        .unwrap_or_else(|_| "fallback_canvas_secret".to_string());
}

fn get_yt_id_regex() -> &'static Regex {
    &YT_ID_REGEX
}

#[derive(Deserialize, Validate)]
pub struct StreamAudioQueryParams {
    #[validate(regex(path = "get_yt_id_regex()", message = "Incorrect track id"))]
    pub eid: String,
    pub token: String,
    pub expires: u64,
}

#[derive(Deserialize, Validate)]
pub struct StreamCanvasQueryParams {
    #[validate(regex(path = "get_yt_id_regex()", message = "Incorrect canvas id"))]
    pub eid: String,
    pub token: String,
    pub expires: u64,
}

pub trait Signable {
    fn string_to_verify(&self) -> String;
    fn expires(&self) -> u64;
    fn token(&self) -> &str;
    fn secret_key(&self) -> Vec<u8>;
}

impl Signable for StreamAudioQueryParams {
    fn string_to_verify(&self) -> String {
        format!("eid={}&expires={}", self.eid, self.expires)
    }
    fn expires(&self) -> u64 {
        self.expires
    }
    fn token(&self) -> &str {
        &self.token
    }
    fn secret_key(&self) -> Vec<u8> {
        TRACK_SIGNED_SECRET.clone().into_bytes()
    }
}

impl Signable for StreamCanvasQueryParams {
    fn string_to_verify(&self) -> String {
        format!("eid={}&expires={}", self.eid, self.expires)
    }
    fn expires(&self) -> u64 {
        self.expires
    }
    fn token(&self) -> &str {
        &self.token
    }
    fn secret_key(&self) -> Vec<u8> {
        CANVAS_SIGNED_SECRET.clone().into_bytes()
    }
}

pub fn verify_signed_url<T: Signable>(params: &T) -> Result<(), StatusCode> {
    let current_timestamp = Utc::now().timestamp() as u64;
    if current_timestamp > params.expires() {
        return Err(StatusCode::GONE);
    }

    let string_to_verify = params.string_to_verify();
    let secret = params.secret_key();

    let mut mac =
        HmacSha256::new_from_slice(&secret).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    mac.update(string_to_verify.as_bytes());

    let client_signature_bytes =
        hex::decode(params.token()).map_err(|_| StatusCode::BAD_REQUEST)?;

    mac.verify_slice(&client_signature_bytes)
        .map_err(|_| StatusCode::UNAUTHORIZED)?;

    Ok(())
}
