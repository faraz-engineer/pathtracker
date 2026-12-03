"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { useTheme } from "next-themes";
import { ArrowRight, Compass, Layers, Monitor, Moon, Search, Sparkles, Sun } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toaster";

export function openCommandPalette() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("pathtracker:open-command-palette"));
  }
}

interface CommandPaletteProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showDesignSystemLink?: boolean;
}

/**
 * Global Cmd+K / Ctrl+K command palette for fast keyboard navigation,
 * theme switching, and utility triggers.
 */
export function CommandPalette({
  open: controlledOpen,
  onOpenChange,
  showDesignSystemLink = false,
}: CommandPaletteProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const router = useRouter();
  const { setTheme } = useTheme();

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setInternalOpen(next);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(!open);
      }
    };

    const handleOpenEvent = () => setOpen(true);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pathtracker:open-command-palette", handleOpenEvent);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pathtracker:open-command-palette", handleOpenEvent);
    };
  }, [open, setOpen]);

  const runAction = React.useCallback(
    (callback: () => void) => {
      setOpen(false);
      callback();
    },
    [setOpen]
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        hideClose
        className="overflow-hidden p-0 shadow-lg sm:max-w-[540px]"
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command
          label="PathTracker Command Palette"
          className="bg-surface text-foreground flex w-full flex-col"
        >
          <div className="border-hairline flex items-center gap-2.5 border-b px-4 py-3">
            <Search className="text-muted h-4 w-4 shrink-0" aria-hidden="true" />
            <Command.Input
              placeholder="Jump to view, change theme, or run an action..."
              className="text-foreground placeholder:text-muted w-full bg-transparent text-sm outline-none"
            />
            <kbd className="bg-subtle border-hairline text-muted type-mono-num hidden rounded-[5px] border px-1.5 py-0.5 text-[11px] sm:inline-block">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="text-muted py-10 text-center text-sm">
              No matching commands found.
            </Command.Empty>

            <Command.Group
              heading="Navigation"
              className="[&_[cmdk-group-heading]]:type-overline [&_[cmdk-group-heading]]:text-muted [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
            >
              <CommandItem
                onSelect={() => runAction(() => router.push("/"))}
                icon={<Compass className="h-4 w-4" />}
                label="Workspace Overview"
                hint="Home"
              />
              {showDesignSystemLink && (
                <CommandItem
                  onSelect={() => runAction(() => router.push("/design-system"))}
                  icon={<Layers className="h-4 w-4" />}
                  label="Design System Gallery"
                  hint="/design-system"
                />
              )}
            </Command.Group>

            <Command.Separator className="bg-hairline my-1.5 h-px" />

            <Command.Group
              heading="Appearance"
              className="[&_[cmdk-group-heading]]:type-overline [&_[cmdk-group-heading]]:text-muted [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
            >
              <CommandItem
                onSelect={() =>
                  runAction(() => {
                    setTheme("light");
                    toast.success("Switched to light mode");
                  })
                }
                icon={<Sun className="h-4 w-4" />}
                label="Switch to Light Mode"
              />
              <CommandItem
                onSelect={() =>
                  runAction(() => {
                    setTheme("dark");
                    toast.success("Switched to dark mode");
                  })
                }
                icon={<Moon className="h-4 w-4" />}
                label="Switch to Dark Mode"
              />
              <CommandItem
                onSelect={() =>
                  runAction(() => {
                    setTheme("system");
                    toast.info("Synced theme with system preference");
                  })
                }
                icon={<Monitor className="h-4 w-4" />}
                label="Use System Theme"
              />
            </Command.Group>

            <Command.Separator className="bg-hairline my-1.5 h-px" />

            <Command.Group
              heading="Quick Utilities"
              className="[&_[cmdk-group-heading]]:type-overline [&_[cmdk-group-heading]]:text-muted [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5"
            >
              <CommandItem
                onSelect={() =>
                  runAction(() =>
                    toast.success("2028 MTO Readiness Target", {
                      description:
                        "Target graduation: December 2028 · Primary track: FFC & Energy MTO.",
                    })
                  )
                }
                icon={<Sparkles className="h-4 w-4" />}
                label="Show Graduation Target Summary"
              />
            </Command.Group>
          </Command.List>

          <div className="border-hairline bg-subtle text-muted flex items-center justify-between border-t px-4 py-2 text-[11px]">
            <span>Use arrow keys to navigate, Enter to run</span>
            <span className="type-mono-num">Cmd/Ctrl + K</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

interface CommandItemProps {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  onSelect: () => void;
}

function CommandItem({ icon, label, hint, onSelect }: CommandItemProps) {
  return (
    <Command.Item
      onSelect={onSelect}
      className="text-foreground data-[selected=true]:bg-subtle flex cursor-pointer items-center justify-between rounded-[6px] px-2.5 py-2 text-sm transition-colors outline-none select-none"
    >
      <span className="flex items-center gap-2.5">
        <span className="text-muted" aria-hidden="true">
          {icon}
        </span>
        <span>{label}</span>
      </span>
      <span className="text-muted flex items-center gap-1.5 text-xs">
        {hint && <span className="type-mono-num">{hint}</span>}
        <ArrowRight className="h-3 w-3 opacity-60" aria-hidden="true" />
      </span>
    </Command.Item>
  );
}
