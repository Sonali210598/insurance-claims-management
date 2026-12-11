
const mongoose = require("mongoose");
const Organization = require("../model/Organization");
const User = require("../model/User");
const InsuranceProduct = require("../model/InsuranceProduct");
const Claim = require("../model/Claim");

// GET: All organizations with search and pagination
const getOrganizations = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.search) {
      const search = req.query.search.trim();
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { slug: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (["ACTIVE", "INACTIVE"].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [organizations, total] = await Promise.all([
      Organization.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Organization.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: organizations,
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
      message: "Unable to fetch organizations",
      error: error.message,
    });
  }
};

// GET: Single organization
const getOrganizationById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid organization ID",
      });
    }

    const organization = await Organization.findById(id);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: "Organization not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: organization,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch organization",
      error: error.message,
    });
  }
};

// POST: Create organization
const createOrganization = async (req, res) => {
  try {
    const { name, slug, email, phone, address } = req.body;

    if (!name || !slug || !email) {
      return res.status(400).json({
        success: false,
        message: "Name, slug and email are required",
      });
    }

    const normalizedSlug = slug.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
      return res.status(400).json({
        success: false,
        message: "Slug must contain lowercase letters, numbers and hyphens only",
      });
    }

    const existing = await Organization.findOne({
      $or: [
        { slug: normalizedSlug },
        { email: normalizedEmail },
      ],
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Organization slug or email already exists",
      });
    }

    const organization = await Organization.create({
      name: name.trim(),
      slug: normalizedSlug,
      email: normalizedEmail,
      phone: phone || "",
      address: address || "",
      status: "ACTIVE",
    });

    return res.status(201).json({
      success: true,
      message: "Organization created successfully",
      data: organization,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Organization slug or email already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create organization",
      error: error.message,
    });
  }
};

// PUT: Update organization
const updateOrganization = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, email, phone, address } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid organization ID",
      });
    }

    const organization = await Organization.findById(id);

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: "Organization not found",
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Organization name cannot be empty",
        });
      }
      organization.name = name.trim();
    }

    if (slug !== undefined) {
      if (
        typeof slug !== "string" ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim().toLowerCase())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid organization slug",
        });
      }
      organization.slug = slug.trim().toLowerCase();
    }

    if (email !== undefined) {
      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: "Valid email is required",
        });
      }
      organization.email = email.trim().toLowerCase();
    }

    if (phone !== undefined) organization.phone = phone;
    if (address !== undefined) organization.address = address;

    await organization.save();

    return res.status(200).json({
      success: true,
      message: "Organization updated successfully",
      data: organization,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Organization slug or email already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update organization",
      error: error.message,
    });
  }
};

// PATCH: Activate or deactivate organization
const updateOrganizationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid organization ID",
      });
    }

    if (!["ACTIVE", "INACTIVE"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be ACTIVE or INACTIVE",
      });
    }

    const organization = await Organization.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: "Organization not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Organization ${status.toLowerCase()} successfully`,
      data: organization,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to update organization status",
      error: error.message,
    });
  }
};

// GET: Organization summary counts
const getOrganizationStats = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid organization ID",
      });
    }

    const organization = await Organization.findById(id).select("name slug status");

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: "Organization not found",
      });
    }

    const [users, products, claims] = await Promise.all([
      User.countDocuments({ organizationId: id }),
      InsuranceProduct.countDocuments({ organizationId: id }),
      Claim.countDocuments({ organizationId: id }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        organization,
        users,
        products,
        claims,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch organization statistics",
      error: error.message,
    });
  }
};

module.exports = {
  getOrganizations,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  updateOrganizationStatus,
  getOrganizationStats,
};
