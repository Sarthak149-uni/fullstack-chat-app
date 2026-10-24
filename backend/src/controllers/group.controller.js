import Group from "../models/group.model.js";
import Message from "../models/message.model.js";
import { getReceiverSocketId, io } from "../lib/socket.js";
import cloudinary from "../lib/cloudinary.js";
import { sanitizeText } from "../lib/sanitize.js";

export const createGroup = async (req, res) => {
  try {
    const { name, description, members, groupPic } = req.body;
    const adminId = req.user._id;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Group name is required" });
    }
    if (!members || members.length < 1) {
      return res.status(400).json({ error: "At least one member is required" });
    }

    let groupPicUrl = "";
    if (groupPic) {
      const uploadResponse = await cloudinary.uploader.upload(groupPic);
      groupPicUrl = uploadResponse.secure_url;
    }

    const allMembers = [adminId.toString(), ...members.filter((m) => m.toString() !== adminId.toString())];

    const group = new Group({
      name: sanitizeText(name),
      description: description ? sanitizeText(description) : "",
      groupPic: groupPicUrl,
      admin: adminId,
      members: allMembers,
    });

    await group.save();
    await group.populate("members", "-password");
    await group.populate("admin", "-password");

    // Notify all members via socket
    allMembers.forEach((memberId) => {
      const socketId = getReceiverSocketId(memberId.toString());
      if (socketId) {
        io.to(socketId).emit("group:created", group);
      }
    });

    res.status(201).json(group);
  } catch (error) {
    console.log("Error in createGroup:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getGroups = async (req, res) => {
  try {
    const userId = req.user._id;
    const groups = await Group.find({ members: userId })
      .populate("members", "-password")
      .populate("admin", "-password")
      .sort({ updatedAt: -1 });

    res.status(200).json(groups);
  } catch (error) {
    console.log("Error in getGroups:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getGroupMessages = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;

    const group = await Group.findById(groupId);
    if (!group || !group.members.map((m) => m.toString()).includes(req.user._id.toString())) {
      return res.status(403).json({ error: "Not a member of this group" });
    }

    const totalCount = await Message.countDocuments({ groupId });

    const messages = await Message.find({ groupId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("senderId", "fullName profilePic");

    res.status(200).json({
      messages: messages.reverse(),
      pagination: {
        page,
        limit,
        total: totalCount,
        hasMore: page * limit < totalCount,
      },
    });
  } catch (error) {
    console.log("Error in getGroupMessages:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendGroupMessage = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const { text, image } = req.body;
    const senderId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group || !group.members.map((m) => m.toString()).includes(senderId.toString())) {
      return res.status(403).json({ error: "Not a member of this group" });
    }

    let imageUrl;
    if (image) {
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId,
      groupId,
      text: text ? sanitizeText(text) : undefined,
      image: imageUrl,
    });

    await newMessage.save();
    await newMessage.populate("senderId", "fullName profilePic");

    group.updatedAt = new Date();
    await group.save();

    // Emit to all group members except sender
    group.members.forEach((memberId) => {
      if (memberId.toString() !== senderId.toString()) {
        const socketId = getReceiverSocketId(memberId.toString());
        if (socketId) {
          io.to(socketId).emit("group:newMessage", { groupId, message: newMessage });
        }
      }
    });

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendGroupMessage:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateGroup = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const { name, description, groupPic, members } = req.body;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });
    if (group.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Only admin can update group" });
    }

    if (name) group.name = sanitizeText(name);
    if (description !== undefined) group.description = sanitizeText(description);
    if (groupPic) {
      const uploadResponse = await cloudinary.uploader.upload(groupPic);
      group.groupPic = uploadResponse.secure_url;
    }
    if (members) {
      const allMembers = [...new Set([group.admin.toString(), ...members])];
      group.members = allMembers;
    }

    await group.save();
    await group.populate("members", "-password");
    await group.populate("admin", "-password");

    group.members.forEach((member) => {
      const socketId = getReceiverSocketId(member._id?.toString() || member.toString());
      if (socketId) {
        io.to(socketId).emit("group:updated", group);
      }
    });

    res.status(200).json(group);
  } catch (error) {
    console.log("Error in updateGroup:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const leaveGroup = async (req, res) => {
  try {
    const { id: groupId } = req.params;
    const userId = req.user._id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (group.admin.toString() === userId.toString()) {
      // Admin leaving = delete group
      const memberIds = group.members.map((m) => m.toString());
      await Group.findByIdAndDelete(groupId);
      await Message.deleteMany({ groupId });

      memberIds.forEach((memberId) => {
        const socketId = getReceiverSocketId(memberId);
        if (socketId) {
          io.to(socketId).emit("group:deleted", { groupId });
        }
      });

      return res.status(200).json({ message: "Group deleted" });
    }

    group.members = group.members.filter((m) => m.toString() !== userId.toString());
    await group.save();

    res.status(200).json({ message: "Left group successfully" });
  } catch (error) {
    console.log("Error in leaveGroup:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
