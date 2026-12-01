use rusqlite::{params, Connection, Result as SqlResult};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Transaction {
    pub id: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub amount: i64,
    pub category: String,
    pub note: Option<String>,
    pub transaction_date: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewTransaction {
    #[serde(rename = "type")]
    pub kind: String,
    pub amount: i64,
    pub category: String,
    pub note: Option<String>,
    pub transaction_date: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Budget {
    pub id: String,
    pub category: String,
    pub month: String,
    pub amount: i64,
}

pub fn open(path: &std::path::Path) -> SqlResult<Connection> {
    let conn = Connection::open(path)?;
    conn.pragma_update(None, "journal_mode", "WAL")?;
    conn.pragma_update(None, "synchronous", "NORMAL")?;
    migrate(&conn)?;
    Ok(conn)
}

pub fn migrate(conn: &Connection) -> SqlResult<()> {
    conn.execute_batch(
        r#"
CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('income','expense')),
  amount INTEGER NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL,
  note TEXT,
  transaction_date TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_tx_month ON transactions(substr(transaction_date,1,7));
CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  month TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  UNIQUE (category, month)
);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
"#,
    )
}

fn tx_from_row(r: &rusqlite::Row) -> SqlResult<Transaction> {
    Ok(Transaction {
        id: r.get(0)?,
        kind: r.get(1)?,
        amount: r.get(2)?,
        category: r.get(3)?,
        note: r.get(4)?,
        transaction_date: r.get(5)?,
        created_at: r.get(6)?,
    })
}

const TX_COLS: &str = "id,type,amount,category,note,transaction_date,created_at";

pub fn list_transactions(conn: &Connection, month: Option<&str>) -> SqlResult<Vec<Transaction>> {
    let order = "ORDER BY transaction_date DESC, created_at DESC";
    match month {
        Some(m) => {
            let sql = format!(
                "SELECT {TX_COLS} FROM transactions WHERE substr(transaction_date,1,7)=?1 {order}"
            );
            let mut st = conn.prepare(&sql)?;
            let rows = st.query_map([m], tx_from_row)?;
            rows.collect()
        }
        None => {
            let sql = format!("SELECT {TX_COLS} FROM transactions {order}");
            let mut st = conn.prepare(&sql)?;
            let rows = st.query_map([], tx_from_row)?;
            rows.collect()
        }
    }
}

pub fn insert_transaction(conn: &Connection, t: &NewTransaction) -> SqlResult<Transaction> {
    let rec = Transaction {
        id: uuid::Uuid::new_v4().to_string(),
        kind: t.kind.clone(),
        amount: t.amount,
        category: t.category.clone(),
        note: t.note.clone().filter(|n| !n.trim().is_empty()),
        transaction_date: t.transaction_date.clone(),
        created_at: chrono::Utc::now().to_rfc3339(),
    };
    conn.execute(
        "INSERT INTO transactions (id,type,amount,category,note,transaction_date,created_at)
         VALUES (?1,?2,?3,?4,?5,?6,?7)",
        params![
            rec.id,
            rec.kind,
            rec.amount,
            rec.category,
            rec.note,
            rec.transaction_date,
            rec.created_at
        ],
    )?;
    Ok(rec)
}

pub fn update_transaction(conn: &Connection, id: &str, t: &NewTransaction) -> SqlResult<bool> {
    let n = conn.execute(
        "UPDATE transactions SET type=?2, amount=?3, category=?4, note=?5, transaction_date=?6
         WHERE id=?1",
        params![
            id,
            t.kind,
            t.amount,
            t.category,
            t.note.clone().filter(|n| !n.trim().is_empty()),
            t.transaction_date
        ],
    )?;
    Ok(n > 0)
}

pub fn delete_transaction(conn: &Connection, id: &str) -> SqlResult<bool> {
    let n = conn.execute("DELETE FROM transactions WHERE id=?1", [id])?;
    Ok(n > 0)
}

pub fn list_budgets(conn: &Connection, month: &str) -> SqlResult<Vec<Budget>> {
    let mut st = conn.prepare(
        "SELECT id,category,month,amount FROM budgets WHERE month=?1 ORDER BY category",
    )?;
    let rows = st.query_map([month], |r| {
        Ok(Budget {
            id: r.get(0)?,
            category: r.get(1)?,
            month: r.get(2)?,
            amount: r.get(3)?,
        })
    })?;
    rows.collect()
}

pub fn upsert_budget(conn: &Connection, category: &str, month: &str, amount: i64) -> SqlResult<()> {
    conn.execute(
        "INSERT INTO budgets (id,category,month,amount) VALUES (?1,?2,?3,?4)
         ON CONFLICT(category,month) DO UPDATE SET amount=excluded.amount",
        params![uuid::Uuid::new_v4().to_string(), category, month, amount],
    )?;
    Ok(())
}

pub fn delete_budget(conn: &Connection, id: &str) -> SqlResult<bool> {
    let n = conn.execute("DELETE FROM budgets WHERE id=?1", [id])?;
    Ok(n > 0)
}

pub fn export_json(conn: &Connection) -> SqlResult<serde_json::Value> {
    Ok(serde_json::json!({
        "app": "celengin",
        "version": 1,
        "transactions": list_transactions(conn, None)?,
        "budgets": {
            "all": list_all_budgets(conn)?
        }
    }))
}

pub fn list_all_budgets(conn: &Connection) -> SqlResult<Vec<Budget>> {
    let mut st = conn.prepare("SELECT id,category,month,amount FROM budgets ORDER BY month,category")?;
    let rows = st.query_map([], |r| {
        Ok(Budget {
            id: r.get(0)?,
            category: r.get(1)?,
            month: r.get(2)?,
            amount: r.get(3)?,
        })
    })?;
    rows.collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mem() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        migrate(&c).unwrap();
        c
    }

    fn sample(amount: i64) -> NewTransaction {
        NewTransaction {
            kind: "expense".into(),
            amount,
            category: "makan".into(),
            note: Some("kopi".into()),
            transaction_date: "2026-12-01".into(),
        }
    }

    #[test]
    fn crud_roundtrip_and_month_filter() {
        let c = mem();
        let t = insert_transaction(&c, &sample(15000)).unwrap();
        assert_eq!(t.amount, 15000);

        let des = insert_transaction(
            &c,
            &NewTransaction {
                transaction_date: "2026-11-20".into(),
                ..sample(5000)
            },
        )
        .unwrap();

        assert_eq!(list_transactions(&c, Some("2026-12")).unwrap().len(), 1);
        assert_eq!(list_transactions(&c, None).unwrap().len(), 2);

        let upd = NewTransaction {
            amount: 20000,
            ..sample(15000)
        };
        assert!(update_transaction(&c, &t.id, &upd).unwrap());
        assert_eq!(list_transactions(&c, Some("2026-12")).unwrap()[0].amount, 20000);

        assert!(delete_transaction(&c, &des.id).unwrap());
        assert_eq!(list_transactions(&c, None).unwrap().len(), 1);
    }

    #[test]
    fn budget_upsert_keeps_single_row() {
        let c = mem();
        upsert_budget(&c, "makan", "2026-12", 500000).unwrap();
        upsert_budget(&c, "makan", "2026-12", 750000).unwrap();
        let b = list_budgets(&c, "2026-12").unwrap();
        assert_eq!(b.len(), 1);
        assert_eq!(b[0].amount, 750000);
        assert!(delete_budget(&c, &b[0].id).unwrap());
        assert!(list_budgets(&c, "2026-12").unwrap().is_empty());
    }
}