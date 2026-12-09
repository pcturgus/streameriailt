"use client";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

// Ryškus atsiradimas slenkant: elementas atšoka iš apačios, išryškėja ir nustoja būti susiliejęs (tik vieną kartą)
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 50, scale: 0.94, filter: "blur(12px)" }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ type: "spring", stiffness: 120, damping: 18, delay }}
    >
      {children}
    </motion.div>
  );
}
