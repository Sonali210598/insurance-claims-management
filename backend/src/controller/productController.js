const InsuranceProduct = require("../model/InsuranceProduct");

// Allowed product fields
const allowedTypes = ["VEHICLE", "PROPERTY", "TRAVEL"];

const validateProduct = (data, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || data.name !== undefined) {
    if (!data.name || !data.name.trim()) {
      errors.push("Product name is required");
    }
  }

  if (!isUpdate || data.type !== undefined) {
    if (!allowedTypes.includes(data.type)) {
      errors.push("Type must be VEHICLE, PROPERTY or TRAVEL");
    }
  }

  if (!isUpdate || data.coverageLimit !== undefined) {
    if (
      data.coverageLimit === undefined ||
      !Number.isFinite(Number(data.coverageLimit)) ||
      Number(data.coverageLimit) < 0
    ) {
      errors.push("Coverage limit must be a valid non-negative number");
    }
  }

  if (
    data.requiredDocuments !== undefined &&
    (!Array.isArray(data.requiredDocuments) ||
      data.requiredDocuments.some(
        (item) => typeof item !== "string" || !item.trim()
      ))
  ) {
    errors.push("Required documents must be an array of non-empty strings");
  }

  if (
    data.eligibilityRules !== undefined &&
    !Array.isArray(data.eligibilityRules)
  ) {
    errors.push("Eligibility rules must be an array");
  }

  return errors;
};

// Create Product
const createProduct = async (req, res) => {
  try {
    const errors = validateProduct(req.body);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

    const {
      name,
      type,
      description = "",
      coverageLimit,
      eligibilityRules = [],
      requiredDocuments = [],
    } = req.body;

    const product = await InsuranceProduct.create({
      organizationId: req.organizationId,
      name: name.trim(),
      type,
      description,
      coverageLimit: Number(coverageLimit),
      eligibilityRules,
      requiredDocuments: requiredDocuments.map((doc) => doc.trim()),
    });

    return res.status(201).json({
      success: true,
      message: "Insurance product created successfully",
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create product",
      error: error.message,
    });
  }
};

// Get all products with pagination and filters
const getProducts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const filter = {
      organizationId: req.organizationId,
    };

    if (req.query.type) {
      if (!allowedTypes.includes(req.query.type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product type",
        });
      }

      filter.type = req.query.type;
    }

    // Customers can only see active products
    if (req.user.role === "CUSTOMER") {
      filter.isActive = true;
    } else if (req.query.status === "active") {
      filter.isActive = true;
    } else if (req.query.status === "inactive") {
      filter.isActive = false;
    }

    if (req.query.search) {
      const search = req.query.search.trim().slice(0, 100);
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.name = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    const total = await InsuranceProduct.countDocuments(filter);

    const products = await InsuranceProduct.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.status(200).json({
      success: true,
      count: products.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};

// Get single product
const getProductById = async (req, res) => {
  try {
    const product = await InsuranceProduct.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (req.user.role === "CUSTOMER" && !product.isActive) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    const status = error.name === "CastError" ? 400 : 500;

    return res.status(status).json({
      success: false,
      message: status === 400 ? "Invalid product ID" : "Failed to fetch product",
    });
  }
};

// Update product
const updateProduct = async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "type",
      "description",
      "coverageLimit",
      "eligibilityRules",
      "requiredDocuments",
    ];

    const updates = {};

    Object.keys(req.body).forEach((key) => {
      if (allowedFields.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const errors = validateProduct(updates, true);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

    if (updates.name !== undefined) {
      updates.name = updates.name.trim();
    }

    if (updates.coverageLimit !== undefined) {
      updates.coverageLimit = Number(updates.coverageLimit);
    }

    if (updates.requiredDocuments !== undefined) {
      updates.requiredDocuments = updates.requiredDocuments.map((doc) =>
        doc.trim()
      );
    }

    const product = await InsuranceProduct.findOneAndUpdate(
      {
        _id: req.params.id,
        organizationId: req.organizationId,
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    const status = error.name === "CastError" ? 400 : 500;

    return res.status(status).json({
      success: false,
      message: status === 400 ? "Invalid product ID" : "Failed to update product",
    });
  }
};

// Deactivate product (soft delete)
const deactivateProduct = async (req, res) => {
  try {
    const product = await InsuranceProduct.findOneAndUpdate(
      {
        _id: req.params.id,
        organizationId: req.organizationId,
      },
      {
        $set: { isActive: false },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deactivated successfully",
      product,
    });
  } catch (error) {
    const status = error.name === "CastError" ? 400 : 500;

    return res.status(status).json({
      success: false,
      message: status === 400 ? "Invalid product ID" : "Failed to deactivate product",
    });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deactivateProduct,
};