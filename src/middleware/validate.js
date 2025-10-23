// src/middleware/validate.js

const asyncHandler = require('express-async-handler');

const validate = (schema) => {
  return (req, res, next) => {
    try {
      schema.parse({ body: req.body });
      next();
    } catch (error) {
      if (error.errors) {
        return res.status(400).json({
          success: false,
          error: 'Validation Error',
          details: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        });
      }
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };
};

module.exports = validate;