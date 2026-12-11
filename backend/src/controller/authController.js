const jwt = require("jsonwebtoken");
const User = require("../model/User");
const Organization = require("../model/Organization");

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      organizationId: user.organizationId,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    }
  );
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public

const login = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // Email is globally unique across the platform.
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid login credentials",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive",
      });
    }

    // Super Admin does not belong to an organization.
    if (user.role !== "SUPER_ADMIN") {
      if (!user.organizationId) {
        return res.status(403).json({
          success: false,
          message: "Your account is not linked to an organization",
        });
      }

      const organization = await Organization.findOne({
        _id: user.organizationId,
        status: "ACTIVE",
      });

      if (!organization) {
        return res.status(403).json({
          success: false,
          message: "Your organization is inactive",
        });
      }
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid login credentials",
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Login failed",
      error: error.message,
    });
  }
};


module.exports = { login };