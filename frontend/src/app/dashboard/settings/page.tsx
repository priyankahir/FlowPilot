import PageHeading from "@/components/common/PageHeading";
import { Card } from "@/components/ui/card";
import PasswordForm from "@/features/settings/PasswordForm";
import ProfileForm from "@/features/settings/ProfileForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Settings" };

const SettingsPage = () => (
  <>
    <PageHeading title="Settings" description="Manage your account." />
    <div className="max-w-xl space-y-6">
      <Card className="space-y-5">
        <h2 className="font-semibold">Profile</h2>
        <ProfileForm />
      </Card>
      <Card className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-semibold">Password</h2>
          <p className="text-sm text-(--text-secondary)">
            Changing it signs out your other devices.
          </p>
        </div>
        <PasswordForm />
      </Card>
    </div>
  </>
);

export default SettingsPage;
