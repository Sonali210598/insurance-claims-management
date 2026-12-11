
const express = require("express");
const router = express.Router();

const {
  getOverview,
  getClaimTrends,
  getProductStatistics,
  getClaimDeadlines,
  getClaimsReport,
} = require("../controller/dashboardController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { attachTenant } = require("../middleware/tenantMiddleware");

router.use(protect);
router.use(attachTenant);

router.use(
  authorize(
    "SUPER_ADMIN",
    "ORGANIZATION_ADMIN",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "CUSTOMER"
  )
);

router.get("/overview", getOverview);
router.get("/trends", getClaimTrends);
router.get("/products", getProductStatistics);
router.get("/deadlines", getClaimDeadlines);
router.get("/claims", getClaimsReport);

module.exports = router;
