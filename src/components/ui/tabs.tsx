"use client";

import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { SPRING_SNAPPY } from "@/lib/motion";

interface TabsContextValue {
  activeValue: string | undefined;
  layoutGroupId: string;
}

const TabsContext = React.createContext<TabsContextValue>({
  activeValue: undefined,
  layoutGroupId: "tabs",
});

const TabsListVariantContext = React.createContext<"pill" | "underline">("pill");

function Tabs({
  value,
  defaultValue,
  onValueChange,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const layoutGroupId = React.useId();
  const activeValue = value !== undefined ? value : uncontrolledValue;

  const handleValueChange = React.useCallback(
    (next: string) => {
      if (value === undefined) {
        setUncontrolledValue(next);
      }
      onValueChange?.(next);
    },
    [value, onValueChange]
  );

  return (
    <TabsContext.Provider value={{ activeValue, layoutGroupId }}>
      <TabsPrimitive.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={handleValueChange}
        {...props}
      />
    </TabsContext.Provider>
  );
}

interface TabsListProps extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> {
  variant?: "pill" | "underline";
}

const TabsList = React.forwardRef<React.ComponentRef<typeof TabsPrimitive.List>, TabsListProps>(
  ({ className, variant = "pill", children, ...props }, ref) => (
    <TabsListVariantContext.Provider value={variant}>
      <TabsPrimitive.List
        ref={ref}
        data-variant={variant}
        className={cn(
          "inline-flex items-center",
          variant === "pill"
            ? "bg-subtle border-hairline gap-0.5 rounded-md border p-1"
            : "border-hairline w-full gap-5 border-b",
          className
        )}
        {...props}
      >
        {children}
      </TabsPrimitive.List>
    </TabsListVariantContext.Provider>
  )
);
TabsList.displayName = TabsPrimitive.List.displayName;

interface TabsTriggerProps extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> {
  variant?: "pill" | "underline";
}

const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  TabsTriggerProps
>(({ className, variant: variantProp, value, children, ...props }, ref) => {
  const { activeValue, layoutGroupId } = React.useContext(TabsContext);
  const listVariant = React.useContext(TabsListVariantContext);
  const variant = variantProp ?? listVariant;
  const isActive = activeValue === value;

  return (
    <TabsPrimitive.Trigger
      ref={ref}
      value={value}
      className={cn(
        "relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] font-medium whitespace-nowrap transition-colors duration-150",
        "focus-visible:ring-accent focus-visible:shadow-none focus-visible:ring-1 focus-visible:outline-none",
        "disabled:pointer-events-none disabled:opacity-50",
        variant === "pill"
          ? "text-muted hover:text-foreground data-[state=active]:text-foreground rounded-[6px] px-3 py-1 text-xs"
          : "text-muted hover:text-foreground data-[state=active]:text-foreground pb-2.5 text-[13px]",
        className
      )}
      {...props}
    >
      {isActive && variant === "pill" && (
        <motion.span
          layoutId={`${layoutGroupId}-pill`}
          transition={SPRING_SNAPPY}
          aria-hidden="true"
          className="bg-elevated border-hairline absolute inset-0 rounded-[6px] border shadow-[var(--surface-highlight),var(--shadow-xs)]"
        />
      )}
      {isActive && variant === "underline" && (
        <motion.span
          layoutId={`${layoutGroupId}-underline`}
          transition={SPRING_SNAPPY}
          aria-hidden="true"
          className="bg-accent absolute inset-x-0 -bottom-px h-0.5 rounded-full"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </TabsPrimitive.Trigger>
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn("mt-4 focus-visible:outline-none", className)}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
