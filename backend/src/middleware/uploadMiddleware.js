
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const uploadDirectory = path.join(
  process.cwd(),
  "public",
  "uploads",
  "claims"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedMimeTypes = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const safeFileName =
      `${Date.now()}-${crypto.randomUUID()}${extension}`;

    cb(null, safeFileName);
  },
});

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const allowedExtensions =
    allowedMimeTypes[file.mimetype];

  if (
    !allowedExtensions ||
    !allowedExtensions.includes(extension)
  ) {
    return cb(
      new Error("Only PDF, JPG, JPEG and PNG files are allowed")
    );
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 5,
  },
});

module.exports = upload;
