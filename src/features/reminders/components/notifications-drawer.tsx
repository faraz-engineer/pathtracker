"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, Check, Send, X } from "lucide-react";
import { format } from "date-fns";
import type { ReminderRecord, TelegramSettings } from "@/features/reminders/queries";
import {
  sendTestTelegramAction,
  updateReminderStatusAction,
  updateTelegramSettingsAction,
} from "@/features/reminders/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { FormField, Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toaster";

interface NotificationsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reminders: ReminderRecord[];
  telegramSettings: TelegramSettings;
}

/**
 * In-app notifications center + Telegram bot chat ID configuration drawer.
 */
export function NotificationsDrawer({
  open,
  onOpenChange,
  reminders: initialReminders,
  telegramSettings,
}: NotificationsDrawerProps) {
  const router = useRouter();
  const [prevReminders, setPrevReminders] = React.useState(initialReminders);
  const [reminders, setReminders] = React.useState(initialReminders);

  if (prevReminders !== initialReminders) {
    setPrevReminders(initialReminders);
    setReminders(initialReminders);
  }

  const [chatId, setChatId] = React.useState(telegramSettings.telegramChatId);
  const [telegramEnabled, setTelegramEnabled] = React.useState(telegramSettings.telegramEnabled);
  const [savingTelegram, setSavingTelegram] = React.useState(false);
  const [testingTelegram, setTestingTelegram] = React.useState(false);

  const handleReminderAction = async (id: string, status: "completed" | "dismissed") => {
    const prev = reminders;
    setReminders((curr) => curr.filter((r) => r.id !== id));

    const res = await updateReminderStatusAction(id, status);
    if (!res.ok) {
      setReminders(prev);
      toast.error(res.error ?? "Unable to update reminder.");
      return;
    }

    toast.success(status === "completed" ? "Reminder completed" : "Reminder dismissed");
    router.refresh();
  };

  const handleSaveTelegram = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTelegram(true);
    const res = await updateTelegramSettingsAction({
      telegramChatId: chatId,
      telegramEnabled,
    });
    setSavingTelegram(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save Telegram settings.");
      return;
    }

    toast.success("Telegram notification settings saved");
    router.refresh();
  };

  const handleTestTelegram = async () => {
    setTestingTelegram(true);
    const res = await sendTestTelegramAction();
    setTestingTelegram(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to send test message.");
      return;
    }

    toast.success("Test message sent to your Telegram chat");
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent direction="right" className="max-w-md">
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2">
            <Bell className="text-accent h-4 w-4" aria-hidden="true" />
            <span>Notifications &amp; Reminders</span>
          </DrawerTitle>
          <DrawerDescription>
            Automatic 7-day, 3-day, and 1-day job deadline alerts plus Telegram delivery.
          </DrawerDescription>
        </DrawerHeader>

        <Tabs defaultValue="alerts" className="mt-5">
          <TabsList variant="pill" className="grid w-full grid-cols-2">
            <TabsTrigger value="alerts">Alerts ({reminders.length})</TabsTrigger>
            <TabsTrigger value="telegram">Telegram Bot</TabsTrigger>
          </TabsList>

          <TabsContent value="alerts" className="mt-4">
            {reminders.length === 0 ? (
              <div className="border-hairline text-muted rounded-lg border border-dashed p-6 text-center text-xs">
                No active deadline reminders. Add a job posting with a deadline to schedule 7d, 3d,
                and 1d alerts automatically.
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {reminders.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-2.5 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {item.days_before && (
                          <Badge
                            variant={
                              item.days_before === 1
                                ? "danger"
                                : item.days_before === 3
                                  ? "warning"
                                  : "info"
                            }
                          >
                            {item.days_before}d before
                          </Badge>
                        )}
                        <span className="type-mono-num text-muted text-[10px]">
                          {format(new Date(item.remind_at), "MMM d, yyyy")}
                        </span>
                      </div>
                      <p className="text-foreground mt-1 text-xs leading-snug font-medium">
                        {item.title}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Mark reminder complete"
                        onClick={() => handleReminderAction(item.id, "completed")}
                      >
                        <Check className="text-accent h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Dismiss reminder"
                        onClick={() => handleReminderAction(item.id, "dismissed")}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="telegram" className="mt-4">
            <form onSubmit={handleSaveTelegram} className="flex flex-col gap-4">
              <div className="bg-subtle border-hairline rounded-lg border p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-foreground font-medium">Server Bot Token</span>
                  <Badge variant={telegramSettings.isBotConfigured ? "accent" : "warning"} dot>
                    {telegramSettings.isBotConfigured ? "Configured" : "Not Set in .env.local"}
                  </Badge>
                </div>
                <p className="text-muted mt-1 text-[11px]">
                  The bot token stays strictly on the server (
                  <code className="type-mono-num">TELEGRAM_BOT_TOKEN</code>).
                </p>
              </div>

              <FormField
                id="tg-chat-id"
                label="Your Telegram Chat ID"
                hint="Message @userinfobot on Telegram to get your numeric Chat ID."
              >
                <Input
                  id="tg-chat-id"
                  value={chatId}
                  onChange={(e) => setChatId(e.target.value)}
                  placeholder="e.g. 123456789"
                />
              </FormField>

              <label className="text-secondary flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  className="accent-emerald-500"
                  checked={telegramEnabled}
                  onChange={(e) => setTelegramEnabled(e.target.checked)}
                />
                <span>Send scheduled 7d/3d/1d deadline reminders to Telegram</span>
              </label>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button type="submit" variant="primary" loading={savingTelegram}>
                  Save Settings
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  loading={testingTelegram}
                  onClick={handleTestTelegram}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Send Test</span>
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DrawerContent>
    </Drawer>
  );
}
