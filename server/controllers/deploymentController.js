const mongoose = require("mongoose");
const Deployment = require("../models/Deployment");
const Service = require("../models/Service");

async function createDeployment(req, res, next) {
  try {
    const {
      service: serviceId,
      version,
      environment,
      status,
      commitUrl = "",
      notes = "",
    } = req.body || {};

    if (!serviceId || !version || !environment || !status) {
      return res.status(400).json({
        success: false,
        message: "Service, version, environment, and status are required",
      });
    }

    if (!mongoose.isValidObjectId(serviceId)) {
      return res.status(400).json({
        success: false,
        message: "Service ID is invalid",
      });
    }

    if (
      typeof version !== "string" ||
      !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)
    ) {
      return res.status(400).json({
        success: false,
        message: "Version must be stable semver (for example 1.2.0)",
      });
    }

    if (!["dev", "staging", "prod"].includes(environment)) {
      return res.status(400).json({
        success: false,
        message: "Environment must be dev, staging, or prod",
      });
    }

    if (!["success", "failed", "rolled_back"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be success, failed, or rolled_back",
      });
    }

    if (typeof commitUrl !== "string" || typeof notes !== "string") {
      return res.status(400).json({
        success: false,
        message: "Commit URL and notes must be text",
      });
    }

    const service = await Service.findOne({
      _id: serviceId,
      owner: req.user.id,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const deployment = await Deployment.create({
      service: service._id,
      version,
      environment,
      status,
      commitUrl,
      notes,
      deployedBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      data: { deployment },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      error.statusCode = 400;
    }
    next(error);
  }
}

async function listDeployments(req, res, next) {
  try {
    const { service, environment, status } = req.query;

    if (service && !mongoose.isValidObjectId(service)) {
      return res.status(400).json({
        success: false,
        message: "Service ID is invalid",
      });
    }

    if (environment && !["dev", "staging", "prod"].includes(environment)) {
      return res.status(400).json({
        success: false,
        message: "Environment must be dev, staging, or prod",
      });
    }

    if (status && !["success", "failed", "rolled_back"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be success, failed, or rolled_back",
      });
    }

    const serviceFilter = { owner: req.user.id };
    if (service) {
      serviceFilter._id = service;
    }

    const services = await Service.find(serviceFilter).select("_id");

    if (service && services.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const serviceIds = services.map((service) => service._id);
    const deploymentFilter = {
      service: { $in: serviceIds },
    };

    if (environment) {
      deploymentFilter.environment = environment;
    }
    if (status) {
      deploymentFilter.status = status;
    }

    const deployments = await Deployment.find(deploymentFilter)
      .populate("service", "name")
      .populate("deployedBy", "email")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { deployments },
    });
  } catch (error) {
    next(error);
  }
}

async function getDeploymentStats(req, res, next) {
  try {
    const services = await Service.find({ owner: req.user.id }).select("_id");
    const serviceIds = services.map((service) => service._id);
    const baseMatch = { service: { $in: serviceIds } };

    const [totals] = await Deployment.aggregate([
      { $match: baseMatch },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          success: {
            $sum: { $cond: [{ $eq: ["$status", "success"] }, 1, 0] },
          },
          failed: {
            $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
          },
        },
      },
    ]);

    const lastByEnvironment = await Deployment.aggregate([
      { $match: baseMatch },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$environment",
          deployment: { $first: "$$ROOT" },
        },
      },
      {
        $lookup: {
          from: "services",
          localField: "deployment.service",
          foreignField: "_id",
          as: "service",
        },
      },
      { $unwind: "$service" },
      {
        $project: {
          _id: 0,
          environment: "$_id",
          deployment: {
            _id: "$deployment._id",
            service: {
              _id: "$service._id",
              name: "$service.name",
            },
            version: "$deployment.version",
            status: "$deployment.status",
            createdAt: "$deployment.createdAt",
          },
        },
      },
    ]);

    const total = totals?.total || 0;
    const failed = totals?.failed || 0;

    res.json({
      success: true,
      data: {
        totalDeployments: total,
        successCount: totals?.success || 0,
        failedCount: failed,
        failureRate: total === 0 ? 0 : Number(((failed / total) * 100).toFixed(2)),
        lastDeploymentByEnvironment: lastByEnvironment,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function findOwnedDeployment(id, userId) {
  if (!mongoose.isValidObjectId(id)) {
    return { invalidId: true };
  }

  const services = await Service.find({ owner: userId }).select("_id");
  const serviceIds = services.map((service) => service._id);
  const deployment = await Deployment.findOne({
    _id: id,
    service: { $in: serviceIds },
  })
    .populate("service", "name")
    .populate("deployedBy", "email");

  return { deployment };
}

async function getDeployment(req, res, next) {
  try {
    const { invalidId, deployment } = await findOwnedDeployment(
      req.params.id,
      req.user.id,
    );

    if (invalidId) {
      return res.status(400).json({
        success: false,
        message: "Deployment ID is invalid",
      });
    }

    if (!deployment) {
      return res.status(404).json({
        success: false,
        message: "Deployment not found",
      });
    }

    res.json({
      success: true,
      data: { deployment },
    });
  } catch (error) {
    next(error);
  }
}

async function deleteDeployment(req, res, next) {
  try {
    const { invalidId, deployment } = await findOwnedDeployment(
      req.params.id,
      req.user.id,
    );

    if (invalidId) {
      return res.status(400).json({
        success: false,
        message: "Deployment ID is invalid",
      });
    }

    if (!deployment) {
      return res.status(404).json({
        success: false,
        message: "Deployment not found",
      });
    }

    await Deployment.deleteOne({ _id: deployment._id });

    res.json({
      success: true,
      message: "Deployment deleted",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createDeployment,
  listDeployments,
  getDeploymentStats,
  getDeployment,
  deleteDeployment,
};
