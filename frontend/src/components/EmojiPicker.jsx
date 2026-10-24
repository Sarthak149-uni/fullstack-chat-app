import { useState, useEffect, useRef } from "react";

const EMOJI_CATEGORIES = {
  Smileys: ["😀","😃","😄","😁","😆","😅","🤣","😂","🙂","😉","😊","😇","🥰","😍","😘","😋","😛","😜","🤔","🤫","😎","🥺","😢","😤","😠","😱","😴"],
  Gestures: ["👍","👎","👏","🙌","🤝","🤞","✌️","🤟","🤙","👋","🤚","✋","👌","🤌","💪","🙏"],
  Hearts: ["❤️","🧡","💛","💚","💙","💜","🤎","🖤","🤍","💕","💞","💓","💗","💖","💘","💝"],
  Objects: ["🎉","🎊","🎈","🎁","🔥","⭐","💯","✅","❌","💡","📌","✏️","📝","🎵","📸","💻","📱"],
  Nature: ["🌈","🌸","🌺","🌻","🌹","🍀","🌿","☀️","🌙","🌊","🐶","🐱","🦋"],
  Food: ["☕","🍕","🍔","🍟","🍰","🎂","🍩","🍪","🧁","🍫","🍿","🥤"],
};

const EmojiPicker = ({ onSelect, onClose }) => {
  const [activeCategory, setActiveCategory] = useState("Smileys");
  const pickerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={pickerRef}
      className="absolute bottom-full mb-2 right-0 w-72 bg-base-100 rounded-2xl shadow-2xl border border-base-content/10 overflow-hidden z-50 fade-in-up"
    >
      {/* Category tabs */}
      <div className="flex gap-1 p-2 border-b border-base-content/5 overflow-x-auto scrollbar-none">
        {Object.keys(EMOJI_CATEGORIES).map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors
              ${activeCategory === cat
                ? "bg-primary/10 text-primary"
                : "text-base-content/50 hover:bg-base-content/5"
              }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Emoji grid */}
      <div className="p-2 h-48 overflow-y-auto">
        <div className="grid grid-cols-8 gap-1">
          {EMOJI_CATEGORIES[activeCategory].map((emoji, i) => (
            <button
              key={i}
              onClick={() => onSelect(emoji)}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-lg
                hover:bg-base-content/5 hover:scale-125 transition-all duration-150"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EmojiPicker;
