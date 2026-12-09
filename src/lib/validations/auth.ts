import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Enter a valid email address");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Tell us your name").max(80, "Keep the name under 80 characters"),
  email,
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(72, "Keep the password under 72 characters"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
