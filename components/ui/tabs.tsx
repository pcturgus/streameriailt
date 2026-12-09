"use client";
import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// shadcn/ui skirtukai + Framer Motion: aktyvus fonas „nuslysta“ prie pasirinkto skirtuko
type Ctx = { value: string; group: string };
const TabsCtx = React.createContext<Ctx>({ value: "", group: "tabs" });

export function Tabs({ value, group = "tabs", className, ...props }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root> & { value: string; group?: string }) {
  return (
    <TabsCtx.Provider value={{ value, group }}>
      <TabsPrimitive.Root value={value} className={className} {...props} />
    </TabsCtx.Provider>
  );
}

export const TabsList = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(
  ({ className, ...props }, ref) => (
    <TabsPrimitive.List ref={ref} className={cn("glass-input relative flex max-w-full overflow-x-auto rounded-xl p-1 [scrollbar-width:none]", className)} {...props} />
  )
);
TabsList.displayName = "TabsList";

export function TabsTrigger({ value, className, activeClassName = "bg-indigo-600", children, ...props }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & { activeClassName?: string }) {
  const ctx = React.useContext(TabsCtx);
  const on = ctx.value === value;
  return (
    <TabsPrimitive.Trigger
      value={value}
      className={cn(
        "relative shrink-0 rounded-lg px-3 py-2 sm:py-1.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/60",
        on ? "text-white" : "text-slate-400 hover:text-white",
        className
      )}
      {...props}
    >
      {on && (
        <motion.span
          layoutId={`${ctx.group}-pill`}
          className={cn("absolute inset-0 rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_18px_-6px_rgba(99,102,241,0.6)]", activeClassName)}
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      )}
      <span className="relative z-10 flex items-center gap-1.5">{children}</span>
    </TabsPrimitive.Trigger>
  );
}
