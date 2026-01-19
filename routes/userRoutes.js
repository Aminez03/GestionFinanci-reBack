const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware.authenticate, authMiddleware.authorize(['admin']), userController.getAllUsers);
router.put("/:userId/role", authMiddleware.authenticate, authMiddleware.authorize(['admin']), userController.updateUserRole);
router.delete("/:userId", authMiddleware.authenticate, authMiddleware.authorize(['admin']), userController.deleteUser);

module.exports = router;