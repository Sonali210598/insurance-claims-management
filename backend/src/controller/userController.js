
const mongoose = require("mongoose");
const User = require("../model/User");
const Organization = require("../model/Organization");

// GET /api/users

exports.getUsers = async (req, res) => {
  try {
    const {
      search,
      role,
      status,
      organizationId,
    } = req.query;

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 10, 1),
      100
    );

    const filter = {};

    if (req.user.role === "SUPER_ADMIN") {
      if (organizationId) {
        filter.organizationId = organizationId;
      }
    } else {
      filter.organizationId = req.organizationId;
    }

    if (role) filter.role = role;

    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password")
        .populate("organizationId", "name slug")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),

      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// GET /api/users/:id
exports.getUserById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const filter = { _id: req.params.id };

    if (req.user.role !== "SUPER_ADMIN") {
      filter.organizationId = req.organizationId;
    }

    const user = await User.findOne(filter)
      .select("-password")
      .populate("organizationId", "name slug");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// POST /api/users
exports.createUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      organizationId,
    } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password and role are required",
      });
    }

    const allowedRoles = [
      "ORGANIZATION_ADMIN",
      "CLAIMS_OFFICER",
      "REVIEWER",
      "CUSTOMER",
    ];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 6 characters",
      });
    }

    let targetOrganizationId = req.organizationId;

    if (req.user.role === "SUPER_ADMIN") {
      if (!organizationId || !mongoose.isValidObjectId(organizationId)) {
        return res.status(400).json({
          success: false,
          message: "Valid organizationId is required",
        });
      }

      targetOrganizationId = organizationId;
    }

    const organization = await Organization.findById(targetOrganizationId);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: "Organization not found",
      });
    }

    const existingUser = await User.findOne({
      organizationId: targetOrganizationId,
      email: email.trim().toLowerCase(),
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already exists in this organization",
      });
    }

    const user = await User.create({
      name,
      email: email.trim().toLowerCase(),
      password,
      role,
      phone: phone || "",
      organizationId: targetOrganizationId,
    });

    const safeUser = await User.findById(user._id)
      .select("-password")
      .populate("organizationId", "name slug");

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      user: safeUser,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already exists in this organization",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// PUT /api/users/:id
exports.updateUser = async (req, res) => {
  try {
    const { name, email, phone, role } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const filter = { _id: req.params.id };

    if (req.user.role !== "SUPER_ADMIN") {
      filter.organizationId = req.organizationId;
    }

    const user = await User.findOne(filter);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === "SUPER_ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Super Admin account cannot be edited here",
      });
    }

    if (role && ![
      "ORGANIZATION_ADMIN",
      "CLAIMS_OFFICER",
      "REVIEWER",
      "CUSTOMER",
    ].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role",
      });
    }

    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email.trim().toLowerCase();
    if (phone !== undefined) user.phone = phone;
    if (role !== undefined) user.role = role;

    await user.save();

    const safeUser = await User.findById(user._id)
      .select("-password")
      .populate("organizationId", "name slug");

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      user: safeUser,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already exists in this organization",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// PATCH /api/users/:id/status
exports.updateUserStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const filter = { _id: req.params.id };

    if (req.user.role !== "SUPER_ADMIN") {
      filter.organizationId = req.organizationId;
    }

    const user = await User.findOne(filter);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === "SUPER_ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Super Admin status cannot be changed here",
      });
    }

    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own account",
      });
    }

    user.isActive = isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `User ${isActive ? "activated" : "deactivated"} successfully`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
