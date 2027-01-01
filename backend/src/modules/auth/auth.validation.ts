import { z } from "zod";
import { userNameSchema } from "../users/user.validation.js";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address").max(254));

const existingPassword = z.string().min(1, "Enter your password").max(200);

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/\d/, "Include a number")
  // bcrypt silently ignores everything after 72 bytes.
  .refine((value) => Buffer.byteLength(value) <= 72, "Use a shorter password");

export const registerSchema = z.object({
  name: userNameSchema,
  email: emailSchema,
  password: newPassword,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: existingPassword,
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: newPassword,
});

export const changePasswordSchema = z.object({
  currentPassword: existingPassword,
  newPassword,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
