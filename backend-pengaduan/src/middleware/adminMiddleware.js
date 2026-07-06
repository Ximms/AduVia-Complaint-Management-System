exports.isAdmin = (req, res, next) => {
  if (req.user.role !== "admin" && req.user.role !== "superadmin") {
    return res.status(403).json({
      message: "Akses ditolak, admin only",
    });
  }

  next();
};  