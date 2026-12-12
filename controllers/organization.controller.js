
import Organization from "../models/organization.js";

export const createOrganization = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      const error = new Error("Organization name is required");
      error.statusCode = 400;
      throw error;
    }

    const organization = await Organization.create({
      name: name.trim(),
      createdBy: req.user.userId,
      members: [
        {
          user: req.user.userId,
          role: "owner"
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: "Organization created successfully",
      organization
    });
  } catch (error) {
    next(error);
  }
};

export const getOrganizations = async (req, res, next) => {
  try {
    const organizations = await Organization.find({
      "members.user": req.user.userId
    });

    res.status(200).json({
      success: true,
      count: organizations.length,
      organizations
    });
  } catch (error) {
    next(error);
  }
};
