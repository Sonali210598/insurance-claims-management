
const express = require("express");
const router = express.Router();

const {
  uploadDocuments,
  getClaimDocuments,
  reviewDocument,
  downloadDocument,
  deleteDocument,
} = require("../controller/documentController");

const upload = require("../middleware/uploadMiddleware");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { attachTenant } = require("../middleware/tenantMiddleware");

router.use(protect);
router.use(attachTenant);

// Customer and authorized staff can upload claim documents
router.post(
  "/:claimId/upload",
  authorize(
    "CUSTOMER",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "ORGANIZATION_ADMIN"
  ),
  upload.array("documents", 5),
  uploadDocuments
);

// Get all documents of a claim
router.get(
  "/:claimId",
  authorize(
    "SUPER_ADMIN",
    "ORGANIZATION_ADMIN",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "CUSTOMER"
  ),
  getClaimDocuments
);

// Verify or reject a document
router.patch(
  "/:documentId/review",
  authorize("CLAIMS_OFFICER", "REVIEWER"),
  reviewDocument
);

// Secure document download
router.get(
  "/:documentId/download",
  authorize(
    "SUPER_ADMIN",
    "ORGANIZATION_ADMIN",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "CUSTOMER"
  ),
  downloadDocument
);

// Delete a pending document
router.delete(
  "/:documentId",
  authorize(
    "SUPER_ADMIN",
    "ORGANIZATION_ADMIN",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "CUSTOMER"
  ),
  deleteDocument
);

module.exports = router;
