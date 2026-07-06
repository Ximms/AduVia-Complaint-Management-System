const db = require("../config/db");


// ======================
// CREATE REPORT
// ======================
exports.createReport = (req, res) => {

  const { title, description, location, category_id } = req.body;
  const user_id = req.user.id;
  const image = req.file ? req.file.filename : null;

  db.query(
    `INSERT INTO public_reports
    (user_id, title, description, location, image, category_id, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [user_id, title, description, location, image, category_id || null, "pending"],
    (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal membuat laporan" });
      }
      res.json({ message: "Laporan berhasil dibuat" });
    }
  );

};


// ======================
// GET ALL REPORTS
// ======================
exports.getReports = (req, res) => {

  const { search, status } = req.query;

  let sql = `
    SELECT 
      pr.*,
      c.category_name
    FROM public_reports pr
    LEFT JOIN categories c ON pr.category_id = c.id
    WHERE 1=1
  `;

  let values = [];

  if (search) {
    sql += ` AND pr.title LIKE ?`;
    values.push(`%${search}%`);
  }

  if (status && status !== "all") {
    sql += ` AND pr.status = ?`;
    values.push(status);
  }

  sql += ` ORDER BY pr.id DESC`;

  db.query(sql, values, (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: "Gagal mengambil laporan" });
    }
    res.json(results);
  });

};


// ======================
// GET DETAIL REPORT
// ======================
exports.getDetailReport = (req, res) => {

  const { id } = req.params;

  db.query(
    `SELECT 
      pr.*,
      c.category_name
    FROM public_reports pr
    LEFT JOIN categories c ON pr.category_id = c.id
    WHERE pr.id = ?`,
    [id],
    (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal mengambil detail laporan" });
      }
      if (results.length === 0) {
        return res.status(404).json({ message: "Laporan tidak ditemukan" });
      }
      res.json(results[0]);
    }
  );

};


// ======================
// GET MY REPORTS
// ======================
exports.getMyReports = (req, res) => {

  const user_id = req.user.id;

  db.query(
    `SELECT 
      pr.*,
      c.category_name
    FROM public_reports pr
    LEFT JOIN categories c ON pr.category_id = c.id
    WHERE pr.user_id = ?
    ORDER BY pr.id DESC`,
    [user_id],
    (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal mengambil laporan saya" });
      }
      res.json(results);
    }
  );

};


// ======================
// DASHBOARD STATS
// ======================
exports.getDashboardStats = (req, res) => {

  db.query(
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'pending'  THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'process'  THEN 1 ELSE 0 END) AS process,
      SUM(CASE WHEN status = 'done'     THEN 1 ELSE 0 END) AS done,
      SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
    FROM public_reports`,
    (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal mengambil statistik" });
      }
      res.json(results[0]);
    }
  );

};


// ======================
// UPDATE STATUS (admin)
// ======================
exports.updateStatus = (req, res) => {

  const { id } = req.params;
  const { status, reject_reason } = req.body;

  const allowedStatus = ["pending", "process", "done", "rejected"];
  if (!status || !allowedStatus.includes(status)) {
    return res.status(400).json({ message: "Status tidak valid" });
  }

  if (status === "rejected" && !reject_reason?.trim()) {
    return res.status(400).json({ message: "Alasan penolakan wajib diisi" });
  }

  // Ambil data laporan dulu untuk notifikasi
  db.query(
    `SELECT user_id, title FROM public_reports WHERE id = ?`,
    [id],
    (err, reportResults) => {
      if (err || reportResults.length === 0) {
        return res.status(404).json({ message: "Laporan tidak ditemukan" });
      }

      const { user_id, title } = reportResults[0];

      db.query(
        `UPDATE public_reports SET status = ? WHERE id = ?`,
        [status, id],
        (err, results) => {
          if (err) {
            console.log(err);
            return res.status(500).json({ message: "Gagal update status" });
          }

          if (results.affectedRows === 0) {
            return res.status(404).json({ message: "Laporan tidak ditemukan" });
          }

          const statusLabel = {
            pending:  "Menunggu",
            process:  "Sedang Diproses",
            done:     "Selesai",
            rejected: "Ditolak",
          }[status];

          const message = status === "rejected"
            ? `Laporan "${title}" ditolak. Alasan: ${reject_reason}`
            : `Status laporan "${title}" diperbarui menjadi: ${statusLabel}`;

          // Buat notifikasi untuk pelapor
          db.query(
            `INSERT INTO notifications (user_id, report_id, message) VALUES (?, ?, ?)`,
            [user_id, id, message],
            (notifErr) => {
              if (notifErr) console.log("Gagal buat notifikasi:", notifErr);
            }
          );

          res.json({ message: "Status berhasil diupdate" });
        }
      );
    }
  );

};


// ======================
// UPDATE REPORT (owner)
// ======================
exports.updateReport = (req, res) => {

  const { id } = req.params;
  const { title, description, location, category_id } = req.body;
  const user_id = req.user.id;
  const newImage = req.file ? req.file.filename : null;

  let sql, values;

  if (newImage) {
    sql = `UPDATE public_reports SET title=?, description=?, location=?, category_id=?, image=?
           WHERE id=? AND user_id=?`;
    values = [title, description, location, category_id || null, newImage, id, user_id];
  } else {
    sql = `UPDATE public_reports SET title=?, description=?, location=?, category_id=?
           WHERE id=? AND user_id=?`;
    values = [title, description, location, category_id || null, id, user_id];
  }

  db.query(sql, values, (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: "Gagal mengupdate laporan" });
    }
    if (results.affectedRows === 0) {
      return res.status(403).json({ message: "Laporan tidak ditemukan atau bukan milik Anda" });
    }
    res.json({ message: "Laporan berhasil diupdate" });
  });

};


// ======================
// DELETE REPORT
// ======================
exports.deleteReport = (req, res) => {

  const { id } = req.params;
  const user_id = req.user.id;
  const isAdmin = req.user.role === "admin";

  const sql = isAdmin
    ? `DELETE FROM public_reports WHERE id = ?`
    : `DELETE FROM public_reports WHERE id = ? AND user_id = ?`;
  const values = isAdmin ? [id] : [id, user_id];

  db.query(sql, values, (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: "Gagal menghapus laporan" });
    }
    if (results.affectedRows === 0) {
      return res.status(403).json({ message: "Laporan tidak ditemukan atau bukan milik Anda" });
    }
    res.json({ message: "Laporan berhasil dihapus" });
  });

};