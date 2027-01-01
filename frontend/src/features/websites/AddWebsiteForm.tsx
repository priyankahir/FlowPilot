"use client";

import AppForm from "@/components/common/AppForm";
import LoadError from "@/components/common/LoadError";
import PageColumns from "@/components/common/PageColumns";
import TextField from "@/components/common/TextField";
import { showToast } from "@/components/feedback/showToast";
import { Card } from "@/components/ui/card";
import { FormRow } from "@/components/ui/form";
import { CardSkeleton } from "@/components/ui/skeleton";
import { getWebsitePath } from "@/constants/routePaths";
import { useSubscription, type Plan } from "@/features/billing/billing.service";
import { showSubmitError } from "@/lib/apiError";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import AuditIntervalField, {
  DEFAULT_AUDIT_INTERVAL,
} from "./AuditIntervalField";
import PlanLimits from "./PlanLimits";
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
      <FormRow>
        <TextField
          control={form.control}
          name="name"
          label="Name"
          placeholder="e.g. Online shop"
          hint="Optional. The address is used when this is empty."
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

const AddWebsiteForm = () => {
  const { data, error, isFetching, refetch } = useSubscription();

  if (error && !data) {
    return (
      <Card>
        <LoadError error={error} onRetry={refetch} isRetrying={isFetching} />
      </Card>
    );
  }

  return data ? (
    <PageColumns>
      <Card>
        <WebsiteFields plan={data.plan} />
      </Card>
      <PlanLimits plan={data.plan} />
    </PageColumns>
  ) : (
    <PageColumns role="status" aria-label="Loading your plan">
      <CardSkeleton className="h-97 @xl/main:h-72" />
      <CardSkeleton className="h-72 @xl/main:h-48 @4xl/main:h-72" />
    </PageColumns>
  );
};

export default AddWebsiteForm;
