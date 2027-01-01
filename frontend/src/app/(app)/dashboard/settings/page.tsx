import PageHeading from "@/components/common/PageHeading";
import { Card, CardHeader } from "@/components/ui/card";
import PasswordForm from "@/features/settings/PasswordForm";
import ProfileForm from "@/features/settings/ProfileForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Settings" };

const SettingsPage = () => (
  <>
    <PageHeading title="Settings" description="Manage your account." />
    <div className="grid gap-6 @4xl/main:grid-cols-2">
      <Card className="space-y-4">
        <CardHeader
          title="Profile"
          description="Your name and the address you sign in with."
        />
        <ProfileForm />
      </Card>
      <Card className="space-y-4">
        <CardHeader
          title="Password"
          description="Changing it signs out your other devices."
        />
        <PasswordForm />
      </Card>
    </div>
  </>
);

export default SettingsPage;
