const Company = require("../models/Company");
const User = require("../models/User");

const createCompany = async (req, res) => {
  try {
    const { name, adminEmail, plan } = req.body;
    const company = await Company.create({ name, adminEmail, plan });
    res.status(201).json(company);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getCompanies = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || "";

    const query = search
      ? { name: { $regex: search, $options: "i" } }
      : {};

    const [companies, total] = await Promise.all([
      Company.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Company.countDocuments(query),
    ]);

    // Attach user counts
    const companiesWithCounts = await Promise.all(
      companies.map(async (company) => {
        const count = await User.countDocuments({ company: company._id });
        return { ...company.toObject(), userCount: count };
      })
    );

    res.json({
      companies: companiesWithCounts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getCompanyById = async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ message: "Company not found" });
    res.json(company);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deactivateCompany = async (req, res) => {
  try {
    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!company) return res.status(404).json({ message: "Company not found" });
    res.json({ message: "Company deactivated", company });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const activateCompany = async (req, res) => {
  try {
    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true }
    );
    if (!company) return res.status(404).json({ message: "Company not found" });
    res.json({ message: "Company activated", company });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createCompany,
  getCompanies,
  getCompanyById,
  deactivateCompany,
  activateCompany,
};
