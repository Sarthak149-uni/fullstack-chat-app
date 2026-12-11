import { useChatStore } from "../store/useChatStore";
import { useEffect, useRef, useState } from "react";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import FilePreview from "./FilePreview";
import ImageLightbox from "./ImageLightbox";
import TypingIndicator from "./TypingIndicator";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";
import { Trash2, Pencil, Check, CheckCheck, Loader2 } from "lucide-react";

const ChatContainer = () => {
  const {
    messages,
    getMessages,
    isMessagesLoading,
    selectedUser,
    subscribeToMessages,
    unsubscribeFromMessages,
    hasMoreMessages,
    loadMoreMessages,
    isLoadingMore,
    deleteMessage,
    setEditingMessage,
    typingUsers,
  } = useChatStore();
  const { authUser } = useAuthStore();
  // Keep rendering safe if an API/socket update ever supplies a non-array value.
  const safeMessages = Array.isArray(messages) ? messages : [];
  const messageEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [hoveredMessage, setHoveredMessage] = useState(null);

  useEffect(() => {
    getMessages(selectedUser._id);
    subscribeToMessages();
    return () => unsubscribeFromMessages();
  }, [selectedUser._id, getMessages, subscribeToMessages, unsubscribeFromMessages]);

  useEffect(() => {
    if (messageEndRef.current && safeMessages.length > 0) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [safeMessages]);

  const handleScroll = () => {
    if (!chatContainerRef.current || !hasMoreMessages || isLoadingMore) return;
    if (chatContainerRef.current.scrollTop === 0) {
      const prevHeight = chatContainerRef.current.scrollHeight;
      loadMoreMessages(selectedUser._id).then(() => {
        // Maintain scroll position after prepending messages
        requestAnimationFrame(() => {
          if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop =
              chatContainerRef.current.scrollHeight - prevHeight;
          }
        });
      });
    }
  };

  const isTyping = typingUsers[selectedUser._id];

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col overflow-auto">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <ChatHeader />

      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-1 bg-base-200/30"
      >
        {/* Load more indicator */}
        {isLoadingMore && (
          <div className="text-center py-2">
            <Loader2 className="w-5 h-5 animate-spin mx-auto text-primary" />
          </div>
        )}
        {hasMoreMessages && !isLoadingMore && (
          <div className="text-center py-2">
            <button
              onClick={() => loadMoreMessages(selectedUser._id)}
              className="text-xs text-primary hover:underline"
            >
              Load older messages
            </button>
          </div>
        )}

        {safeMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-base-content/30">
            <p className="text-sm">No messages yet</p>
            <p className="text-xs mt-1">Say hello to start the conversation! 👋</p>
          </div>
        )}

        {safeMessages.map((message, index) => {
          const isOwn = message.senderId === authUser._id;

          return (
            <div
              key={message._id}
              className={`chat ${isOwn ? "chat-end" : "chat-start"} message-appear group/msg`}
              style={{ animationDelay: `${Math.min(index * 0.03, 0.3)}s` }}
              ref={messageEndRef}
              onMouseEnter={() => setHoveredMessage(message._id)}
              onMouseLeave={() => setHoveredMessage(null)}
            >
              <div className="chat-image avatar">
                <div className="size-9 rounded-full ring-1 ring-base-content/5">
                  <img
                    src={
                      isOwn
                        ? authUser.profilePic || "/avatar.png"
                        : selectedUser.profilePic || "/avatar.png"
                    }
                    alt="profile pic"
                    className="object-cover"
                  />
                </div>
              </div>
              <div className="chat-header mb-1">
                <time className="text-[10px] opacity-40 ml-1 font-medium">
                  {formatMessageTime(message.createdAt)}
                </time>
                {message.edited && (
                  <span className="text-[10px] opacity-30 ml-1 italic">edited</span>
                )}
              </div>
              <div className="chat-bubble flex flex-col shadow-sm relative">
                {/* Message actions (own messages only) */}
                {isOwn && hoveredMessage === message._id && (
                  <div className="absolute -top-3 right-0 flex gap-1 z-10 fade-in-up">
                    {message.text && (
                      <button
                        onClick={() => setEditingMessage(message)}
                        className="p-1 rounded-lg bg-base-100 shadow-sm border border-base-content/10
                          hover:bg-base-200 transition-colors"
                        title="Edit"
                      >
                        <Pencil className="w-3 h-3 text-base-content/50" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteMessage(message._id)}
                      className="p-1 rounded-lg bg-base-100 shadow-sm border border-base-content/10
                        hover:bg-error/10 hover:text-error transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3 text-base-content/50 hover:text-error" />
                    </button>
                  </div>
                )}

                {/* Image attachment */}
                {message.image && (
                  <img
                    src={message.image}
                    alt="Attachment"
                    className="sm:max-w-[200px] rounded-lg mb-2 cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => setLightboxSrc(message.image)}
                  />
                )}

                {/* File attachment */}
                {message.file && message.file.url && (
                  <div className="mb-2">
                    <FilePreview file={message.file} compact />
                  </div>
                )}

                {/* Text content */}
                {message.text && <p className="text-sm leading-relaxed">{message.text}</p>}
              </div>

              {/* Read receipt */}
              {isOwn && (
                <div className="chat-footer opacity-50 mt-0.5">
                  {message.read ? (
                    <CheckCheck className="w-3.5 h-3.5 text-blue-500 inline" />
                  ) : (
                    <Check className="w-3.5 h-3.5 inline" />
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Typing indicator */}
        {isTyping && <TypingIndicator userName={selectedUser.fullName} />}
      </div>

      <MessageInput />

      {/* Image lightbox */}
      {lightboxSrc && (
        <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
      )}
    </div>
  );
};
export default ChatContainer;
