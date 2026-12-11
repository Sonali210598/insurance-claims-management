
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

router.use(protect);
router.use(attachTenant);

router.get(
  "/",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  getUsers
);

router.get(
  "/:id",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  getUserById
);

router.post(
  "/",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  createUser
);

router.put(
  "/:id",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  updateUser
);

router.patch(
  "/:id/status",
  authorize("SUPER_ADMIN", "ORGANIZATION_ADMIN"),
  updateUserStatus
);

module.exports = router;
