const TypingIndicator = ({ userName }) => {
  return (
    <div className="flex items-center gap-2 px-1 py-2 message-appear">
      <div className="flex items-center gap-1.5 bg-base-200 rounded-2xl px-4 py-2.5 shadow-sm">
        <div className="flex gap-1">
          <div className="typing-dot w-2 h-2 rounded-full bg-base-content/40"></div>
          <div className="typing-dot w-2 h-2 rounded-full bg-base-content/40"></div>
          <div className="typing-dot w-2 h-2 rounded-full bg-base-content/40"></div>
        </div>
        <span className="text-xs text-base-content/40 ml-2">{userName} is typing</span>
      </div>
    </div>
  );
};

export default TypingIndicator;
