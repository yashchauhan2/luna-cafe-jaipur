"use client";

import { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const ToastContext = createContext(null);

const icons = {
  success: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  ),
  error: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  info: (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
};

const typeStyles = {
  success: {
    container: 'bg-surface border border-border shadow-md',
    icon: 'bg-green-600/15 text-green-600 dark:text-green-400',
  },
  error: {
    container: 'bg-surface border border-border shadow-md',
    icon: 'bg-red-600/15 text-red-600 dark:text-red-400',
  },
  info: {
    container: 'bg-surface border border-border shadow-md',
    icon: 'bg-primary/15 text-primary',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback(({ type = 'info', message, duration = 2600 }) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      <div className="fixed bottom-20 inset-x-0 sm:bottom-6 sm:right-6 sm:left-auto z-[200] flex flex-col items-center sm:items-end gap-2 px-4 sm:px-0 pointer-events-none">
        <AnimatePresence mode="popLayout">
          {toasts.map(({ id, type, message }) => {
            const style = typeStyles[type] || typeStyles.info;
            return (
              <motion.div
                key={id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl min-w-[220px] max-w-sm cursor-pointer pointer-events-auto ${style.container}`}
                onClick={() => removeToast(id)}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${style.icon}`}>
                  {icons[type] || icons.info}
                </div>
                <p className="text-sm font-medium text-text-main leading-snug">{message}</p>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context.showToast;
}
