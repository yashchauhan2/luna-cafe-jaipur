"use client";

import { motion } from "framer-motion";
import { ToastProvider } from "@/components/ToastProvider";
import { SocketProvider } from "@/components/SocketProvider";

export default function Template({ children }) {
  return (
    <SocketProvider>
      <ToastProvider>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      </ToastProvider>
    </SocketProvider>
  );
}
