import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(1, "Enter your email")
  .toLowerCase()
  .email("Enter a valid email, like name@example.com");

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  // Supabase's limit is 72 bytes, and a Bangla letter takes three.
  .refine((v) => new TextEncoder().encode(v).length <= 72, { error: "That password is too long. Try a shorter one." });

const confirmPassword = z.string().min(1, "Enter the new password again");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword,
    confirmPassword,
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    error: "The new passwords don’t match",
    path: ["confirmPassword"],
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    error: "Pick a password you aren’t using now",
    path: ["newPassword"],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ newPassword, confirmPassword })
  .refine((v) => v.newPassword === v.confirmPassword, {
    error: "The new passwords don’t match",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
