const express = require("express");
const router = express.Router();
const {
  inviteUser,
  getCompanyUsers,
  getUserById,
  updateProfile,
  deactivateUser,
  activateUser,
  getAllUsers,
} = require("../controllers/userController");
const { protect, authorize } = require("../middleware/auth");

router.use(protect);

// Super admin: all users
router.get("/all", authorize("super_admin"), getAllUsers);

// Company admin: invite and manage
router.post("/invite", authorize("company_admin", "super_admin"), inviteUser);
router.get(
  "/company",
  authorize("company_admin", "super_admin"),
  getCompanyUsers
);
router.patch(
  "/:id/deactivate",
  authorize("company_admin", "super_admin"),
  deactivateUser
);
router.patch(
  "/:id/activate",
  authorize("company_admin", "super_admin"),
  activateUser
);

// Any authenticated user
router.get("/:id", getUserById);
router.patch("/:id/profile", updateProfile);

module.exports = router;
