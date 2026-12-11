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

router.use(protect);
router.use(attachTenant);

// Create new form
router.post(
  "/",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  createForm
);

// Get forms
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
router.put(
  "/:id",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  updateForm
);

// Publish form
router.patch(
  "/:id/publish",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  publishForm
);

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