
const express = require("express");
const router = express.Router();

const {
  getAuditLogs,
  getClaimAuditLogs,
} = require("../controller/auditController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { attachTenant } = require("../middleware/tenantMiddleware");

/**
 * @swagger
 * tags:
 *   name: Audit Logs
 *   description: Audit trail and claim activity tracking
 */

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

/**
 * @swagger
 * /audit-logs:
 *   get:
 *     summary: Get audit logs
 *     tags: [Audit Logs]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           example: 10
 *       - in: query
 *         name: action
 *         schema:
 *           type: string
 *         description: Filter logs by action
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *         description: Filter logs by user ID
 *     responses:
 *       200:
 *         description: Audit logs retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
router.get("/", getAuditLogs);

/**
 * @swagger
 * /audit-logs/claim/{claimId}:
 *   get:
 *     summary: Get audit logs for a specific claim
 *     tags: [Audit Logs]
 *     parameters:
 *       - in: path
 *         name: claimId
 *         required: true
 *         schema:
 *           type: string
 *         description: Claim MongoDB ID
 *     responses:
 *       200:
 *         description: Claim audit logs retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Claim not found
 */
router.get("/claim/:claimId", getClaimAuditLogs);

module.exports = router;
