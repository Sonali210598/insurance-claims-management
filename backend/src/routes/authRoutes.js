const express = require("express");
const router = express.Router();

const { login } = require("../controller/authController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.post("/login", login);

// Test protected API
router.get("/profile", protect, (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      organizationId: req.user.organizationId,
    },
  });
});

// Test role-based API
router.get(
  "/officer-dashboard",
  protect,
  authorize("CLAIMS_OFFICER", "ORGANIZATION_ADMIN", "SUPER_ADMIN"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "You can access the Claims Officer dashboard",
    });
  }
);

module.exports = router;