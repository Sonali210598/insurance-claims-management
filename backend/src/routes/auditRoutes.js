
const express = require("express");
const router = express.Router();

const {
  getAuditLogs,
  getClaimAuditLogs,
} = require("../controller/auditController");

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
    "REVIEWER"
  )
);

router.get("/", getAuditLogs);
router.get("/claim/:claimId", getClaimAuditLogs);

module.exports = router;
