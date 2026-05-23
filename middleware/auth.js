const { verifyAccessToken } = require("../utils/jwt");
const User = require("../models/User");
const Company = require("../models/Company");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = verifyAccessToken(token);

    const user = await User.findById(decoded.id).populate("company");
    if (!user) return res.status(401).json({ message: "User not found" });
    if (!user.isActive)
      return res.status(401).json({ message: "Account deactivated" });

    // Check if user's company is still active
    if (user.company && !user.company.isActive) {
      return res
        .status(401)
        .json({ message: "Your company account has been deactivated" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Forbidden: insufficient permissions" });
    }
    next();
  };
};

module.exports = { protect, authorize };
