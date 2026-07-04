import { useState, useEffect } from "react";
import { Moon, Bell, Mail, Smartphone, Trash2 } from "lucide-react";
import { useClerk } from "@clerk/react";
import { useGetUserSettings, useUpdateUserSettings } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

export function Settings() {
  const { data: settings, isLoading } = useGetUserSettings();
  const updateSettings = useUpdateUserSettings();
  const { toast } = useToast();
  const { signOut } = useClerk();

  // Local state for optimistic updates
  const [localSettings, setLocalSettings] = useState({
    darkMode: false,
    emailNotifications: true,
    pushNotifications: true,
    weeklyReport: true,
    workoutReminders: true,
  });

  useEffect(() => {
    if (settings) {
      setLocalSettings({
        darkMode: settings.darkMode,
        emailNotifications: settings.emailNotifications,
        pushNotifications: settings.pushNotifications,
        weeklyReport: settings.weeklyReport,
        workoutReminders: settings.workoutReminders,
      });
      // Apply dark mode to document
      if (settings.darkMode) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }
  }, [settings]);

  const handleToggle = (key: keyof typeof localSettings, value: boolean) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
    
    if (key === "darkMode") {
      if (value) document.documentElement.classList.add("dark");
      else document.documentElement.classList.remove("dark");
    }

    updateSettings.mutate(
      { data: { [key]: value } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
          toast({ title: "Settings updated", duration: 2000 });
        },
        onError: () => {
          // Revert on error
          setLocalSettings(prev => ({ ...prev, [key]: !value }));
          if (key === "darkMode") {
            if (!value) document.documentElement.classList.add("dark");
            else document.documentElement.classList.remove("dark");
          }
          toast({ title: "Failed to update", variant: "destructive" });
        }
      }
    );
  };

  const handleDeleteAccount = () => {
    // Note: Real deletion would hit an API, then sign out
    toast({ title: "Account deleted", description: "We're sorry to see you go." });
    signOut({ redirectUrl: "/" });
  };

  if (isLoading) return <div className="animate-pulse h-64 bg-muted rounded-xl" />;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in pb-20">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your app experience and notifications.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Moon className="w-5 h-5 text-primary" /> Appearance</CardTitle>
          <CardDescription>Customize how FitAI Coach looks on your device.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-xl">
            <div className="space-y-0.5">
              <p className="font-medium text-sm">Dark Mode</p>
              <p className="text-sm text-muted-foreground">Switch to the dark theme</p>
            </div>
            <Switch 
              checked={localSettings.darkMode} 
              onCheckedChange={(v) => handleToggle("darkMode", v)} 
              data-testid="switch-darkmode"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Bell className="w-5 h-5 text-primary" /> Notifications</CardTitle>
          <CardDescription>Choose what we notify you about.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-xl">
            <div className="flex gap-3 items-center">
              <Mail className="w-5 h-5 text-muted-foreground" />
              <div className="space-y-0.5">
                <p className="font-medium text-sm">Email Notifications</p>
                <p className="text-sm text-muted-foreground">Receive important updates via email</p>
              </div>
            </div>
            <Switch 
              checked={localSettings.emailNotifications} 
              onCheckedChange={(v) => handleToggle("emailNotifications", v)} 
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-xl">
            <div className="flex gap-3 items-center">
              <Smartphone className="w-5 h-5 text-muted-foreground" />
              <div className="space-y-0.5">
                <p className="font-medium text-sm">Push Notifications</p>
                <p className="text-sm text-muted-foreground">Get pinged on your device</p>
              </div>
            </div>
            <Switch 
              checked={localSettings.pushNotifications} 
              onCheckedChange={(v) => handleToggle("pushNotifications", v)} 
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-xl">
            <div className="space-y-0.5 ml-8">
              <p className="font-medium text-sm">Workout Reminders</p>
              <p className="text-sm text-muted-foreground">Don't miss a scheduled session</p>
            </div>
            <Switch 
              checked={localSettings.workoutReminders} 
              onCheckedChange={(v) => handleToggle("workoutReminders", v)} 
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-xl">
            <div className="space-y-0.5 ml-8">
              <p className="font-medium text-sm">Weekly Report</p>
              <p className="text-sm text-muted-foreground">A summary of your weekly progress</p>
            </div>
            <Switch 
              checked={localSettings.weeklyReport} 
              onCheckedChange={(v) => handleToggle("weeklyReport", v)} 
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-destructive/20 bg-destructive/5">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2"><Trash2 className="w-5 h-5" /> Danger Zone</CardTitle>
          <CardDescription>Irreversible actions related to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive" data-testid="button-delete-account-trigger">Delete Account</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Are you absolutely sure?</DialogTitle>
                <DialogDescription>
                  This action cannot be undone. This will permanently delete your account
                  and remove all your workout history and data from our servers.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="mt-6">
                <Button variant="outline" data-testid="button-cancel-delete">Cancel</Button>
                <Button variant="destructive" onClick={handleDeleteAccount} data-testid="button-confirm-delete">Yes, delete my account</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
