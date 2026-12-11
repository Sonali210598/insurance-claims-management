
const express = require("express");
const router = express.Router();

const {
  createWorkflow,
  getWorkflows,
  getWorkflowById,
  updateWorkflow,
  publishWorkflow,
  previewWorkflow,
} = require("../controller/workflowController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { attachTenant } = require("../middleware/tenantMiddleware");

/**
 * @swagger
 * tags:
 *   name: Workflows
 *   description: Claim approval workflow creation and management
 */

router.use(protect);
router.use(attachTenant);

const workflowManagers = [
  "SUPER_ADMIN",
  "ORGANIZATION_ADMIN",
];

const workflowUsers = [
  "SUPER_ADMIN",
  "ORGANIZATION_ADMIN",
  "CLAIMS_OFFICER",
  "REVIEWER",
];

// Create workflow

/**
 * @swagger
 * /workflows:
 *   post:
 *     summary: Create a new approval workflow
 *     tags: [Workflows]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Car Insurance Approval Workflow
 *               productId:
 *                 type: string
 *                 example: 65f123456789abcdef123456
 *               description:
 *                 type: string
 *                 example: Approval workflow for vehicle claims
 *               stages:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     stageKey:
 *                       type: string
 *                       example: initial_review
 *                     name:
 *                       type: string
 *                       example: Initial Claim Review
 *                     assignedRole:
 *                       type: string
 *                       enum: [CLAIMS_OFFICER, REVIEWER, ORGANIZATION_ADMIN]
 *                       example: CLAIMS_OFFICER
 *                     order:
 *                       type: integer
 *                       example: 1
 *                     approvalType:
 *                       type: string
 *                       enum: [SEQUENTIAL, PARALLEL]
 *                       example: SEQUENTIAL
 *                     conditions:
 *                       type: array
 *                       items:
 *                         type: object
 *               rules:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Workflow created successfully
 *       400:
 *         description: Invalid workflow data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
router.post(
  "/",
  authorize(...workflowManagers),
  createWorkflow
);

// Get workflows

/**
 * @swagger
 * /workflows:
 *   get:
 *     summary: Get approval workflows
 *     tags: [Workflows]
 *     parameters:
 *       - in: query
 *         name: productId
 *         schema:
 *           type: string
 *         description: Filter workflows by product ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           example: PUBLISHED
 *     responses:
 *       200:
 *         description: Workflows retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
router.get(
  "/",
  authorize(...workflowUsers),
  getWorkflows
);

// Preview workflow

/**
 * @swagger
 * /workflows/{id}/preview:
 *   post:
 *     summary: Preview workflow execution for claim data
 *     tags: [Workflows]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Workflow ID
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
 *         description: Workflow preview generated successfully
 *       400:
 *         description: Invalid preview data
 *       404:
 *         description: Workflow not found
 */
router.post(
  "/:id/preview",
  authorize(...workflowUsers),
  previewWorkflow
);

// Get single workflow

/**
 * @swagger
 * /workflows/{id}:
 *   get:
 *     summary: Get workflow details
 *     tags: [Workflows]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Workflow ID
 *     responses:
 *       200:
 *         description: Workflow retrieved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Workflow not found
 */
router.get(
  "/:id",
  authorize(...workflowUsers),
  getWorkflowById
);

// Update draft

/**
 * @swagger
 * /workflows/{id}:
 *   put:
 *     summary: Update a draft workflow
 *     tags: [Workflows]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Workflow ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Updated Car Approval Workflow
 *               description:
 *                 type: string
 *                 example: Updated workflow description
 *               stages:
 *                 type: array
 *                 items:
 *                   type: object
 *               rules:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Workflow updated successfully
 *       400:
 *         description: Published workflow cannot be updated
 *       404:
 *         description: Workflow not found
 */
router.put(
  "/:id",
  authorize(...workflowManagers),
  updateWorkflow
);

// Publish workflow

/**
 * @swagger
 * /workflows/{id}/publish:
 *   patch:
 *     summary: Publish an approval workflow
 *     tags: [Workflows]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Workflow ID
 *     responses:
 *       200:
 *         description: Workflow published successfully
 *       400:
 *         description: Workflow validation failed
 *       404:
 *         description: Workflow not found
 */
router.patch(
  "/:id/publish",
  authorize(...workflowManagers),
  publishWorkflow
);

module.exports = router;
