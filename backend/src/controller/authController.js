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
    const { email, password, organizationSlug } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    let user;

    // Super Admin has no organization
    if (email === email.trim().toLowerCase()) {
      user = await User.findOne({
        email: email.trim().toLowerCase(),
        role: "SUPER_ADMIN",
        organizationId: null,
      }).select("+password");
    }

    // Tenant users must provide their organization slug
    if (!user && organizationSlug) {
      const organization = await Organization.findOne({
        slug: organizationSlug.toLowerCase(),
        status: "ACTIVE",
      });

      if (!organization) {
        return res.status(401).json({
          success: false,
          message: "Invalid organization or login credentials",
        });
      }

      user = await User.findOne({
        email: email.trim().toLowerCase(),
        organizationId: organization._id,
        role: { $ne: "SUPER_ADMIN" },
      }).select("+password");
    }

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