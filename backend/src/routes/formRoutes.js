
const express = require("express");
const router = express.Router();

const {
  createForm,
  getForms,
  getFormById,
  updateForm,
  publishForm,
  validateFormSubmission
} = require("../controller/formController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { attachTenant } = require("../middleware/tenantMiddleware");

/**
 * @swagger
 * tags:
 *   name: Forms
 *   description: Dynamic form creation, publishing and validation
 */

router.use(protect);
router.use(attachTenant);

// Create new form

/**
 * @swagger
 * /forms:
 *   post:
 *     summary: Create a new dynamic form
 *     tags: [Forms]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Vehicle Claim Form
 *               productId:
 *                 type: string
 *                 example: 65f123456789abcdef123456
 *               description:
 *                 type: string
 *                 example: Form for vehicle insurance claims
 *               fields:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     label:
 *                       type: string
 *                       example: Requested Amount
 *                     name:
 *                       type: string
 *                       example: requestedAmount
 *                     type:
 *                       type: string
 *                       example: number
 *                     required:
 *                       type: boolean
 *                       example: true
 *     responses:
 *       201:
 *         description: Form created successfully
 *       400:
 *         description: Invalid form data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
router.post(
  "/",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  createForm
);

// Get forms

/**
 * @swagger
 * /forms:
 *   get:
 *     summary: Get forms
 *     tags: [Forms]
 *     parameters:
 *       - in: query
 *         name: productId
 *         schema:
 *           type: string
 *         description: Filter forms by product ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           example: PUBLISHED
 *     responses:
 *       200:
 *         description: Forms retrieved successfully
 *       401:
 *         description: Unauthorized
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
  getForms
);

// Get single form

/**
 * @swagger
 * /forms/{id}:
 *   get:
 *     summary: Get form details
 *     tags: [Forms]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Form ID
 *     responses:
 *       200:
 *         description: Form retrieved successfully
 *       404:
 *         description: Form not found
 *       401:
 *         description: Unauthorized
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
  getFormById
);

// Update draft

/**
 * @swagger
 * /forms/{id}:
 *   put:
 *     summary: Update a draft form
 *     tags: [Forms]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Form ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Updated Vehicle Claim Form
 *               description:
 *                 type: string
 *                 example: Updated form description
 *               fields:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Form updated successfully
 *       400:
 *         description: Published forms cannot be updated
 *       404:
 *         description: Form not found
 */
router.put(
  "/:id",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  updateForm
);

// Publish form

/**
 * @swagger
 * /forms/{id}/publish:
 *   patch:
 *     summary: Publish a dynamic form
 *     tags: [Forms]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Form ID
 *     responses:
 *       200:
 *         description: Form published successfully
 *       400:
 *         description: Form validation failed
 *       404:
 *         description: Form not found
 */
router.patch(
  "/:id/publish",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  publishForm
);

// Validate form submission

/**
 * @swagger
 * /forms/{id}/validate:
 *   post:
 *     summary: Validate dynamic form submission data
 *     tags: [Forms]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Form ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               formData:
 *                 type: object
 *                 example:
 *                   requestedAmount: 150000
 *                   accident: "Yes"
 *                   accidentDate: "2026-12-10"
 *     responses:
 *       200:
 *         description: Form validation completed
 *       400:
 *         description: Validation failed
 *       404:
 *         description: Form not found
 */
router.post(
  "/:id/validate",
  authorize(
    "CUSTOMER",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "ORGANIZATION_ADMIN",
    "SUPER_ADMIN"
  ),
  validateFormSubmission
);

module.exports = router;
