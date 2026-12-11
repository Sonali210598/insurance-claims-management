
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

/**
 * @swagger
 * tags:
 *   name: Documents
 *   description: Claim document upload, verification and management
 */

router.use(protect);
router.use(attachTenant);

// Upload claim documents

/**
 * @swagger
 * /documents/{claimId}/upload:
 *   post:
 *     summary: Upload documents for a claim
 *     tags: [Documents]
 *     parameters:
 *       - in: path
 *         name: claimId
 *         required: true
 *         schema:
 *           type: string
 *         description: Claim ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - documents
 *               - documentType
 *             properties:
 *               documents:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Maximum 5 documents
 *               documentType:
 *                 type: string
 *                 example: ID_PROOF
 *     responses:
 *       201:
 *         description: Documents uploaded successfully
 *       400:
 *         description: Invalid file or upload data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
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

// Get claim documents

/**
 * @swagger
 * /documents/{claimId}:
 *   get:
 *     summary: Get all documents of a claim
 *     tags: [Documents]
 *     parameters:
 *       - in: path
 *         name: claimId
 *         required: true
 *         schema:
 *           type: string
 *         description: Claim ID
 *     responses:
 *       200:
 *         description: Claim documents retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Claim not found
 */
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

// Review document

/**
 * @swagger
 * /documents/{documentId}/review:
 *   patch:
 *     summary: Verify or reject a document
 *     tags: [Documents]
 *     parameters:
 *       - in: path
 *         name: documentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - action
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [VERIFY, REJECT]
 *                 example: VERIFY
 *               comment:
 *                 type: string
 *                 example: Document verified successfully
 *     responses:
 *       200:
 *         description: Document review completed
 *       400:
 *         description: Invalid action or rejection comment required
 *       403:
 *         description: Access denied
 *       404:
 *         description: Document not found
 */
router.patch(
  "/:documentId/review",
  authorize("CLAIMS_OFFICER", "REVIEWER"),
  reviewDocument
);

// Download document

/**
 * @swagger
 * /documents/{documentId}/download:
 *   get:
 *     summary: Securely download a claim document
 *     tags: [Documents]
 *     parameters:
 *       - in: path
 *         name: documentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID
 *     responses:
 *       200:
 *         description: Document downloaded successfully
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Document not found
 */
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

// Delete document

/**
 * @swagger
 * /documents/{documentId}:
 *   delete:
 *     summary: Delete a pending document
 *     tags: [Documents]
 *     parameters:
 *       - in: path
 *         name: documentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Document ID
 *     responses:
 *       200:
 *         description: Document deleted successfully
 *       400:
 *         description: Document cannot be deleted
 *       403:
 *         description: Access denied
 *       404:
 *         description: Document not found
 */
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
