import { useGroupStore } from "../store/useGroupStore";
import { useAuthStore } from "../store/useAuthStore";
import { useEffect, useRef, useState } from "react";
import { formatMessageTime } from "../lib/utils";
import { X, Users, Send, Image, Loader2 } from "lucide-react";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import FilePreview from "./FilePreview";
import ImageLightbox from "./ImageLightbox";

const GroupChatContainer = () => {
  const {
    selectedGroup,
    groupMessages,
    getGroupMessages,
    isGroupMessagesLoading,
    sendGroupMessage,
    setSelectedGroup,
    subscribeToGroupMessages,
    unsubscribeFromGroupMessages,
    hasMoreGroupMessages,
    loadMoreGroupMessages,
  } = useGroupStore();
  const { authUser } = useAuthStore();
  const messageEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (selectedGroup) {
      getGroupMessages(selectedGroup._id);
      subscribeToGroupMessages();
    }
    return () => unsubscribeFromGroupMessages();
  }, [selectedGroup?._id, getGroupMessages, subscribeToGroupMessages, unsubscribeFromGroupMessages]);

  useEffect(() => {
    if (messageEndRef.current && groupMessages) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [groupMessages]);

  const handleScroll = () => {
    if (!chatContainerRef.current || !hasMoreGroupMessages) return;
    if (chatContainerRef.current.scrollTop === 0) {
      loadMoreGroupMessages(selectedGroup._id);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && !imagePreview) return;
    await sendGroupMessage({ text: text.trim(), image: imagePreview });
    setText("");
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (isGroupMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <GroupHeader group={selectedGroup} onClose={() => setSelectedGroup(null)} />
        <MessageSkeleton />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <GroupHeader group={selectedGroup} onClose={() => setSelectedGroup(null)} />

      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-1 bg-base-200/30"
      >
        {hasMoreGroupMessages && (
          <div className="text-center py-2">
            <button
              onClick={() => loadMoreGroupMessages(selectedGroup._id)}
              className="text-xs text-primary hover:underline"
            >
              Load older messages
            </button>
          </div>
        )}

        {groupMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-base-content/30">
            <p className="text-sm">No messages yet</p>
            <p className="text-xs mt-1">Start the group conversation! 💬</p>
          </div>
        )}

        {groupMessages.map((message, index) => {
          const isOwn =
            (message.senderId?._id || message.senderId) === authUser._id;
          const senderName = message.senderId?.fullName || "Unknown";
          const senderPic = message.senderId?.profilePic || "/avatar.png";

          return (
            <div
              key={message._id}
              className={`chat ${isOwn ? "chat-end" : "chat-start"} message-appear`}
              style={{ animationDelay: `${Math.min(index * 0.03, 0.3)}s` }}
              ref={messageEndRef}
            >
              <div className="chat-image avatar">
                <div className="size-9 rounded-full ring-1 ring-base-content/5">
                  <img
                    src={isOwn ? authUser.profilePic || "/avatar.png" : senderPic}
                    alt="profile"
                    className="object-cover"
                  />
                </div>
              </div>
              <div className="chat-header mb-1">
                {!isOwn && (
                  <span className="text-xs font-medium text-primary mr-2">{senderName}</span>
                )}
                <time className="text-[10px] opacity-40 font-medium">
                  {formatMessageTime(message.createdAt)}
                </time>
              </div>
              <div className="chat-bubble flex flex-col shadow-sm">
                {message.image && (
                  <img
                    src={message.image}
                    alt="Attachment"
                    className="sm:max-w-[200px] rounded-lg mb-2 cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => setLightboxSrc(message.image)}
                  />
                )}
                {message.file && message.file.url && (
                  <div className="mb-2">
                    <FilePreview file={message.file} compact />
                  </div>
                )}
                {message.text && <p className="text-sm leading-relaxed">{message.text}</p>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Message Input */}
      <div className="p-4 w-full border-t border-base-content/5 bg-base-100">
        {imagePreview && (
          <div className="mb-3 flex items-center gap-2 fade-in-up">
            <div className="relative group">
              <img
                src={imagePreview}
                alt="Preview"
                className="w-20 h-20 object-cover rounded-xl border border-base-content/10 shadow-sm"
              />
              <button
                onClick={() => {
                  setImagePreview(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-error text-error-content
                  flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                type="button"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        )}
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            type="text"
            className="flex-1 input input-bordered rounded-xl input-sm sm:input-md
              bg-base-200/50 border-base-content/5 focus:border-primary/30"
            placeholder="Type a message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageChange} />
          <button
            type="button"
            className="hidden sm:flex btn btn-circle btn-ghost text-base-content/30 hover:text-base-content/50"
            onClick={() => fileInputRef.current?.click()}
          >
            <Image size={20} />
          </button>
          <button
            type="submit"
            className={`btn btn-circle btn-sm sm:btn-md transition-all duration-200
              ${text.trim() || imagePreview
                ? "btn-primary shadow-md shadow-primary/20"
                : "btn-ghost text-base-content/20"}`}
            disabled={!text.trim() && !imagePreview}
          >
            <Send size={18} />
          </button>
        </form>
      </div>

      {lightboxSrc && <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />}
    </div>
  );
};

const GroupHeader = ({ group, onClose }) => (
  <div className="px-4 py-3 border-b border-base-content/5 bg-base-100">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full ring-2 ring-base-content/5 overflow-hidden flex items-center justify-center bg-primary/10">
          {group?.groupPic ? (
            <img src={group.groupPic} alt={group.name} className="w-full h-full object-cover" />
          ) : (
            <Users className="w-5 h-5 text-primary" />
          )}
        </div>
        <div>
          <h3 className="font-semibold text-sm tracking-tight">{group?.name}</h3>
          <p className="text-xs text-base-content/40">{group?.members?.length || 0} members</p>
        </div>
      </div>
      <button
        onClick={onClose}
        className="btn btn-ghost btn-sm btn-circle text-base-content/40 hover:text-error hover:bg-error/10"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  </div>
);

export default GroupChatContainer;
