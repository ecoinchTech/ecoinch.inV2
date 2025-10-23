const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const asyncHandler = require('express-async-handler');

// Configure AWS S3
const s3 = new S3Client({
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
  region: process.env.AWS_REGION,
});

// Memory storage for multer
const storage = multer.memoryStorage();

// File filter
const fileFilter = (req, file, cb) => {
  // Check file type
  const filetypes = /jpeg|jpg|png|pdf|doc|docx|xls|xlsx|skp|dwg|3ds/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only specific file types are allowed'));
  }
};

// Initialize upload
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: fileFilter,
});

// Upload file to S3
const uploadToS3 = asyncHandler(async (file, folder = 'general') => {
  // Generate random file name
  const fileExtension = path.extname(file.originalname);
  const fileName = `${crypto.randomBytes(16).toString('hex')}${fileExtension}`;
  const key = `${folder}/${fileName}`;

  // Upload to S3
  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
  });

  await s3.send(command);

  // Return file URL
  return {
    url: `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`,
    key,
    originalName: file.originalname,
    size: file.size,
    mimetype: file.mimetype,
  };
});

// Generate signed URL for S3 objects
const getSignedUrlForS3Object = async (key, expiresIn = 3600) => {
  const command = new PutObjectCommand({
    Bucket: process.env.AWS_S3_BUCKET,
    Key: key,
  });

  return getSignedUrl(s3, command, { expiresIn });
};

module.exports = {
  upload,
  uploadToS3,
  getSignedUrlForS3Object,
};