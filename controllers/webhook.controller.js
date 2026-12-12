
import crypto from "crypto";

import Webhook from "../models/webhook.js";
import Organization from "../models/organization.js";

export const createWebhook = async (req, res, next) => {
  try {
    const { organizationId, url, description } = req.body;

    if (!organizationId || !url) {
      const error = new Error(
        "Organization ID and webhook URL are required"
      );
      error.statusCode = 400;
      throw error;
    }

    let parsedUrl;

    try {
      parsedUrl = new URL(url);
    } catch {
      const error = new Error("Invalid webhook URL");
      error.statusCode = 400;
      throw error;
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      const error = new Error("Only HTTP and HTTPS URLs are allowed");
      error.statusCode = 400;
      throw error;
    }

    const organization = await Organization.findOne({
      _id: organizationId,
      "members.user": req.user.userId
    });

    if (!organization) {
      const error = new Error("Organization not found or access denied");
      error.statusCode = 404;
      throw error;
    }

    const secret = crypto.randomBytes(32).toString("hex");

    const webhook = await Webhook.create({
      organization: organizationId,
      url: parsedUrl.toString(),
      description,
      secret
    });

    res.status(201).json({
      success: true,
      message: "Webhook created successfully",
      webhook: {
        id: webhook._id,
        organization: webhook.organization,
        url: webhook.url,
        description: webhook.description,
        isActive: webhook.isActive,
        secret
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getWebhooks = async (req, res, next) => {
  try {
    const { organizationId } = req.params;

    const organization = await Organization.findOne({
      _id: organizationId,
      "members.user": req.user.userId
    });

    if (!organization) {
      const error = new Error("Organization not found or access denied");
      error.statusCode = 404;
      throw error;
    }

    const webhooks = await Webhook.find({
      organization: organizationId
    });

    res.status(200).json({
      success: true,
      count: webhooks.length,
      webhooks
    });
  } catch (error) {
    next(error);
  }
};
