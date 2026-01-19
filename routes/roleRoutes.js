const express = require("express");
const router = express.Router();
const roleController = require("../controllers/roleController");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/", authMiddleware.authenticate, authMiddleware.authorize(['admin']), roleController.createRole);
router.get("/", authMiddleware.authenticate, authMiddleware.authorize(['admin']), roleController.getAllRoles);
router.put("/:roleId/permissions", authMiddleware.authenticate, authMiddleware.authorize(['admin']), roleController.updateRolePermissions);
router.delete("/:roleId", authMiddleware.authenticate, authMiddleware.authorize(['admin']), roleController.deleteRole);

module.exports = router;