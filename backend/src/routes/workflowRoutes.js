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
router.post(
  "/",
  authorize(...workflowManagers),
  createWorkflow
);

// Get workflows
router.get(
  "/",
  authorize(...workflowUsers),
  getWorkflows
);

// Preview workflow
router.post(
  "/:id/preview",
  authorize(...workflowUsers),
  previewWorkflow
);

// Get single workflow
router.get(
  "/:id",
  authorize(...workflowUsers),
  getWorkflowById
);

// Update draft
router.put(
  "/:id",
  authorize(...workflowManagers),
  updateWorkflow
);

// Publish workflow
router.patch(
  "/:id/publish",
  authorize(...workflowManagers),
  publishWorkflow
);

module.exports = router;