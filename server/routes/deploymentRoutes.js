const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const {
  createDeployment,
  listDeployments,
  getDeploymentStats,
  getDeployment,
  deleteDeployment,
} = require("../controllers/deploymentController");

const router = express.Router();

router.use(requireAuth);
router.post("/", createDeployment);
router.get("/stats", getDeploymentStats);
router.get("/", listDeployments);
router.get("/:id", getDeployment);
router.delete("/:id", deleteDeployment);

module.exports = router;
