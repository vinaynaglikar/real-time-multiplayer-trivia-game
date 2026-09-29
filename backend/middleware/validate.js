const { validationResult } = require("express-validator");

// Runs after an array of express-validator checks on a route. If any of
// them failed, short-circuits with a 400 and the list of messages instead
// of letting the controller run against invalid input.
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

module.exports = validate;
