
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

/**
 * @swagger
 * tags:
 *   name: Organizations
 *   description: Organization management and statistics
 */

// Only authenticated Super Admin can manage organizations
router.use(protect);
router.use(authorize("SUPER_ADMIN"));

/**
 * @swagger
 * /organizations:
 *   get:
 *     summary: Get all organizations
 *     tags: [Organizations]
 *     responses:
 *       200:
 *         description: Organizations retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Super Admin access required
 */
router.get("/", getOrganizations);

/**
 * @swagger
 * /organizations:
 *   post:
 *     summary: Create a new organization
 *     tags: [Organizations]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: ABC Insurance
 *               slug:
 *                 type: string
 *                 example: abc-insurance
 *               email:
 *                 type: string
 *                 example: contact@abcinsurance.com
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               address:
 *                 type: string
 *                 example: Surat, Gujarat
 *     responses:
 *       201:
 *         description: Organization created successfully
 *       400:
 *         description: Invalid organization data
 *       403:
 *         description: Super Admin access required
 */
router.post("/", createOrganization);

/**
 * @swagger
 * /organizations/{id}/stats:
 *   get:
 *     summary: Get organization statistics
 *     tags: [Organizations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Organization statistics retrieved successfully
 *       404:
 *         description: Organization not found
 */
router.get("/:id/stats", getOrganizationStats);

/**
 * @swagger
 * /organizations/{id}:
 *   get:
 *     summary: Get organization details
 *     tags: [Organizations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Organization retrieved successfully
 *       404:
 *         description: Organization not found
 */
router.get("/:id", getOrganizationById);

/**
 * @swagger
 * /organizations/{id}:
 *   put:
 *     summary: Update organization details
 *     tags: [Organizations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: ABC Insurance Updated
 *               email:
 *                 type: string
 *                 example: support@abcinsurance.com
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               address:
 *                 type: string
 *                 example: Surat, Gujarat
 *     responses:
 *       200:
 *         description: Organization updated successfully
 *       404:
 *         description: Organization not found
 */
router.put("/:id", updateOrganization);

/**
 * @swagger
 * /organizations/{id}/status:
 *   patch:
 *     summary: Update organization status
 *     tags: [Organizations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE]
 *                 example: INACTIVE
 *     responses:
 *       200:
 *         description: Organization status updated successfully
 *       400:
 *         description: Invalid status
 *       404:
 *         description: Organization not found
 */
router.patch("/:id/status", updateOrganizationStatus);

module.exports = router;
