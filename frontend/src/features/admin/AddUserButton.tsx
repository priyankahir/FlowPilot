"use client";

import AppDialog from "@/components/common/AppDialog";
import AppForm from "@/components/common/AppForm";
import TextField from "@/components/common/TextField";
import { Button } from "@/components/ui/button";
import { RadioCard } from "@/components/ui/radio-card";
import type { CurrentUser } from "@/features/auth/auth.service";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import { useInviteUser, type Invitation, type NewUser } from "./admin.service";
import InvitationLink from "./InvitationLink";

const ROLES: { value: CurrentUser["role"]; label: string; text: string }[] = [
  {
    value: "user",
    label: "User",
    text: "Starts on Free and sees only their own websites",
  },
  {
    value: "admin",
    label: "Admin",
    text: "Manages everybody and has every feature without a plan",
  },
];

const schema = yup.object({
  name: yup
    .string()
    .trim()
    .required("Enter a name")
    .max(80, "Use at most 80 characters"),
  email: yup
    .string()
    .trim()
    .required("Enter an email address")
    .email("Enter a valid email address")
    .max(254, "Enter a valid email address"),
  role: yup
    .string()
    .oneOf(["user", "admin"] as const)
    .required(),
});

type AddUserFormProps = { onAdded: (invitation: Invitation) => void };

const AddUserForm = ({ onAdded }: AddUserFormProps) => {
  const inviteUser = useInviteUser();
  const form = useForm<NewUser>({
    resolver: yupResolver(schema),
    defaultValues: { name: "", email: "", role: "user" },
  });

  return (
    <AppForm
      form={form}
      onSubmit={(values) =>
        inviteUser.mutate(values, {
          onSuccess: onAdded,
          onError: (error) =>
            showSubmitError(error, form.setError, ["name", "email"]),
        })
      }
      submitLabel="Create account"
      isBusy={inviteUser.isPending}
      fullWidth
    >
      <TextField
        control={form.control}
        name="name"
        label="Name"
        placeholder="e.g. Asha Mehta"
        autoComplete="off"
      />
      <TextField
        control={form.control}
        name="email"
        label="Email"
        type="email"
        placeholder="name@example.com"
        autoComplete="off"
      />
      <fieldset className="space-y-2">
        <legend className="mb-2 font-medium">Role</legend>
        {ROLES.map((role) => (
          <RadioCard key={role.value} {...role} {...form.register("role")} />
        ))}
      </fieldset>
    </AppForm>
  );
};

const AddUserButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);

  const open = () => {
    setInvitation(null);
    setIsOpen(true);
  };
  const close = () => setIsOpen(false);

  return (
    <>
      <Button leftIcon={UserPlus} onClick={open}>
        Add user
      </Button>
      <AppDialog
        isOpen={isOpen}
        onClose={close}
        title={invitation ? "Account created" : "Add a user"}
      >
        {invitation ? (
          <InvitationLink invitation={invitation} onClose={close} />
        ) : (
          <AddUserForm onAdded={setInvitation} />
        )}
      </AppDialog>
    </>
  );
};

export default AddUserButton;
