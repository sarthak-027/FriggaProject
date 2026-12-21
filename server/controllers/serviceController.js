const mongoose = require("mongoose");
const Service = require("../models/Service");

async function createService(req, res, next) {
  try {
    const { name, description = "" } = req.body || {};

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Service name is required",
      });
    }

    if (typeof description !== "string") {
      return res.status(400).json({
        success: false,
        message: "Description must be text",
      });
    }

    const service = await Service.create({
      name,
      description,
      owner: req.user.id,
    });

    res.status(201).json({
      success: true,
      data: { service },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      error.statusCode = 400;
    }
    next(error);
  }
}

async function listServices(req, res, next) {
  try {
    const services = await Service.find({ owner: req.user.id }).sort({
      createdAt: -1,
    });

    res.json({
      success: true,
      data: { services },
    });
  } catch (error) {
    next(error);
  }
}

async function deleteService(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Service ID is invalid",
      });
    }

    const service = await Service.findOneAndDelete({
      _id: id,
      owner: req.user.id,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    res.json({
      success: true,
      message: "Service deleted",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { createService, listServices, deleteService };
