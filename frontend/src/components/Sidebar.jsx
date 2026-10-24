import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import { useGroupStore } from "../store/useGroupStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import CreateGroupModal from "./CreateGroupModal";
import { Users, Search, MessageSquare, Plus } from "lucide-react";

const Sidebar = () => {
  const { getUsers, users, selectedUser, setSelectedUser, isUsersLoading } = useChatStore();
  const { onlineUsers } = useAuthStore();
  const { groups, getGroups, selectedGroup, setSelectedGroup, isGroupsLoading } = useGroupStore();

  const [showOnlineOnly, setShowOnlineOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("chats"); // "chats" | "groups"
  const [showCreateGroup, setShowCreateGroup] = useState(false);

  useEffect(() => {
    getUsers();
    getGroups();
  }, [getUsers, getGroups]);

  const filteredUsers = users.filter((user) => {
    const matchesOnline = showOnlineOnly ? onlineUsers.includes(user._id) : true;
    const matchesSearch = user.fullName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesOnline && matchesSearch;
  });

  const filteredGroups = groups.filter((group) =>
    group.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setSelectedGroup(null);
  };

  const handleSelectGroup = (group) => {
    setSelectedGroup(group);
    setSelectedUser(null);
  };

  if (isUsersLoading) return <SidebarSkeleton />;

  return (
    <aside className="h-full w-20 lg:w-72 border-r border-base-content/5 flex flex-col transition-all duration-200 bg-base-100">
      <div className="border-b border-base-content/5 w-full p-5">
        {/* Tab switcher */}
        <div className="flex items-center gap-1 bg-base-200/50 rounded-xl p-1 mb-3">
          <button
            onClick={() => setActiveTab("chats")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all
              ${activeTab === "chats"
                ? "bg-base-100 text-primary shadow-sm"
                : "text-base-content/40 hover:text-base-content/60"
              }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Chats</span>
          </button>
          <button
            onClick={() => setActiveTab("groups")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all
              ${activeTab === "groups"
                ? "bg-base-100 text-primary shadow-sm"
                : "text-base-content/40 hover:text-base-content/60"
              }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Groups</span>
          </button>
        </div>

        {/* Search bar */}
        <div className="hidden lg:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-base-content/30" />
            <input
              type="text"
              placeholder={activeTab === "chats" ? "Search contacts..." : "Search groups..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input input-bordered input-sm w-full pl-9 h-9 bg-base-200/50 
                border-base-content/5 focus:border-primary/30 text-sm"
            />
          </div>
        </div>

        {/* Online filter toggle (chats tab only) */}
        {activeTab === "chats" && (
          <div className="mt-3 hidden lg:flex items-center gap-2">
            <label className="cursor-pointer flex items-center gap-2">
              <input
                type="checkbox"
                checked={showOnlineOnly}
                onChange={(e) => setShowOnlineOnly(e.target.checked)}
                className="checkbox checkbox-sm checkbox-primary"
              />
              <span className="text-sm text-base-content/60">Online only</span>
            </label>
            <span className="text-xs text-base-content/30 ml-auto">
              {onlineUsers.length - 1} online
            </span>
          </div>
        )}

        {/* New group button (groups tab only) */}
        {activeTab === "groups" && (
          <button
            onClick={() => setShowCreateGroup(true)}
            className="mt-3 hidden lg:flex items-center gap-2 w-full px-3 py-2 rounded-xl
              bg-primary/5 text-primary text-sm font-medium hover:bg-primary/10 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Group
          </button>
        )}
      </div>

      <div className="overflow-y-auto w-full py-2 flex-1">
        {/* Chats tab */}
        {activeTab === "chats" && (
          <>
            {filteredUsers.map((user) => (
              <button
                key={user._id}
                onClick={() => handleSelectUser(user)}
                className={`
                  w-full p-3 flex items-center gap-3
                  hover:bg-base-content/5 transition-all duration-200
                  ${selectedUser?._id === user._id 
                    ? "bg-primary/5 border-r-2 border-r-primary" 
                    : ""}
                `}
              >
                <div className="relative mx-auto lg:mx-0">
                  <img
                    src={user.profilePic || "/avatar.png"}
                    alt={user.fullName}
                    className="size-11 object-cover rounded-full ring-2 ring-base-content/5"
                  />
                  {onlineUsers.includes(user._id) && (
                    <span
                      className="absolute bottom-0 right-0 size-3 bg-green-500 
                      rounded-full ring-2 ring-base-100 online-indicator"
                    />
                  )}
                </div>

                {/* User info - only visible on larger screens */}
                <div className="hidden lg:block text-left min-w-0 flex-1">
                  <div className="font-medium truncate text-sm">{user.fullName}</div>
                  <div className="text-xs text-base-content/40 mt-0.5">
                    {onlineUsers.includes(user._id) ? (
                      <span className="text-green-500 font-medium">Online</span>
                    ) : (
                      "Offline"
                    )}
                  </div>
                </div>
              </button>
            ))}

            {filteredUsers.length === 0 && (
              <div className="text-center text-base-content/30 py-8 text-sm">
                {searchQuery ? "No matching contacts" : "No online users"}
              </div>
            )}
          </>
        )}

        {/* Groups tab */}
        {activeTab === "groups" && (
          <>
            {/* Mobile new group button */}
            <button
              onClick={() => setShowCreateGroup(true)}
              className="lg:hidden w-full p-3 flex items-center justify-center gap-2
                hover:bg-base-content/5 transition-all text-primary"
            >
              <Plus className="w-5 h-5" />
            </button>

            {filteredGroups.map((group) => (
              <button
                key={group._id}
                onClick={() => handleSelectGroup(group)}
                className={`
                  w-full p-3 flex items-center gap-3
                  hover:bg-base-content/5 transition-all duration-200
                  ${selectedGroup?._id === group._id 
                    ? "bg-primary/5 border-r-2 border-r-primary" 
                    : ""}
                `}
              >
                <div className="w-11 h-11 rounded-full ring-2 ring-base-content/5 overflow-hidden
                  flex items-center justify-center bg-primary/10 shrink-0 mx-auto lg:mx-0">
                  {group.groupPic ? (
                    <img
                      src={group.groupPic}
                      alt={group.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Users className="w-5 h-5 text-primary" />
                  )}
                </div>

                <div className="hidden lg:block text-left min-w-0 flex-1">
                  <div className="font-medium truncate text-sm">{group.name}</div>
                  <div className="text-xs text-base-content/40 mt-0.5">
                    {group.members?.length || 0} members
                  </div>
                </div>
              </button>
            ))}

            {filteredGroups.length === 0 && !isGroupsLoading && (
              <div className="text-center text-base-content/30 py-8 text-sm">
                {searchQuery ? "No matching groups" : "No groups yet"}
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={showCreateGroup}
        onClose={() => setShowCreateGroup(false)}
      />
    </aside>
  );
};
export default Sidebar;
