import { z } from "zod";

export const emailSchema = z.email("Enter a valid email address").max(160);
export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters");

/** Indian mobile: accepts 10 digits or +91 / 91 prefixed; normalised to E.164. */
export const mobileSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+?91)?[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number")
  .transform((v) => "+91" + v.slice(-10));

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password").max(72),
  next: z.string().max(300).optional(),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  email: emailSchema,
  mobile: z
    .string()
    .trim()
    .max(20)
    .optional()
    .refine((v) => !v || /^(\+?91)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, "")), "Enter a valid 10-digit Indian mobile number"),
  password: passwordSchema,
  terms: z.literal(true, { error: "Please accept the terms to continue" }),
  next: z.string().max(300).optional(),
});

export const otpRequestSchema = z.object({ mobile: mobileSchema });
export const otpVerifySchema = z.object({
  mobile: mobileSchema,
  token: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
  next: z.string().max(300).optional(),
});

/** Code emailed by Supabase (six digits by default; up to eight if the project setting is raised). */
export const emailCodeSchema = z.string().trim().regex(/^\d{6,8}$/, "Enter the code from the email");
export const emailOtpRequestSchema = z.object({ email: emailSchema });
export const emailOtpVerifySchema = z.object({ email: emailSchema, token: emailCodeSchema, next: z.string().max(300).optional() });

export const forgotSchema = z.object({ email: emailSchema });
export const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });

export type LoginInput = z.input<typeof loginSchema>;
export type RegisterInput = z.input<typeof registerSchema>;

/** 0–4 heuristic score for the strength hint (never a substitute for server rules). */
export function passwordScore(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
