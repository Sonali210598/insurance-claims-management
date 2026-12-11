const mongoose = require("mongoose");
const Form = require("../model/Form");
const InsuranceProduct = require("../model/InsuranceProduct");
const {
  validateFieldDefinitions,
  validateSubmission,
} = require("../utils/formEngine");

const ALLOWED_FIELD_TYPES = [
  "text",
  "number",
  "date",
  "dropdown",
  "checkbox",
  "radio",
  "file",
  "textarea",
];

const validateFields = (fields) => {
  const errors = [];

  if (!Array.isArray(fields) || fields.length === 0) {
    return ["At least one form field is required"];
  }

  if (fields.length > 100) {
    return ["A form cannot contain more than 100 fields"];
  }

  const fieldNames = new Set();

  fields.forEach((field, index) => {
    if (!field || typeof field !== "object" || Array.isArray(field)) {
      errors.push(`Field ${index + 1} must be an object`);
      return;
    }

    if (
      typeof field.label !== "string" ||
      !field.label.trim()
    ) {
      errors.push(`Field ${index + 1}: label is required`);
    }

    if (
      typeof field.name !== "string" ||
      !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(field.name)
    ) {
      errors.push(`Field ${index + 1}: invalid field name`);
    } if (fieldNames.has(field.name)) {
        errors.push(`Duplicate field name: ${field.name}`);
      }
      if (
        typeof field.name === "string" &&
        /^[a-zA-Z][a-zA-Z0-9_]*$/.test(field.name)
      ) {
        fieldNames.add(field.name);
      }
    if (!ALLOWED_FIELD_TYPES.includes(field.type)) {
      errors.push(`Field ${index + 1}: invalid field type`);
    }

    if (field.required !== undefined && typeof field.required !== "boolean") {
      errors.push(`Field ${index + 1}: required must be boolean`);
    }

    if (
      ["dropdown", "radio"].includes(field.type) &&
      (!Array.isArray(field.options) ||
        field.options.length === 0 ||
        field.options.some(
          (option) => typeof option !== "string" || !option.trim()
        ))
    ) {
      errors.push(`Field ${index + 1}: valid options are required`);
    }

    if (
      field.validation !== undefined &&
      (typeof field.validation !== "object" ||
        field.validation === null ||
        Array.isArray(field.validation))
    ) {
      errors.push(`Field ${index + 1}: validation must be an object`);
    }

    if (
      field.conditions !== undefined &&
      (!Array.isArray(field.conditions) ||
        field.conditions.some(
          (condition) =>
            !condition ||
            typeof condition !== "object" ||
            typeof condition.field !== "string" ||
            !fieldNames.has(condition.field)
        ))
    ) {
      errors.push(
        `Field ${index + 1}: conditions must reference an earlier field`
      );
    }
  });

  return errors;
};

// Create a new draft form
const createForm = async (req, res) => {
  try {
    const { productId, name, description, fields = [], settings } = req.body;

    if (!productId || !mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Valid product ID is required",
      });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Form name is required",
      });
    }

    const product = await InsuranceProduct.findOne({
      _id: productId,
      organizationId: req.organizationId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Active product not found",
      });
    }
    const errors = validateFieldDefinitions(fields);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

    const latestForm = await Form.findOne({
      organizationId: req.organizationId,
      productId,
    }).sort({ version: -1 });

    const version = latestForm ? latestForm.version + 1 : 1;

    const form = await Form.create({
      organizationId: req.organizationId,
      productId,
      name: name.trim(),
      description: description || "",
      version,
      fields,
      settings: settings || {},
      status: "DRAFT",
    });

    return res.status(201).json({
      success: true,
      message: "Draft form created successfully",
      form,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create form",
      error: error.message,
    });
  }
};

// Get all forms
const getForms = async (req, res) => {
  try {
    const filter = {
      organizationId: req.organizationId,
    };

    if (req.query.productId) {
      if (!mongoose.isValidObjectId(req.query.productId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID",
        });
      }

      filter.productId = req.query.productId;
    }

    if (req.user.role === "CUSTOMER") {
      filter.status = "PUBLISHED";
    } else if (req.query.status) {
      if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid form status",
        });
      }

      filter.status = req.query.status;
    }

    const forms = await Form.find(filter)
      .populate("productId", "name type")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: forms.length,
      forms,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch forms",
      error: error.message,
    });
  }
};

