import React from "react";
import { createPortal } from "react-dom";

export default function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full p-8 relative transform transition-transform duration-300 scale-100 animate-slideIn">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-gray-500 hover:text-gray-800 font-bold text-2xl transition-colors"
        >
          &times;
        </button>

        {/* Title */}
        {title && <h2 className="text-3xl font-bold text-gray-800 mb-4">{title}</h2>}

        {/* Divider */}
        <div className="w-full border-b border-gray-200 mb-6"></div>

        {/* Scrollable Content */}
        <div className="max-h-[65vh] overflow-y-auto space-y-4 text-gray-700 pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
