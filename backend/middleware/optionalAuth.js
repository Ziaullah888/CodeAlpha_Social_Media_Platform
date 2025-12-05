const jwt = require("jsonwebtoken");

/**
 * Attach req.viewerId if a valid bearer token is provided.
 * Does not block the request when the token is missing or invalid.
 */
module.exports = (req, res, next) => {
  if (req.user?.id) {
    req.viewerId = req.user.id;
    return next();
  }

  const token = req.header("Authorization")?.replace("Bearer ", "");
  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.viewerId = decoded.id;
  } catch (err) {
    req.viewerId = undefined;
  }

  next();
};

