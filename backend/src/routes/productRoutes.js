const express = require("express");
const router = express.Router();

const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deactivateProduct,
} = require("../controller/productController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { attachTenant } = require("../middleware/tenantMiddleware");

// All product routes require authentication and tenant validation
router.use(protect);
router.use(attachTenant);

// Create product
router.post(
  "/",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  createProduct
);

// List products
router.get(
  "/",
  authorize(
    "SUPER_ADMIN",
    "ORGANIZATION_ADMIN",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "CUSTOMER"
  ),
  getProducts
);

// Get single product
router.get(
  "/:id",
  authorize(
    "SUPER_ADMIN",
    "ORGANIZATION_ADMIN",
    "CLAIMS_OFFICER",
    "REVIEWER",
    "CUSTOMER"
  ),
  getProductById
);

// Update product
router.put(
  "/:id",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  updateProduct
);

// Deactivate product
router.patch(
  "/:id/deactivate",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  deactivateProduct
);

module.exports = router;