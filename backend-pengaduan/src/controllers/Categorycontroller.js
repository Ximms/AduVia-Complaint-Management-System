const db = require("../config/db");


// ======================
// GET ALL CATEGORIES
// ======================
exports.getCategories = (req, res) => {

  const { search } = req.query;

  let sql = `
    SELECT 
      c.*,
      COUNT(pr.id) AS total_reports
    FROM categories c
    LEFT JOIN public_reports pr ON c.id = pr.category_id
    WHERE 1=1
  `;

  let values = [];

  if (search) {
    sql += ` AND c.category_name LIKE ?`;
    values.push(`%${search}%`);
  }

  sql += ` GROUP BY c.id ORDER BY c.id DESC`;

  db.query(sql, values, (err, results) => {

    if (err) {
      console.log(err);
      return res.status(500).json({ message: "Gagal mengambil kategori" });
    }

    res.json(results);

  });

};


// ======================
// GET DETAIL CATEGORY
// ======================
exports.getCategoryById = (req, res) => {

  const { id } = req.params;

  db.query(
    `
    SELECT 
      c.*,
      COUNT(pr.id) AS total_reports
    FROM categories c
    LEFT JOIN public_reports pr ON c.id = pr.category_id
    WHERE c.id = ?
    GROUP BY c.id
    `,
    [id],
    (err, results) => {

      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal mengambil detail kategori" });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: "Kategori tidak ditemukan" });
      }

      res.json(results[0]);

    }
  );

};


// ======================
// CREATE CATEGORY
// ======================
exports.createCategory = (req, res) => {

  const { category_name, description, icon } = req.body;

  if (!category_name) {
    return res.status(400).json({ message: "Nama kategori wajib diisi" });
  }

  db.query(
    `INSERT INTO categories (category_name, description, icon) VALUES (?, ?, ?)`,
    [category_name, description || null, icon || null],
    (err, results) => {

      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal membuat kategori" });
      }

      res.status(201).json({
        message: "Kategori berhasil dibuat",
        id: results.insertId,
      });

    }
  );

};


// ======================
// DELETE CATEGORY
// ======================
exports.deleteCategory = (req, res) => {

  const { id } = req.params;

  // Cek apakah kategori masih dipakai laporan
  db.query(
    `SELECT COUNT(*) AS total FROM public_reports WHERE category_id = ?`,
    [id],
    (err, results) => {

      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal memeriksa kategori" });
      }

      if (results[0].total > 0) {
        return res.status(400).json({
          message: `Kategori tidak dapat dihapus karena masih digunakan oleh ${results[0].total} laporan`,
        });
      }

      db.query(
        `DELETE FROM categories WHERE id = ?`,
        [id],
        (err2, results2) => {

          if (err2) {
            console.log(err2);
            return res.status(500).json({ message: "Gagal menghapus kategori" });
          }

          if (results2.affectedRows === 0) {
            return res.status(404).json({ message: "Kategori tidak ditemukan" });
          }

          res.json({ message: "Kategori berhasil dihapus" });

        }
      );

    }
  );

};


// ======================
// GET MOST ACTIVE CATEGORY
// ======================
exports.getMostActiveCategory = (req, res) => {

  db.query(
    `
    SELECT 
      c.category_name,
      COUNT(pr.id) AS total_reports
    FROM categories c
    LEFT JOIN public_reports pr ON c.id = pr.category_id
    GROUP BY c.id
    ORDER BY total_reports DESC
    LIMIT 1
    `,
    (err, results) => {

      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal mengambil kategori paling aktif" });
      }

      res.json(results[0] || { category_name: "-", total_reports: 0 });

    }
  );

};