// Get a single form
const getFormById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid form ID",
      });
    }

    const form = await Form.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
    }).populate("productId", "name type");

    if (!form) {
      return res.status(404).json({
        success: false,
        message: "Form not found",
      });
    }

    if (req.user.role === "CUSTOMER" && form.status !== "PUBLISHED") {
      return res.status(404).json({
        success: false,
        message: "Form not found",
      });
    }

    return res.status(200).json({
      success: true,
      form,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch form",
      error: error.message,
    });
  }
};

// Update a draft form
const updateForm = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid form ID",
      });
    }

    const form = await Form.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
    });

    if (!form) {
      return res.status(404).json({
        success: false,
        message: "Form not found",
      });
    }

    if (form.status !== "DRAFT") {
      return res.status(400).json({
        success: false,
        message: "Only draft forms can be updated",
      });
    }

    const allowedFields = ["name", "description", "fields", "settings"];
    const updates = {};

    Object.keys(req.body).forEach((key) => {
      if (allowedFields.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    if (updates.name !== undefined && !updates.name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Form name cannot be empty",
      });
    }

    if (updates.fields !== undefined) {
        const errors = validateFieldDefinitions(updates.fields);

      if (errors.length) {
        return res.status(400).json({
          success: false,
          errors,
        });
      }
    }

    Object.assign(form, updates);
    await form.save();

    return res.status(200).json({
      success: true,
      message: "Draft form updated successfully",
      form,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update form",
      error: error.message,
    });
  }
};

// Publish a draft form
const publishForm = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid form ID",
      });
    }

    const form = await Form.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
    });

    if (!form) {
      return res.status(404).json({
        success: false,
        message: "Form not found",
      });
    }

    if (form.status !== "DRAFT") {
      return res.status(400).json({
        success: false,
        message: "Only draft forms can be published",
      });
    }

    const errors = validateFieldDefinitions(form.fields);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        errors,
      });
    }

    form.status = "PUBLISHED";
    form.publishedAt = new Date();
    form.publishedBy = req.user._id;

    await form.save();

    return res.status(200).json({
      success: true,
      message: "Form published successfully",
      form,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to publish form",
      error: error.message,
    });
  }
};

// Validate customer answers against a published form
const validateFormSubmission = async (req, res) => {
    try {
      const { id } = req.params;
      const { values } = req.body;
  
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid form ID",
        });
      }
  
      if (!values || typeof values !== "object" || Array.isArray(values)) {
        return res.status(400).json({
          success: false,
          message: "Form values must be an object",
        });
      }
  
      const form = await Form.findOne({
        _id: id,
        organizationId: req.organizationId,
        status: "PUBLISHED",
      });
  
      if (!form) {
        return res.status(404).json({
          success: false,
          message: "Published form not found",
        });
      }
  
      // Do not accept unknown or calculated fields from the client
      const allowedNames = new Set(form.fields.map((field) => field.name));
      const calculatedNames = new Set(
        form.fields
          .filter((field) => field.calculation)
          .map((field) => field.name)
      );
  
      const unknownFields = Object.keys(values).filter(
        (key) => !allowedNames.has(key) || calculatedNames.has(key)
      );
  
      if (unknownFields.length) {
        return res.status(400).json({
          success: false,
          message: "Unknown or calculated fields cannot be submitted",
          fields: unknownFields,
        });
      }
  
      const result = validateSubmission(form.fields, values);
  
      return res.status(result.valid ? 200 : 422).json({
        success: result.valid,
        message: result.valid
          ? "Form validation successful"
          : "Please correct the form errors",
        errors: result.errors,
        values: result.valid ? result.values : undefined,
        visibleFields: result.visibleFields || [],
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Form validation failed",
        error: error.message,
      });
    }
  };

module.exports = {
  createForm,
  getForms,
  getFormById,
  updateForm,
  publishForm,
  validateFormSubmission
};