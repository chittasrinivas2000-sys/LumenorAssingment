const User = require("../models/User");
const Company = require("../models/Company");

const getDashboardStats = async (req, res) => {
  try {
    const { role, company } = req.user;

    let totalUsers = 0;
    let activeUsers = 0;
    let inactiveUsers = 0;
    let totalCompanies = 0;
    let recentLogins = [];

    if (role === "super_admin") {
      [totalUsers, activeUsers, inactiveUsers, totalCompanies] =
        await Promise.all([
          User.countDocuments(),
          User.countDocuments({ isActive: true }),
          User.countDocuments({ isActive: false }),
          Company.countDocuments(),
        ]);

      recentLogins = await User.find({ lastLogin: { $ne: null } })
        .sort({ lastLogin: -1 })
        .limit(5)
        .select("name email lastLogin role")
        .populate("company", "name");
    } else if (role === "company_admin") {
      const companyId = company._id || company;
      [totalUsers, activeUsers, inactiveUsers] = await Promise.all([
        User.countDocuments({ company: companyId }),
        User.countDocuments({ company: companyId, isActive: true }),
        User.countDocuments({ company: companyId, isActive: false }),
      ]);

      recentLogins = await User.find({
        company: companyId,
        lastLogin: { $ne: null },
      })
        .sort({ lastLogin: -1 })
        .limit(5)
        .select("name email lastLogin role");
    } else {
      // Employee: only their own data
      const user = await User.findById(req.user._id).select(
        "name email lastLogin role profilePicture"
      );
      return res.json({
        totalUsers: 1,
        activeUsers: 1,
        inactiveUsers: 0,
        recentLogins: [user],
      });
    }

    res.json({
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalCompanies,
      recentLogins,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getDashboardStats };
