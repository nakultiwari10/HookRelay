import mongoose  from "mongoose";

const organizationSchema = new mongoose.Schema(
    {

name: {
      type: String,
      required: true,
      trim: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true
        },

        role: {
          type: String,
          enum: ["owner", "member"],
          default: "member"
        }
      }
    ]
  },
    {timeseries:true}

);
const Organization = mongoose.model(
  "Organization",
  organizationSchema
);



export default Organization;

