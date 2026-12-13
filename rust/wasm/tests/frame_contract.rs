//! Test-only WASM exports for frame-contract.mjs. Never linked into the editor.
#![cfg(target_arch = "wasm32")]

use compositor::{FrameDescriptor, FrameItemDescriptor};
use serde::Serialize;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn round_trip_frame(input: JsValue) -> Result<JsValue, JsValue> {
    let frame: FrameDescriptor = serde_wasm_bindgen::from_value(input)?;
    // Use plain objects for uniform maps and null for absent masks.
    Ok(frame.serialize(&serde_wasm_bindgen::Serializer::json_compatible())?)
}

#[wasm_bindgen]
pub fn serialize_scene_effect() -> Result<JsValue, JsValue> {
    // Exercise serialization independently of the input property name.
    let item = FrameItemDescriptor::SceneEffect {
        effect_pass_groups: Vec::new(),
    };
    Ok(serde_wasm_bindgen::to_value(&item)?)
}
