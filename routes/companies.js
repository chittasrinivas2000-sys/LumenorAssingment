const express = require("express");
const router = express.Router();
const {
  createCompany,
  getCompanies,
  getCompanyById,
  deactivateCompany,
  activateCompany,
} = require("../controllers/companyController");
const { protect, authorize } = require("../middleware/auth");

router.use(protect);
router.use(authorize("super_admin"));

router.post("/", createCompany);
router.get("/", getCompanies);
router.get("/:id", getCompanyById);
router.patch("/:id/deactivate", deactivateCompany);
router.patch("/:id/activate", activateCompany);

module.exports = router;
