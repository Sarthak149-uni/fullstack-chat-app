import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";
import { useAuthStore } from "./useAuthStore.js";

export const useGroupStore = create((set, get) => ({
  groups: [],
  selectedGroup: null,
  groupMessages: [],
  isGroupsLoading: false,
  isGroupMessagesLoading: false,
  isCreating: false,
  hasMoreGroupMessages: false,
  currentGroupPage: 1,

  getGroups: async () => {
    set({ isGroupsLoading: true });
    try {
      const res = await axiosInstance.get("/groups");
      set({ groups: Array.isArray(res.data) ? res.data : [] });
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to load groups");
    } finally {
      set({ isGroupsLoading: false });
    }
  },

  createGroup: async (data) => {
    set({ isCreating: true });
    try {
      const res = await axiosInstance.post("/groups", data);
      set((state) => ({ groups: [res.data, ...state.groups] }));
      toast.success("Group created!");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to create group");
    } finally {
      set({ isCreating: false });
    }
  },

  getGroupMessages: async (groupId) => {
    set({ isGroupMessagesLoading: true, currentGroupPage: 1 });
    try {
      const res = await axiosInstance.get(`/groups/${groupId}/messages?page=1&limit=50`);
      set({
        groupMessages: Array.isArray(res.data?.messages) ? res.data.messages : [],
        hasMoreGroupMessages: res.data.pagination.hasMore,
      });
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to load messages");
    } finally {
      set({ isGroupMessagesLoading: false });
    }
  },

  loadMoreGroupMessages: async (groupId) => {
    if (get().isLoadingMore || !get().hasMoreGroupMessages) return;
    const nextPage = get().currentGroupPage + 1;
    try {
      const res = await axiosInstance.get(`/groups/${groupId}/messages?page=${nextPage}&limit=50`);
      set({
        groupMessages: [...(Array.isArray(res.data?.messages) ? res.data.messages : []), ...(Array.isArray(get().groupMessages) ? get().groupMessages : [])],
        currentGroupPage: nextPage,
        hasMoreGroupMessages: res.data.pagination.hasMore,
      });
    } catch (error) {
      toast.error("Failed to load more messages");
    }
  },

  sendGroupMessage: async (messageData) => {
    const { selectedGroup, groupMessages } = get();
    if (!selectedGroup) return;
    try {
      const res = await axiosInstance.post(`/groups/${selectedGroup._id}/messages`, messageData);
      set({ groupMessages: [...(Array.isArray(groupMessages) ? groupMessages : []), res.data] });
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to send message");
    }
  },

  setSelectedGroup: (group) => set({ selectedGroup: group, groupMessages: [] }),

  subscribeToGroupMessages: () => {
    const { selectedGroup } = get();
    if (!selectedGroup) return;
    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    socket.on("group:newMessage", ({ groupId, message }) => {
      if (groupId === selectedGroup._id) {
        set({ groupMessages: [...(Array.isArray(get().groupMessages) ? get().groupMessages : []), message] });
      }
    });
  },

  unsubscribeFromGroupMessages: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;
    socket.off("group:newMessage");
  },

  handleGroupCreated: (group) => {
    set((state) => {
      const exists = state.groups.find((g) => g._id === group._id);
      if (exists) return state;
      return { groups: [group, ...state.groups] };
    });
  },

  handleGroupUpdated: (group) => {
    set((state) => ({
      groups: state.groups.map((g) => (g._id === group._id ? group : g)),
      selectedGroup: state.selectedGroup?._id === group._id ? group : state.selectedGroup,
    }));
  },

  handleGroupDeleted: ({ groupId }) => {
    set((state) => ({
      groups: state.groups.filter((g) => g._id !== groupId),
      selectedGroup: state.selectedGroup?._id === groupId ? null : state.selectedGroup,
    }));
  },
}));
