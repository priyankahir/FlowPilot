import * as yup from "yup";

/** The same rules as the API, which remains the authority. */
const email = yup
  .string()
  .trim()
  .required("Enter your email address")
  .email("Enter a valid email address")
  .max(254, "Enter a valid email address");

const newPassword = yup
  .string()
  .required("Enter a password")
  .min(8, "Use at least 8 characters")
  .matches(/[a-z]/, "Include a lowercase letter")
  .matches(/[A-Z]/, "Include an uppercase letter")
  .matches(/\d/, "Include a number")
  .test(
    "max-bytes",
    "Use a shorter password",
    (value) => new TextEncoder().encode(value).length <= 72,
  );

export const PASSWORD_HINT =
  "At least 8 characters, with upper and lower case letters and a number.";

const name = yup
  .string()
  .trim()
  .required("Enter your name")
  .max(80, "Use at most 80 characters");

export const loginSchema = yup.object({
  email,
  password: yup.string().required("Enter your password"),
});

export const registerSchema = yup.object({
  name,
  email,
  password: newPassword,
});

export const forgotPasswordSchema = yup.object({ email });

export const resetPasswordSchema = yup.object({ password: newPassword });

export const profileSchema = yup.object({ name });

export const changePasswordSchema = yup.object({
  currentPassword: yup.string().required("Enter your current password"),
  newPassword,
});

export type LoginValues = yup.InferType<typeof loginSchema>;
export type RegisterValues = yup.InferType<typeof registerSchema>;
export type ForgotPasswordValues = yup.InferType<typeof forgotPasswordSchema>;
export type ResetPasswordValues = yup.InferType<typeof resetPasswordSchema>;
export type ProfileValues = yup.InferType<typeof profileSchema>;
export type ChangePasswordValues = yup.InferType<typeof changePasswordSchema>;
