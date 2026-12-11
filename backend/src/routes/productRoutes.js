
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

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Insurance product management
 */

// All product routes require authentication and tenant validation
router.use(protect);
router.use(attachTenant);

/**
 * @swagger
 * /products:
 *   post:
 *     summary: Create a new insurance product
 *     tags: [Products]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Car Insurance
 *               code:
 *                 type: string
 *                 example: CAR-INS
 *               description:
 *                 type: string
 *                 example: Insurance coverage for vehicles
 *               category:
 *                 type: string
 *                 example: VEHICLE
 *               coverageAmount:
 *                 type: number
 *                 example: 500000
 *     responses:
 *       201:
 *         description: Product created successfully
 *       400:
 *         description: Invalid product data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
router.post(
  "/",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  createProduct
);

/**
 * @swagger
 * /products:
 *   get:
 *     summary: Get insurance products
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search products
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter products by status
 *     responses:
 *       200:
 *         description: Products retrieved successfully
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
  getProducts
);

/**
 * @swagger
 * /products/{id}:
 *   get:
 *     summary: Get product details
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     responses:
 *       200:
 *         description: Product retrieved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Product not found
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
  getProductById
);

/**
 * @swagger
 * /products/{id}:
 *   put:
 *     summary: Update an insurance product
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Updated Car Insurance
 *               description:
 *                 type: string
 *                 example: Updated vehicle insurance coverage
 *               category:
 *                 type: string
 *                 example: VEHICLE
 *               coverageAmount:
 *                 type: number
 *                 example: 700000
 *     responses:
 *       200:
 *         description: Product updated successfully
 *       400:
 *         description: Invalid product data
 *       404:
 *         description: Product not found
 */
router.put(
  "/:id",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  updateProduct
);

/**
 * @swagger
 * /products/{id}/deactivate:
 *   patch:
 *     summary: Deactivate an insurance product
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     responses:
 *       200:
 *         description: Product deactivated successfully
 *       400:
 *         description: Product cannot be deactivated
 *       404:
 *         description: Product not found
 */
router.patch(
  "/:id/deactivate",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  deactivateProduct
);

module.exports = router;
