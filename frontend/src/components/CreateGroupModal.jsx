import { useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useGroupStore } from "../store/useGroupStore";
import { X, Users, Camera, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

const CreateGroupModal = ({ isOpen, onClose }) => {
  const { users } = useChatStore();
  const { createGroup, isCreating } = useGroupStore();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [groupPic, setGroupPic] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  if (!isOpen) return null;

  const toggleMember = (userId) => {
    setSelectedMembers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setGroupPic(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Group name is required");
    if (selectedMembers.length === 0) return toast.error("Select at least one member");

    await createGroup({
      name: name.trim(),
      description: description.trim(),
      members: selectedMembers,
      groupPic,
    });

    setName("");
    setDescription("");
    setSelectedMembers([]);
    setGroupPic(null);
    onClose();
  };

  const filteredUsers = users.filter((u) =>
    u.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-base-100 rounded-2xl shadow-2xl w-full max-w-md border border-base-content/5 overflow-hidden fade-in-up">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-base-content/5">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-lg tracking-tight">Create Group</h3>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-sm btn-circle">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Group pic + name */}
          <div className="flex items-center gap-4">
            <label className="relative cursor-pointer shrink-0">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center overflow-hidden">
                {groupPic ? (
                  <img src={groupPic} alt="Group" className="w-full h-full object-cover" />
                ) : (
                  <Camera className="w-6 h-6 text-primary" />
                )}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
            </label>
            <div className="flex-1 space-y-2">
              <input
                type="text"
                placeholder="Group name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input input-bordered input-sm w-full bg-base-200/50 border-base-content/10"
                maxLength={50}
              />
              <input
                type="text"
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input input-bordered input-sm w-full bg-base-200/50 border-base-content/10"
                maxLength={200}
              />
            </div>
          </div>

          {/* Member selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-base-content/70">Select Members</p>
              <span className="text-xs text-base-content/40">{selectedMembers.length} selected</span>
            </div>
            <input
              type="text"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input input-bordered input-sm w-full mb-2 bg-base-200/50 border-base-content/10"
            />
            <div className="max-h-48 overflow-y-auto space-y-1 rounded-xl border border-base-content/5 p-2">
              {filteredUsers.map((user) => (
                <label
                  key={user._id}
                  className={`flex items-center gap-3 p-2 rounded-xl cursor-pointer transition-colors
                    ${selectedMembers.includes(user._id) ? "bg-primary/5" : "hover:bg-base-content/5"}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(user._id)}
                    onChange={() => toggleMember(user._id)}
                    className="checkbox checkbox-sm checkbox-primary"
                  />
                  <img
                    src={user.profilePic || "/avatar.png"}
                    alt={user.fullName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <span className="text-sm font-medium">{user.fullName}</span>
                </label>
              ))}
              {filteredUsers.length === 0 && (
                <p className="text-center text-xs text-base-content/30 py-4">No contacts found</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={isCreating || !name.trim() || selectedMembers.length === 0}
          >
            {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create Group"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateGroupModal;
