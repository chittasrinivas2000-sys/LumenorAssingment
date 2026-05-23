const User = require("../models/User");
const bcrypt = require("bcryptjs");

const inviteUser = async (req, res) => {
  try {
    const { email, name, role } = req.body;
    const companyAdmin = req.user;

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "Email already exists" });

    const allowedRoles = ["employee", "company_admin"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const tempPassword = Math.random().toString(36).slice(-8) + "A1!";
    const user = await User.create({
      name: name || email.split("@")[0],
      email,
      password: tempPassword,
      role,
      company: companyAdmin.company._id || companyAdmin.company,
    });

    await User.findByIdAndUpdate(user.company, {
      $inc: { userCount: 1 },
    });

    res.status(201).json({
      message: "User invited successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
      tempPassword,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getCompanyUsers = async (req, res) => {
  try {
    const companyId =
      req.user.role === "super_admin"
        ? req.query.companyId
        : req.user.company._id || req.user.company;

    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || "";
    const roleFilter = req.query.role || "";
    const statusFilter = req.query.status || "";

    const query = { company: companyId };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }
    if (roleFilter) query.role = roleFilter;
    if (statusFilter === "active") query.isActive = true;
    if (statusFilter === "inactive") query.isActive = false;

    const [users, total] = await Promise.all([
      User.find(query)
        .select("-password -refreshToken")
        .populate("company", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
    ]);

    res.json({
      users,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password -refreshToken")
      .populate("company", "name");
    if (!user) return res.status(404).json({ message: "User not found" });

    // Employees can only see their own profile
    if (
      req.user.role === "employee" &&
      req.user._id.toString() !== req.params.id
    ) {
      return res.status(403).json({ message: "Forbidden" });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, profilePicture } = req.body;
    const userId = req.params.id;

    if (
      req.user.role === "employee" &&
      req.user._id.toString() !== userId
    ) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { name, profilePicture },
      { new: true, select: "-password -refreshToken" }
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deactivateUser = async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: "User not found" });

    if (req.user.role === "company_admin") {
      const userCompanyId = req.user.company._id?.toString() || req.user.company?.toString();
      const targetCompanyId = target.company?.toString();
      if (userCompanyId !== targetCompanyId) {
        return res.status(403).json({ message: "Forbidden" });
      }
    }

    target.isActive = false;
    target.refreshToken = null;
    await target.save();

    res.json({ message: "User deactivated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const activateUser = async (req, res) => {
  try {
    const target = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true }
    );
    if (!target) return res.status(404).json({ message: "User not found" });
    res.json({ message: "User activated", user: target });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    const search = req.query.search || "";
    const roleFilter = req.query.role || "";
    const statusFilter = req.query.status || "";

    const query = {};

    // Search
    if (search) {
      query.$or = [
        {
          name: {
            $regex: search,
            $options: "i",
          },
        },
        {
          email: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    // Role filter
    if (roleFilter) {
      query.role = roleFilter;
    }

    // Status filter
    if (statusFilter === "active") {
      query.isActive = true;
    }

    if (statusFilter === "inactive") {
      query.isActive = false;
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select("-password -refreshToken")
        .populate("company", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      User.countDocuments(query),
    ]);

    res.json({
      users,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};
module.exports = {
  inviteUser,
  getCompanyUsers,
  getUserById,
  updateProfile,
  deactivateUser,
  activateUser,
  getAllUsers,
};
