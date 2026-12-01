use crate::db::NewTransaction;

/// Validasi di batas kepercayaan: tidak ada nominal/database yang masuk tanpa lewat sini.
pub fn validate(t: &NewTransaction) -> Result<(), String> {
    if t.kind != "income" && t.kind != "expense" {
        return Err("tipe transaksi harus income atau expense".into());
    }
    if t.amount <= 0 {
        return Err("nominal harus lebih dari 0".into());
    }
    if t.amount > 1_000_000_000_000 {
        return Err("nominal terlalu besar".into());
    }
    if t.category.trim().is_empty() {
        return Err("kategori wajib diisi".into());
    }
    if !valid_date(&t.transaction_date) {
        return Err("tanggal harus format YYYY-MM-DD".into());
    }
    if let Some(n) = &t.note {
        if n.chars().count() > 280 {
            return Err("catatan maksimal 280 karakter".into());
        }
    }
    Ok(())
}

pub fn valid_month(m: &str) -> bool {
    m.len() == 7 && m.as_bytes()[4] == b'-' && m[..4].parse::<u16>().is_ok() && {
        let mm = &m[5..];
        mm.parse::<u8>().map(|v| (1..=12).contains(&v)).unwrap_or(false)
    }
}

fn valid_date(d: &str) -> bool {
    if d.len() != 10 {
        return false;
    }
    chrono::NaiveDate::parse_from_str(d, "%Y-%m-%d").is_ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tx(kind: &str, amount: i64, date: &str) -> NewTransaction {
        NewTransaction {
            kind: kind.into(),
            amount,
            category: "makan".into(),
            note: None,
            transaction_date: date.into(),
        }
    }

    #[test]
    fn rejects_bad_input() {
        assert!(validate(&tx("expense", 0, "2026-12-01")).is_err());
        assert!(validate(&tx("transfer", 1000, "2026-12-01")).is_err());
        assert!(validate(&tx("expense", 1000, "2026-13-01")).is_err());
        assert!(validate(&tx("expense", 1000, "1-12-2026")).is_err());
        assert!(validate(&tx("income", 1_000_000, "2026-12-01")).is_ok());
    }

    #[test]
    fn month_format() {
        assert!(valid_month("2026-12"));
        assert!(!valid_month("2026-13"));
        assert!(!valid_month("2026-1"));
        assert!(!valid_month("202612"));
    }
}
