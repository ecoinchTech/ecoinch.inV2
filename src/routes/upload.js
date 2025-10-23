const express = require('express');
const asyncHandler = require('express-async-handler');
const { protect } = require('../middleware/auth');
const { upload, uploadToS3 } = require('../middleware/upload');

const router = express.Router();

// Upload file
router.post('/', protect, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Please upload a file');
  }
  
  const folder = req.body.folder || 'general';
  const fileData = await uploadToS3(req.file, folder);
  
  res.status(200).json({
    success: true,
    data: fileData,
  });
}));

module.exports = router;