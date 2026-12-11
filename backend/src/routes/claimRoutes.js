
const express = require("express");
const router = express.Router();

const {
  saveClaimDraft,
  createClaim,
  getClaims,
  getClaimById,
  submitClaim,
  performClaimAction,
  respondToInfoRequest,
} = require("../controller/claimController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { attachTenant } = require("../middleware/tenantMiddleware");

router.use(protect);
router.use(attachTenant);

// Customer claim creation and submission
router.patch(
  "/:id/draft",
  authorize("CUSTOMER"),
  saveClaimDraft
);
router.post(
  "/",
  authorize("CUSTOMER"),
  createClaim
);

router.post(
  "/:id/submit",
  authorize("CUSTOMER"),
  submitClaim
);

router.post(
  "/:id/respond-info",
  authorize("CUSTOMER"),
  respondToInfoRequest
);

// Claim listing and details
router.get(
  "/",
  authorize(
    "SUPER_ADMIN",
    "ORGANIZATION_ADMIN",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "CUSTOMER"
  ),
  getClaims
);

router.get(
  "/:id",
  authorize(
    "SUPER_ADMIN",
    "ORGANIZATION_ADMIN",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "CUSTOMER"
  ),
  getClaimById
);

// Review actions
router.post(
  "/:id/action",
  authorize("CLAIMS_OFFICER", "REVIEWER",  "ORGANIZATION_ADMIN"),
  performClaimAction
);

module.exports = router;
