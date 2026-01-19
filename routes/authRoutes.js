const express = require("express");
const router = express.Router();
const authUserController = require("../controllers/authUserController");
const authMiddleware = require("../middleware/authMiddleware");
router.post("/signup", authUserController.signUp);
router.post("/login", authUserController.logIn);



router.get('/verify', authMiddleware.authenticate, (req, res) => {
  res.json({ isValid: true });
});
router.post("/change-password",authMiddleware.authenticate, authUserController.changePassword);

module.exports = router;