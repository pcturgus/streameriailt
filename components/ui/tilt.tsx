"use client";
import { motion, useMotionValue, useSpring, type HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";

// 3D pasvirimas pagal pelę (tik pele – telefonuose nepasvyra) + šviesos dėmė, sekanti pelę (--mx/--my)
function useTilt(max: number) {
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 260, damping: 22 });
  const rotateY = useSpring(ry, { stiffness: 260, damping: 22 });
  const move = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget, r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
    if (e.pointerType !== "mouse") return;
    ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
  };
  const leave = () => { rx.set(0); ry.set(0); };
  return { rotateX, rotateY, move, leave };
}

type Extra = { tilt?: number };

export const TiltA = forwardRef<HTMLAnchorElement, HTMLMotionProps<"a"> & Extra>(function TiltA({ tilt = 9, style, onPointerMove, onPointerLeave, ...props }, ref) {
  const t = useTilt(tilt);
  return (
    <motion.a
      ref={ref}
      {...props}
      style={{ ...style, rotateX: t.rotateX, rotateY: t.rotateY, transformPerspective: 900 }}
      onPointerMove={(e) => { t.move(e); onPointerMove?.(e); }}
      onPointerLeave={(e) => { t.leave(); onPointerLeave?.(e); }}
    />
  );
});

export const TiltDiv = forwardRef<HTMLDivElement, HTMLMotionProps<"div"> & Extra>(function TiltDiv({ tilt = 9, style, onPointerMove, onPointerLeave, ...props }, ref) {
  const t = useTilt(tilt);
  return (
    <motion.div
      ref={ref}
      {...props}
      style={{ ...style, rotateX: t.rotateX, rotateY: t.rotateY, transformPerspective: 900 }}
      onPointerMove={(e) => { t.move(e); onPointerMove?.(e); }}
      onPointerLeave={(e) => { t.leave(); onPointerLeave?.(e); }}
    />
  );
});
