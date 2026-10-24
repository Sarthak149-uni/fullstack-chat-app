import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  createGroup,
  getGroups,
  getGroupMessages,
  sendGroupMessage,
  updateGroup,
  leaveGroup,
} from "../controllers/group.controller.js";

const router = express.Router();

router.get("/", protectRoute, getGroups);
router.post("/", protectRoute, createGroup);
router.put("/:id", protectRoute, updateGroup);
router.post("/:id/leave", protectRoute, leaveGroup);

router.get("/:id/messages", protectRoute, getGroupMessages);
router.post("/:id/messages", protectRoute, sendGroupMessage);

export default router;
