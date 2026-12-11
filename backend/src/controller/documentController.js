
const fs = require("fs");
const path = require("path");

const Claim = require("../model/Claim");
const Document = require("../model/Document");
const createAuditLog = require("../utils/auditLogger");

const {
  createNotification,
} = require("../utils/notificationService");

const getAccessibleClaim = async (claimId, user) => {
  const filter = { _id: claimId };

  if (user.role !== "SUPER_ADMIN") {
    filter.organizationId = user.organizationId;
  }

  if (user.role === "CUSTOMER") {
    filter.customerId = user._id;
  }

  return Claim.findOne(filter);
};

// Upload documents
exports.uploadDocuments = async (req, res) => {
  try {
    const { documentType } = req.body;

    if (
      !documentType ||
      typeof documentType !== "string" ||
      !documentType.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "documentType is required",
      });
    }

    const claim = await getAccessibleClaim(
      req.params.claimId,
      req.user
    );

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Claim not found",
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least one document",
      });
    }

    // Customer can upload only while claim is editable
    if (
      req.user.role === "CUSTOMER" &&
      !["DRAFT", "INFO_REQUESTED"].includes(claim.status)
    ) {
      req.files.forEach((file) => {
        fs.unlinkSync(file.path);
      });

      return res.status(400).json({
        success: false,
        message: "Documents cannot be uploaded at this claim stage",
      });
    }

    const documents = await Document.insertMany(
      req.files.map((file) => ({
        organizationId: claim.organizationId,
        claimId: claim._id,
        uploadedBy: req.user._id,
        originalName: file.originalname,
        fileName: file.filename,
        filePath: file.path,
        mimeType: file.mimetype,
        fileSize: file.size,
        documentType: documentType.trim(),
        verificationStatus: "PENDING",
      }))
    );

    for (const document of documents) {
      await createAuditLog({
        req,
        action: "DOCUMENT_UPLOADED",
        entityType: "DOCUMENT",
        entityId: document._id,
        claimId: claim._id,
        newValue: {
          originalName: document.originalName,
          documentType: document.documentType,
        },
        description: "Claim document uploaded",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Documents uploaded successfully",
      data: documents,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get documents for a claim
exports.getClaimDocuments = async (req, res) => {
  try {
    const claim = await getAccessibleClaim(
      req.params.claimId,
      req.user
    );

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Claim not found",
      });
    }

    const documents = await Document.find({
      claimId: claim._id,
      organizationId: claim.organizationId,
    })
      .populate("uploadedBy", "name email role")
      .populate("reviewedBy", "name email role")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: documents,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Verify or reject a document
exports.reviewDocument = async (req, res) => {
  try {
    const { action, comment } = req.body;

    if (!["VERIFY", "REJECT"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Action must be VERIFY or REJECT",
      });
    }

    if (
      action === "REJECT" &&
      (!comment || !String(comment).trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Rejection comment is required",
      });
    }

    const document = await Document.findOne({
      _id: req.params.documentId,
      organizationId: req.organizationId,
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const claim = await Claim.findOne({
      _id: document.claimId,
      organizationId: req.organizationId,
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Claim not found",
      });
    }

    if (
      claim.status !== "UNDER_REVIEW" ||
      String(claim.assignedTo) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to review this claim",
      });
    }

    if (
      document.verificationStatus !== "PENDING"
    ) {
      return res.status(400).json({
        success: false,
        message: "Document has already been reviewed",
      });
    }

    document.verificationStatus =
      action === "VERIFY" ? "VERIFIED" : "REJECTED";

    document.reviewedBy = req.user._id;
    document.reviewerComment = comment
      ? String(comment).trim()
      : "";
    document.reviewedAt = new Date();

    await document.save();
    await createAuditLog({
      req,
      action: `DOCUMENT_${action}`,
      entityType: "DOCUMENT",
      entityId: document._id,
      claimId: claim._id,
      newValue: {
        verificationStatus: document.verificationStatus,
        reviewerComment: document.reviewerComment,
      },
      description: `Document ${action.toLowerCase()}d`,
    });
    
    await createNotification({
      organizationId: claim.organizationId,
      userId: document.uploadedBy,
      claimId: claim._id,
      title: "Document Review Updated",
      message: `Your document ${document.originalName} was ${document.verificationStatus.toLowerCase()}.`,
      type: "DOCUMENT_REVIEWED",
    });

    return res.status(200).json({
      success: true,
      message: `Document ${action.toLowerCase()}d successfully`,
      data: document,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Securely view or download a document
exports.downloadDocument = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.documentId,
      ...(req.user.role === "SUPER_ADMIN"
        ? {}
        : { organizationId: req.organizationId }),
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const claim = await getAccessibleClaim(
      document.claimId,
      req.user
    );

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const filePath = path.resolve(document.filePath);
    const uploadRoot = path.resolve(
      process.cwd(),
      "public",
      "uploads",
      "claims"
    );

    if (!filePath.startsWith(uploadRoot + path.sep)) {
      return res.status(403).json({
        success: false,
        message: "Invalid document path",
      });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: "File not found on server",
      });
    }

    res.setHeader(
      "Content-Type",
      document.mimeType
    );

    return res.download(
      filePath,
      document.originalName
    );
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete a pending document
exports.deleteDocument = async (req, res) => {
  try {
    const document = await Document.findOne({
      _id: req.params.documentId,
      ...(req.user.role === "SUPER_ADMIN"
        ? {}
        : { organizationId: req.organizationId }),
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    const claim = await getAccessibleClaim(
      document.claimId,
      req.user
    );

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: "Document not found",
      });
    }

    if (
      req.user.role !== "SUPER_ADMIN" &&
      req.user.role !== "ORGANIZATION_ADMIN" &&
      String(document.uploadedBy) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this document",
      });
    }

    if (
      document.verificationStatus !== "PENDING" ||
      !["DRAFT", "INFO_REQUESTED"].includes(claim.status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Only pending documents on editable claims can be deleted",
      });
    }

    const filePath = path.resolve(document.filePath);
    const uploadRoot = path.resolve(
      process.cwd(),
      "public",
      "uploads",
      "claims"
    );

    if (
      filePath.startsWith(uploadRoot + path.sep) &&
      fs.existsSync(filePath)
    ) {
      fs.unlinkSync(filePath);
    }

    await document.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
