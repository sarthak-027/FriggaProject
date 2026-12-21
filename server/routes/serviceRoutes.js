const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const {
  createService,
  listServices,
  deleteService,
} = require("../controllers/serviceController");

const router = express.Router();

router.use(requireAuth);
router.post("/", createService);
router.get("/", listServices);
router.delete("/:id", deleteService);

module.exports = router;
