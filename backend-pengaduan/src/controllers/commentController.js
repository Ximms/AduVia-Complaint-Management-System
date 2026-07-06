const db = require("../config/db");


// ======================
// CREATE COMMENT
// ======================
exports.createComment = (
  req,
  res
) => {

  const {
    report_id,
    comment
  } = req.body;

  const user_id = req.user.id;

  db.query(
    `
    INSERT INTO comments
    (
      report_id,
      user_id,
      comment
    )

    VALUES (?, ?, ?)
    `,
    [
      report_id,
      user_id,
      comment
    ],
    (err, results) => {

      if (err) {

        console.log(err);

        return res.status(500).json({
          message:
            "Gagal membuat komentar",
        });

      }

      res.json({
        message:
          "Komentar berhasil dibuat",
      });

    }
  );
};


// ======================
// DELETE COMMENT
// ======================
exports.deleteComment = (
  req,
  res
) => {

  const { id } = req.params;
  const user_id = req.user.id;
  const role = req.user.role;

  db.query(
    `SELECT * FROM comments WHERE id = ?`,
    [id],
    (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal menghapus komentar" });
      }

      if (!results.length) {
        return res.status(404).json({ message: "Komentar tidak ditemukan" });
      }

      const comment = results[0];

      if (comment.user_id !== user_id && role !== "admin" && role !== "superadmin") {
        return res.status(403).json({ message: "Tidak berwenang menghapus komentar ini" });
      }

      db.query(
        `DELETE FROM comments WHERE id = ?`,
        [id],
        (deleteErr) => {
          if (deleteErr) {
            console.log(deleteErr);
            return res.status(500).json({ message: "Gagal menghapus komentar" });
          }

          res.json({ message: "Komentar berhasil dihapus" });
        }
      );
    }
  );
};


// ======================
// GET COMMENTS
// ======================
exports.getComments = (
  req,
  res
) => {

  const { report_id } =
    req.params;

  db.query(
    `
    SELECT

      comments.*,

      users.username,
      users.role

    FROM comments

    JOIN users
    ON comments.user_id =
    users.id

    WHERE report_id = ?

    ORDER BY comments.id DESC
    `,
    [report_id],
    (err, results) => {

      if (err) {

        console.log(err);

        return res.status(500).json({
          message:
            "Gagal mengambil komentar",
        });

      }

      res.json(results);

    }
  );
};