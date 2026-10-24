import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  getMessages,
  getUsersForSidebar,
  sendMessage,
  sendFile,
  upload,
  deleteMessage,
  editMessage,
  markMessagesAsRead,
} from "../controllers/message.controller.js";

const router = express.Router();

router.get("/users", protectRoute, getUsersForSidebar);
router.get("/:id", protectRoute, getMessages);

router.post("/send/:id", protectRoute, sendMessage);
router.post("/send-file/:id", protectRoute, upload.single("file"), sendFile);

router.delete("/:id", protectRoute, deleteMessage);
router.put("/:id", protectRoute, editMessage);
router.put("/mark-read/:id", protectRoute, markMessagesAsRead);

export default router;
