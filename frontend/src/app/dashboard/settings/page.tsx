"use client";

import { useAuth } from "@/lib/auth-context";
import { Card } from "@/components/ui/card";
import { SettingsForm } from "@/components/auth/settings-form";
import { ChangePasswordForm } from "@/components/auth/change-password-form";

export default function SettingsPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your profile and notification preferences.</p>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-foreground">Profile</h2>
        <div className="mt-4">
          <SettingsForm name={user.name} email={user.email} emailReminders={user.emailReminders} />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-semibold text-foreground">Password</h2>
        <div className="mt-4">
          <ChangePasswordForm />
        </div>
      </Card>
    </div>
  );
}
