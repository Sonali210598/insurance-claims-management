
const express = require("express");
const router = express.Router();

const {
  getOrganizations,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  updateOrganizationStatus,
  getOrganizationStats,
} = require("../controller/organizationController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// Only authenticated Super Admin can manage organizations
router.use(protect);
router.use(authorize("SUPER_ADMIN"));

router.get("/", getOrganizations);
router.post("/", createOrganization);

router.get("/:id/stats", getOrganizationStats);
router.get("/:id", getOrganizationById);
router.put("/:id", updateOrganization);
router.patch("/:id/status", updateOrganizationStatus);

module.exports = router;
