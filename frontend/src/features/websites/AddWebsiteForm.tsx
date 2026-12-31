"use client";

import AppForm from "@/components/common/AppForm";
import LoadError from "@/components/common/LoadError";
import TextField from "@/components/common/TextField";
import { showToast } from "@/components/feedback/showToast";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getWebsitePath } from "@/constants/routePaths";
import { useSubscription, type Plan } from "@/features/billing/billing.service";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import AuditIntervalField, {
  DEFAULT_AUDIT_INTERVAL,
} from "./AuditIntervalField";
import { addWebsiteSchema, type AddWebsiteValues } from "./websites.schemas";
import { useAddWebsite } from "./websites.service";

const WebsiteFields = ({ plan }: { plan: Plan }) => {
  const router = useRouter();
  const addWebsite = useAddWebsite();
  const form = useForm({
    resolver: yupResolver(addWebsiteSchema),
    defaultValues: {
      url: "",
      name: "",
      auditIntervalMinutes: DEFAULT_AUDIT_INTERVAL,
    },
  });

  const onSubmit = (values: AddWebsiteValues) =>
    addWebsite.mutate(values, {
      onSuccess: ({ id, name }) => {
        showToast("success", `${name} added`);
        router.replace(getWebsitePath(id));
      },
      onError: (error) =>
        showSubmitError(error, form.setError, [
          "url",
          "name",
          "auditIntervalMinutes",
        ]),
    });

  return (
    <AppForm
      form={form}
      onSubmit={onSubmit}
      submitLabel="Add website"
      isBusy={addWebsite.isPending}
    >
      <TextField
        control={form.control}
        name="url"
        label="Address"
        placeholder="example.com"
        inputMode="url"
        autoComplete="url"
        autoCapitalize="none"
        spellCheck={false}
      />
      <TextField
        control={form.control}
        name="name"
        label="Name"
        hint="Optional. The address is used when this is empty."
        autoComplete="off"
      />
      <AuditIntervalField
        control={form.control}
        name="auditIntervalMinutes"
        plan={plan}
      />
    </AppForm>
  );
};

const AddWebsiteForm = () => {
  const { data, error, isFetching, refetch } = useSubscription();

  return (
    <Card className="max-w-lg">
      {data ? (
        <WebsiteFields plan={data.plan} />
      ) : error ? (
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      ) : (
        <Skeleton className="h-72" />
      )}
    </Card>
  );
};

export default AddWebsiteForm;
