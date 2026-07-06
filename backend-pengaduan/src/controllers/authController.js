const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// ======================
// REGISTER
// ======================
exports.register = async (req, res) => {
  try {
    const { username, password, role, nik, email, no_telepon } = req.body;

    if (!username || !password || !nik || !email || !no_telepon) {
      return res.status(400).json({
        message: "Semua field wajib diisi (username, password, NIK, email, no telepon)",
      });
    }

    if (!/^\d{16}$/.test(nik)) {
      return res.status(400).json({ message: "NIK harus 16 digit angka" });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Format email tidak valid" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password minimal 6 karakter" });
    }

    if (!/^\d{10,15}$/.test(no_telepon)) {
      return res.status(400).json({ message: "No telepon tidak valid (10-15 digit angka)" });
    }

    db.query(
      `SELECT * FROM users WHERE username = ? OR nik = ? OR email = ?`,
      [username, nik, email],
      async (err, results) => {
        if (err) {
          console.log(err);
          return res.status(500).json({ message: "Server error" });
        }

        if (results.length > 0) {
          const existing = results[0];
          if (existing.username === username)
            return res.status(400).json({ message: "Username sudah digunakan" });
          if (existing.nik === nik)
            return res.status(400).json({ message: "NIK sudah terdaftar" });
          if (existing.email === email)
            return res.status(400).json({ message: "Email sudah digunakan" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        db.query(
          `INSERT INTO users (username, nik, email, no_telepon, password, role)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [username, nik, email, no_telepon, hashedPassword, role || "user"],
          (err) => {
            if (err) {
              console.log(err);
              return res.status(500).json({ message: "Gagal register" });
            }
            res.json({ message: "Register berhasil" });
          }
        );
      }
    );
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
};

// ======================
// LOGIN
// ======================
exports.login = (req, res) => {
  const { email, username, password } = req.body;
  const identifier = email || username;

  if (!identifier || !password) {
    return res.status(400).json({ message: "Email/Username dan password wajib diisi" });
  }

  db.query(
    `SELECT * FROM users WHERE email = ? OR username = ?`,
    [identifier, identifier],
    async (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Server error" });
      }

      if (results.length === 0) {
        return res.status(400).json({ message: "Email atau username tidak ditemukan" });
      }

      const user = results[0];

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: "Password salah" });
      }

      const token = jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );

      res.json({
        message: "Login berhasil",
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          nik: user.nik,
          no_telepon: user.no_telepon,
          role: user.role,
        },
      });
    }
  );
};

// ======================
// GET PROFILE
// ======================
exports.getProfile = (req, res) => {
  const user_id = req.user.id;

  db.query(
    `SELECT
      u.id,
      u.username,
      u.nik,
      u.email,
      u.no_telepon,
      u.role,
      u.created_at,
      COUNT(pr.id) AS total_reports,
      SUM(CASE WHEN pr.status = 'done' THEN 1 ELSE 0 END) AS done_reports
    FROM users u
    LEFT JOIN public_reports pr ON pr.user_id = u.id
    WHERE u.id = ?
    GROUP BY u.id`,
    [user_id],
    (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Server error" });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: "User tidak ditemukan" });
      }

      const profile = results[0];
      profile.total_reports = profile.total_reports || 0;
      profile.done_reports = profile.done_reports || 0;

      res.json(profile);
    }
  );
};

// ======================
// UPDATE PROFILE
// ======================
exports.updateProfile = async (req, res) => {
  const user_id = req.user.id;
  const { username, email, no_telepon } = req.body;

  if (!username || !email || !no_telepon) {
    return res.status(400).json({ message: "Username, email, dan no telepon wajib diisi" });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Format email tidak valid" });
  }

  if (!/^\d{10,15}$/.test(no_telepon)) {
    return res.status(400).json({ message: "No telepon tidak valid (10-15 digit angka)" });
  }

  db.query(
    `SELECT * FROM users WHERE (username = ? OR email = ?) AND id != ?`,
    [username, email, user_id],
    async (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Server error" });
      }

      if (results.length > 0) {
        const existing = results[0];
        if (existing.username === username)
          return res.status(400).json({ message: "Username sudah digunakan" });
        if (existing.email === email)
          return res.status(400).json({ message: "Email sudah digunakan" });
      }

      db.query(
        `UPDATE users SET username = ?, email = ?, no_telepon = ? WHERE id = ?`,
        [username, email, no_telepon, user_id],
        (err) => {
          if (err) {
            console.log(err);
            return res.status(500).json({ message: "Gagal update profil" });
          }

          res.json({ message: "Profil berhasil diperbarui" });
        }
      );
    }
  );
};

// ======================
// UPDATE PASSWORD
// ======================
exports.updatePassword = async (req, res) => {
  const user_id = req.user.id;
  const { current_password, new_password } = req.body;

  if (!current_password || !new_password) {
    return res.status(400).json({ message: "Password lama dan baru wajib diisi" });
  }

  if (new_password.length < 6) {
    return res.status(400).json({ message: "Password baru minimal 6 karakter" });
  }

  db.query(
    `SELECT * FROM users WHERE id = ?`,
    [user_id],
    async (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Server error" });
      }

      const user = results[0];
      const isMatch = await bcrypt.compare(current_password, user.password);

      if (!isMatch) {
        return res.status(400).json({ message: "Password lama salah" });
      }

      const hashedPassword = await bcrypt.hash(new_password, 10);

      db.query(
        `UPDATE users SET password = ? WHERE id = ?`,
        [hashedPassword, user_id],
        (err) => {
          if (err) {
            console.log(err);
            return res.status(500).json({ message: "Gagal update password" });
          }

          res.json({ message: "Password berhasil diperbarui" });
        }
      );
    }
  );
};

// ======================
// DELETE ACCOUNT
// ======================
exports.deleteAccount = (req, res) => {
  const user_id = req.user.id;

  db.query(
    `DELETE FROM users WHERE id = ?`,
    [user_id],
    (err) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal menghapus akun" });
      }

      res.json({ message: "Akun berhasil dihapus" });
    }
  );
};


// ======================
// GET ALL USERS (superadmin)
// ======================
exports.getAllUsers = (req, res) => {
  const { search } = req.query;

  let sql = `SELECT id, username, nik, email, no_telepon, role, created_at FROM users WHERE 1=1`;
  let values = [];

  if (search) {
    sql += ` AND (username LIKE ? OR email LIKE ? OR nik LIKE ?)`;
    values.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  sql += ` ORDER BY id DESC`;

  db.query(sql, values, (err, results) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: "Gagal mengambil data user" });
    }

    res.json(results);
  });
};


// ======================
// UPDATE ROLE USER (superadmin)
// ======================
exports.updateUserRole = (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!role || !["user", "admin"].includes(role)) {
    return res.status(400).json({ message: "Role tidak valid, gunakan 'user' atau 'admin'" });
  }

  // Tidak boleh ubah role diri sendiri
  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ message: "Tidak dapat mengubah role akun sendiri" });
  }

  db.query(
    `UPDATE users SET role = ? WHERE id = ?`,
    [role, id],
    (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal mengubah role user" });
      }

      if (results.affectedRows === 0) {
        return res.status(404).json({ message: "User tidak ditemukan" });
      }

      res.json({ message: `Role berhasil diubah menjadi ${role}` });
    }
  );
};


// ======================
// DELETE USER (superadmin)
// ======================
exports.deleteUser = (req, res) => {
  const { id } = req.params;

  // Tidak boleh hapus diri sendiri
  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ message: "Tidak dapat menghapus akun sendiri" });
  }

  db.query(
    `DELETE FROM users WHERE id = ?`,
    [id],
    (err, results) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "Gagal menghapus user" });
      }

      if (results.affectedRows === 0) {
        return res.status(404).json({ message: "User tidak ditemukan" });
      }

      res.json({ message: "User berhasil dihapus" });
    }
  );
};