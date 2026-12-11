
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

/**
 * @swagger
 * tags:
 *   name: Dashboard
 *   description: Dashboard statistics, analytics and claim reports
 */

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

/**
 * @swagger
 * /dashboard/overview:
 *   get:
 *     summary: Get dashboard overview statistics
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Dashboard overview retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
router.get("/overview", getOverview);

/**
 * @swagger
 * /dashboard/trends:
 *   get:
 *     summary: Get claim trends
 *     tags: [Dashboard]
 *     parameters:
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 *         description: End date
 *     responses:
 *       200:
 *         description: Claim trends retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/trends", getClaimTrends);

/**
 * @swagger
 * /dashboard/products:
 *   get:
 *     summary: Get product-wise claim statistics
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Product statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/products", getProductStatistics);

/**
 * @swagger
 * /dashboard/deadlines:
 *   get:
 *     summary: Get upcoming claim deadlines
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Claim deadlines retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/deadlines", getClaimDeadlines);

/**
 * @swagger
 * /dashboard/claims:
 *   get:
 *     summary: Get claims report
 *     tags: [Dashboard]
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
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           example: UNDER_REVIEW
 *     responses:
 *       200:
 *         description: Claims report retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/claims", getClaimsReport);

module.exports = router;
