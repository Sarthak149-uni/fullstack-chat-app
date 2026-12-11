import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

// Normalize paginated API responses so store state is always an array.
const getMessageArray = (data) => {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.messages) ? data.messages : [];
};

// Module-level handler references for safe socket cleanup
let _chatMessageHandler = null;
let _messageDeletedHandler = null;
let _messageEditedHandler = null;
let _messagesReadHandler = null;
let _typingStartHandler = null;
let _typingStopHandler = null;

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  isLoadingMore: false,
  hasMoreMessages: false,
  currentPage: 1,
  typingUsers: {},
  editingMessage: null,

  getUsers: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/users");
      set({ users: Array.isArray(res.data) ? res.data : [] });
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to load contacts.";
      toast.error(message);
    } finally {
      set({ isUsersLoading: false });
    }
  },

  getMessages: async (userId) => {
    set({ isMessagesLoading: true, currentPage: 1 });
    try {
      const res = await axiosInstance.get(`/messages/${userId}?page=1&limit=50`);
      set({
        messages: getMessageArray(res.data),
        hasMoreMessages: res.data.pagination.hasMore,
      });
      // Mark messages as read
      get().markMessagesAsRead(userId);
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to load messages.";
      toast.error(message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  loadMoreMessages: async (userId) => {
    if (get().isLoadingMore || !get().hasMoreMessages) return;
    set({ isLoadingMore: true });
    const nextPage = get().currentPage + 1;
    try {
      const res = await axiosInstance.get(`/messages/${userId}?page=${nextPage}&limit=50`);
      set({
        messages: [...getMessageArray(res.data), ...getMessageArray(get().messages)],
        currentPage: nextPage,
        hasMoreMessages: res.data.pagination.hasMore,
      });
    } catch (error) {
      toast.error("Failed to load more messages.");
    } finally {
      set({ isLoadingMore: false });
    }
  },

  sendMessage: async (messageData) => {
    const { selectedUser, messages } = get();
    try {
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      set({ messages: [...getMessageArray(messages), res.data] });
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to send message.";
      toast.error(message);
    }
  },

  sendFile: async (file, text, onProgress) => {
    const { selectedUser, messages } = get();
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (text) formData.append("text", text);

      const res = await axiosInstance.post(
        `/messages/send-file/${selectedUser._id}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (progressEvent) => {
            const percent = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            onProgress?.(percent);
          },
        }
      );
      set({ messages: [...getMessageArray(messages), res.data] });
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to send file.";
      toast.error(message);
    }
  },

  deleteMessage: async (messageId) => {
    try {
      await axiosInstance.delete(`/messages/${messageId}`);
      set({
        messages: getMessageArray(get().messages).filter((m) => m._id !== messageId),
      });
      toast.success("Message deleted");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to delete message");
    }
  },

  editMessage: async (messageId, newText) => {
    try {
      const res = await axiosInstance.put(`/messages/${messageId}`, { text: newText });
      set({
        messages: getMessageArray(get().messages).map((m) =>
          m._id === messageId ? res.data : m
        ),
        editingMessage: null,
      });
      toast.success("Message updated");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to edit message");
    }
  },

  setEditingMessage: (message) => set({ editingMessage: message }),

  markMessagesAsRead: async (senderId) => {
    try {
      await axiosInstance.put(`/messages/mark-read/${senderId}`);
    } catch (error) {
      // Silent fail for read receipts
    }
  },

  // Typing indicators
  emitTyping: (isTyping) => {
    const { selectedUser } = get();
    const socket = useAuthStore.getState().socket;
    if (!socket || !selectedUser) return;

    socket.emit(isTyping ? "typing:start" : "typing:stop", {
      to: selectedUser._id,
    });
  },

  subscribeToMessages: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    const socket = useAuthStore.getState().socket;

    // Use named handler references so we can remove them individually
    _chatMessageHandler = (newMessage) => {
      if (newMessage.senderId === selectedUser._id) {
        set({ messages: [...getMessageArray(get().messages), newMessage] });
        get().markMessagesAsRead(selectedUser._id);
      }
    };

    _messageDeletedHandler = ({ messageId }) => {
      set({
        messages: getMessageArray(get().messages).filter((m) => m._id !== messageId),
      });
    };

    _messageEditedHandler = (updatedMessage) => {
      set({
        messages: getMessageArray(get().messages).map((m) =>
          m._id === updatedMessage._id ? updatedMessage : m
        ),
      });
    };

    _messagesReadHandler = ({ from }) => {
      // Mark our sent messages to this user as read
      const authUserId = useAuthStore.getState().authUser._id;
      set({
        messages: getMessageArray(get().messages).map((m) =>
          m.senderId === authUserId && m.receiverId === from
            ? { ...m, read: true }
            : m
        ),
      });
    };

    _typingStartHandler = ({ from }) => {
      if (from === selectedUser._id) {
        set({ typingUsers: { ...get().typingUsers, [from]: true } });
      }
    };

    _typingStopHandler = ({ from }) => {
      if (from === selectedUser._id) {
        const updated = { ...get().typingUsers };
        delete updated[from];
        set({ typingUsers: updated });
      }
    };

    socket.on("newMessage", _chatMessageHandler);
    socket.on("messageDeleted", _messageDeletedHandler);
    socket.on("messageEdited", _messageEditedHandler);
    socket.on("messagesRead", _messagesReadHandler);
    socket.on("typing:start", _typingStartHandler);
    socket.on("typing:stop", _typingStopHandler);
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    if (_chatMessageHandler) socket.off("newMessage", _chatMessageHandler);
    if (_messageDeletedHandler) socket.off("messageDeleted", _messageDeletedHandler);
    if (_messageEditedHandler) socket.off("messageEdited", _messageEditedHandler);
    if (_messagesReadHandler) socket.off("messagesRead", _messagesReadHandler);
    if (_typingStartHandler) socket.off("typing:start", _typingStartHandler);
    if (_typingStopHandler) socket.off("typing:stop", _typingStopHandler);

    _chatMessageHandler = null;
    _messageDeletedHandler = null;
    _messageEditedHandler = null;
    _messagesReadHandler = null;
    _typingStartHandler = null;
    _typingStopHandler = null;

    set({ typingUsers: {} });
  },

  setSelectedUser: (selectedUser) =>
    set({ selectedUser, typingUsers: {}, editingMessage: null }),
}));
