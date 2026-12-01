use std::sync::Mutex;

use rusqlite::Connection;
use tauri::State;

use crate::db::{self, Budget, NewTransaction, Transaction};
use crate::domain;

pub struct AppState(pub Mutex<Connection>);

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

#[tauri::command]
pub fn list_transactions(state: State<AppState>, month: Option<String>) -> Result<Vec<Transaction>, String> {
    let conn = state.0.lock().map_err(err)?;
    if let Some(m) = month.as_deref() {
        if !domain::valid_month(m) {
            return Err("bulan harus format YYYY-MM".into());
        }
    }
    db::list_transactions(&conn, month.as_deref()).map_err(err)
}

#[tauri::command]
pub fn add_transaction(state: State<AppState>, data: NewTransaction) -> Result<Transaction, String> {
    domain::validate(&data)?;
    let conn = state.0.lock().map_err(err)?;
    db::insert_transaction(&conn, &data).map_err(err)
}

#[tauri::command]
pub fn update_transaction(
    state: State<AppState>,
    id: String,
    data: NewTransaction,
) -> Result<bool, String> {
    domain::validate(&data)?;
    let conn = state.0.lock().map_err(err)?;
    db::update_transaction(&conn, &id, &data).map_err(err)
}

#[tauri::command]
pub fn delete_transaction(state: State<AppState>, id: String) -> Result<bool, String> {
    let conn = state.0.lock().map_err(err)?;
    db::delete_transaction(&conn, &id).map_err(err)
}

#[tauri::command]
pub fn list_budgets(state: State<AppState>, month: String) -> Result<Vec<Budget>, String> {
    if !domain::valid_month(&month) {
        return Err("bulan harus format YYYY-MM".into());
    }
    let conn = state.0.lock().map_err(err)?;
    db::list_budgets(&conn, &month).map_err(err)
}

#[tauri::command]
pub fn set_budget(state: State<AppState>, category: String, month: String, amount: i64) -> Result<(), String> {
    if !domain::valid_month(&month) {
        return Err("bulan harus format YYYY-MM".into());
    }
    if category.trim().is_empty() || amount < 0 {
        return Err("kategori wajib dan nominal tidak boleh negatif".into());
    }
    let conn = state.0.lock().map_err(err)?;
    db::upsert_budget(&conn, category.trim(), &month, amount).map_err(err)
}

#[tauri::command]
pub fn delete_budget(state: State<AppState>, id: String) -> Result<bool, String> {
    let conn = state.0.lock().map_err(err)?;
    db::delete_budget(&conn, &id).map_err(err)
}

#[tauri::command]
pub fn export_backup(state: State<AppState>) -> Result<String, String> {
    let conn = state.0.lock().map_err(err)?;
    let json = db::export_json(&conn).map_err(err)?;
    serde_json::to_string_pretty(&json).map_err(err)
}
