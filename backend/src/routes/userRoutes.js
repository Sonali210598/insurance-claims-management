
const express = require("express");
const router = express.Router();

const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
} = require("../controller/userController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { attachTenant } = require("../middleware/tenantMiddleware");

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management and role administration
 */

router.use(protect);
router.use(attachTenant);

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get users
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by user name or email
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [SUPER_ADMIN, ORGANIZATION_ADMIN, CLAIMS_OFFICER, REVIEWER, CUSTOMER]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           example: ACTIVE
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *         description: Organization ID filter (Super Admin)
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
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
router.get(
  "/",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  getUsers
);

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get user details
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 */
router.get(
  "/:id",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  getUserById
);

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Create a new user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *               - role
 *             properties:
 *               name:
 *                 type: string
 *                 example: Rahul Patel
 *               email:
 *                 type: string
 *                 example: rahul@abc.com
 *               password:
 *                 type: string
 *                 example: Admin@123
 *               role:
 *                 type: string
 *                 enum: [ORGANIZATION_ADMIN, CLAIMS_OFFICER, REVIEWER, CUSTOMER]
 *                 example: CLAIMS_OFFICER
 *               organizationId:
 *                 type: string
 *                 example: 65f123456789abcdef123456
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Invalid user data or duplicate email
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 */
router.post(
  "/",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  createUser
);

/**
 * @swagger
 * /users/{id}:
 *   put:
 *     summary: Update user details
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Rahul Patel
 *               email:
 *                 type: string
 *                 example: rahul@abc.com
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               role:
 *                 type: string
 *                 enum: [ORGANIZATION_ADMIN, CLAIMS_OFFICER, REVIEWER, CUSTOMER]
 *                 example: REVIEWER
 *     responses:
 *       200:
 *         description: User updated successfully
 *       400:
 *         description: Invalid user data
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 */
router.put(
  "/:id",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  updateUser
);

/**
 * @swagger
 * /users/{id}/status:
 *   patch:
 *     summary: Activate or deactivate a user
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isActive
 *             properties:
 *               isActive:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: User status updated successfully
 *       400:
 *         description: Invalid status
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 */
router.patch(
  "/:id/status",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  updateUserStatus
);

module.exports = router;
