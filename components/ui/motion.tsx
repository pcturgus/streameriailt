"use client";
import { motion, MotionConfig, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";
import { TiltA, TiltDiv } from "./tilt";

// Bendri Framer Motion blokai, kuriuos galima naudoti ir serverio puslapiuose
const ease = [0.2, 0.8, 0.2, 1] as const;

/** Gerbia sistemos „mažiau judesio“ nustatymą visam puslapiui */
export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Konteineris: vaikai (StaggerItem) atsiranda vienas po kito, kai patenka į ekraną */
export function Stagger({ children, className, gap = 0.1 }: { children: ReactNode; className?: string; gap?: number }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
    >
      {children}
    </motion.div>
  );
}

const item = {
  hidden: { opacity: 0, y: 60, scale: 0.88, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 140, damping: 17 } },
};

/** Stagger vaikas; lift = pakyla užvedus pelę */
export function StaggerItem({ children, className, lift = false }: { children: ReactNode; className?: string; lift?: boolean }) {
  return (
    lift ? (
      <TiltDiv className={`${className ?? ""} spot-card glow-border`} variants={item} whileHover={{ y: -6, scale: 1.03 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}>
        {children}
      </TiltDiv>
    ) : (
      <motion.div className={className} variants={item}>{children}</motion.div>
    )
  );
}

/** Nuoroda, kuri yra Stagger vaikas ir pakyla užvedus pelę */
export function StaggerLink({ children, className, ...props }: HTMLMotionProps<"a">) {
  return (
    <TiltA className={`${className ?? ""} spot-card glow-border`} variants={item} whileHover={{ y: -8, scale: 1.03 }} transition={{ type: "spring", stiffness: 300, damping: 24 }} {...props}>
      {children}
    </TiltA>
  );
}

/** Grafiko stulpelis, kuris „išauga“ iš apačios */
export function GrowBar({ height, delay = 0, className, title }: { height: string; delay?: number; className?: string; title?: string }) {
  return (
    <motion.div
      title={title}
      className={className}
      style={{ height, transformOrigin: "bottom" }}
      initial={{ scaleY: 0, opacity: 0 }}
      whileInView={{ scaleY: 1, opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay, ease }}
      whileHover={{ scaleY: 1.06 }}
    />
  );
}

/** Mygtukas/nuoroda su švelniu paspaudimo ir užvedimo efektu */
export function PressLink({ children, className, ...props }: HTMLMotionProps<"a">) {
  return (
    <motion.a className={className} whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={{ type: "spring", stiffness: 420, damping: 28 }} {...props}>
      {children}
    </motion.a>
  );
}
