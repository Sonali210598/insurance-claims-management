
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

/**
 * @swagger
 * tags:
 *   name: Claims
 *   description: Claim creation, submission and approval management
 */

router.use(protect);
router.use(attachTenant);

// Customer claim creation and submission

/**
 * @swagger
 * /claims:
 *   post:
 *     summary: Create a new claim draft
 *     tags: [Claims]
 *     responses:
 *       201:
 *         description: Claim draft created successfully
 *       400:
 *         description: Invalid claim data
 *       401:
 *         description: Unauthorized
 */
router.post("/", authorize("CUSTOMER"), createClaim);

/**
 * @swagger
 * /claims/{id}/draft:
 *   patch:
 *     summary: Save claim draft data
 *     tags: [Claims]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Claim ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               claimData:
 *                 type: object
 *                 example:
 *                   requestedAmount: 150000
 *                   accident: "Yes"
 *                   accidentDate: "2026-12-10"
 *     responses:
 *       200:
 *         description: Draft saved successfully
 *       400:
 *         description: Invalid draft data
 *       404:
 *         description: Draft not found
 */
router.patch("/:id/draft", authorize("CUSTOMER"), saveClaimDraft);

/**
 * @swagger
 * /claims/{id}/submit:
 *   post:
 *     summary: Submit a claim for review
 *     tags: [Claims]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Claim ID
 *     responses:
 *       200:
 *         description: Claim submitted successfully
 *       400:
 *         description: Claim validation failed
 *       404:
 *         description: Claim not found
 */
router.post("/:id/submit", authorize("CUSTOMER"), submitClaim);

/**
 * @swagger
 * /claims/{id}/respond-info:
 *   post:
 *     summary: Respond to an information request
 *     tags: [Claims]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Claim ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               claimData:
 *                 type: object
 *                 example:
 *                   requestedAmount: 150000
 *                   accident: "Yes"
 *     responses:
 *       200:
 *         description: Information submitted successfully
 *       400:
 *         description: Invalid response
 *       404:
 *         description: Claim not found
 */
router.post("/:id/respond-info", authorize("CUSTOMER"), respondToInfoRequest);

// Claim listing and details

/**
 * @swagger
 * /claims:
 *   get:
 *     summary: Get claims
 *     tags: [Claims]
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
 *         name: status
 *         schema:
 *           type: string
 *           example: UNDER_REVIEW
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search claims
 *     responses:
 *       200:
 *         description: Claims retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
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

/**
 * @swagger
 * /claims/{id}:
 *   get:
 *     summary: Get claim details
 *     tags: [Claims]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Claim ID
 *     responses:
 *       200:
 *         description: Claim details retrieved successfully
 *       404:
 *         description: Claim not found
 *       403:
 *         description: Access denied
 */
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

/**
 * @swagger
 * /claims/{id}/action:
 *   post:
 *     summary: Approve, reject or request information for a claim
 *     tags: [Claims]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Claim ID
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
 *                 enum: [APPROVE, REJECT, REQUEST_INFO]
 *                 example: APPROVE
 *               comment:
 *                 type: string
 *                 example: Documents verified successfully
 *     responses:
 *       200:
 *         description: Claim action completed successfully
 *       400:
 *         description: Invalid action or comment required
 *       403:
 *         description: Not assigned to this claim stage
 *       404:
 *         description: Claim not found
 */
router.post(
  "/:id/action",
  authorize("CLAIMS_OFFICER", "REVIEWER", "ORGANIZATION_ADMIN"),
  performClaimAction
);

module.exports = router;
