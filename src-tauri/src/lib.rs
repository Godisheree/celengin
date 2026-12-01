mod commands;
mod db;
mod domain;

use std::sync::Mutex;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let path = dir.join("celengin.db");
            let conn = db::open(&path)?;
            app.manage(commands::AppState(Mutex::new(conn)));
            println!("database: {}", path.display());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_transactions,
            commands::add_transaction,
            commands::update_transaction,
            commands::delete_transaction,
            commands::list_budgets,
            commands::set_budget,
            commands::delete_budget,
            commands::export_backup,
        ])
        .run(tauri::generate_context!())
        .expect("gagal menjalankan Celengin");
}
