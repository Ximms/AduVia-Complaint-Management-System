const jwt = require("jsonwebtoken");


// ======================
// AUTH MIDDLEWARE
// ======================
const authMiddleware = (
  req,
  res,
  next
) => {

  try {

    const authHeader =
      req.headers.authorization;

    // ======================
    // TOKEN TIDAK ADA
    // ======================
    if (!authHeader) {

      return res.status(401).json({
        message: "Token tidak ada",
      });

    }


    // ======================
    // AMBIL TOKEN
    // ======================
    const token =
      authHeader.split(" ")[1];


    // ======================
    // VERIFY TOKEN
    // ======================
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );


    // ======================
    // SIMPAN USER
    // ======================
    req.user = decoded;


    next();

  } catch (error) {

    console.log(error);

    return res.status(401).json({
      message: "Token tidak valid",
    });

  }
};


// ======================
// EXPORT
// ======================
module.exports = authMiddleware;