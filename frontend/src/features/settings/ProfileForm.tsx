"use client";

import AppForm from "@/components/common/AppForm";
import TextField from "@/components/common/TextField";
import { showToast } from "@/components/feedback/showToast";
import {
  profileSchema,
  type ProfileValues,
} from "@/features/auth/auth.schemas";
import { useUpdateProfile } from "@/features/auth/auth.service";
import { useSignedInUser } from "@/features/auth/CurrentUserProvider";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";

const ProfileForm = () => {
  const user = useSignedInUser();
  const updateProfile = useUpdateProfile();
  const form = useForm({
    resolver: yupResolver(profileSchema),
    defaultValues: { name: user.name },
  });

  const onSubmit = (values: ProfileValues) =>
    updateProfile.mutate(values, {
      onSuccess: ({ name }) => {
        form.reset({ name });
        showToast("success", "Profile updated");
      },
      onError: (error) => showSubmitError(error, form.setError, ["name"]),
    });

  return (
    <AppForm
      form={form}
      onSubmit={onSubmit}
      submitLabel="Save changes"
      isBusy={updateProfile.isPending}
    >
      <TextField
        control={form.control}
        name="name"
        label="Name"
        autoComplete="name"
      />
      <div className="text-sm">
        <p className="font-medium">Email</p>
        <p className="mt-1 break-all text-(--text-secondary)">{user.email}</p>
      </div>
    </AppForm>
  );
};

export default ProfileForm;
