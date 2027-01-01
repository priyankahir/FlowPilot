"use client";

import AppForm from "@/components/common/AppForm";
import TextField from "@/components/common/TextField";
import { showToast } from "@/components/feedback/showToast";
import { FormRow } from "@/components/ui/form";
import type { Plan } from "@/features/billing/billing.service";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import AuditIntervalField from "./AuditIntervalField";
import { editWebsiteSchema, type EditWebsiteValues } from "./websites.schemas";
import { useUpdateWebsite, type Website } from "./websites.service";

const EditWebsiteForm = ({
  website,
  plan,
}: {
  website: Website;
  plan: Plan;
}) => {
  const updateWebsite = useUpdateWebsite(website.id);
  const form = useForm({
    resolver: yupResolver(editWebsiteSchema),
    defaultValues: {
      name: website.name,
      auditIntervalMinutes: website.auditIntervalMinutes,
    },
  });

  const onSubmit = (values: EditWebsiteValues) =>
    updateWebsite.mutate(values, {
      onSuccess: ({ name, auditIntervalMinutes }) => {
        form.reset({ name, auditIntervalMinutes });
        showToast("success", "Website updated");
      },
      onError: (error) =>
        showSubmitError(error, form.setError, ["name", "auditIntervalMinutes"]),
    });

  return (
    <AppForm
      form={form}
      onSubmit={onSubmit}
      submitLabel="Save changes"
      submitVariant="outline"
      isBusy={updateWebsite.isPending}
    >
      <FormRow>
        <TextField
          control={form.control}
          name="name"
          label="Name"
          placeholder="e.g. Online shop"
          autoComplete="off"
        />
        <AuditIntervalField
          control={form.control}
          name="auditIntervalMinutes"
          plan={plan}
        />
      </FormRow>
    </AppForm>
  );
};

export default EditWebsiteForm;
