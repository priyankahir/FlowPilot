import * as yup from "yup";

const name = yup.string().trim().max(100, "Use at most 100 characters");
const auditIntervalMinutes = yup.number().required("Choose an interval");

/** The API decides which addresses are valid, because it also has to visit them. */
export const addWebsiteSchema = yup.object({
  url: yup.string().trim().required("Enter the address of your website"),
  name: name.default(""),
  auditIntervalMinutes,
});

export const editWebsiteSchema = yup.object({
  name: name.required("Enter a name"),
  auditIntervalMinutes,
});

export type AddWebsiteValues = yup.InferType<typeof addWebsiteSchema>;
export type EditWebsiteValues = yup.InferType<typeof editWebsiteSchema>;
