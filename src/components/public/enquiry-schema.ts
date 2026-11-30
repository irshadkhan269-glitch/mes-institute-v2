import { z } from "zod";

export const INTERESTS = [
  { value: "bootcamp", label: "30-Day Practical Stock Market Bootcamp" },
  { value: "technical_analysis", label: "Technical Analysis" },
  { value: "live_classes", label: "Live classes & batches" },
  { value: "trading_lab", label: "Trading Practice Lab" },
  { value: "academy", label: "Student Academy & access" },
  { value: "general", label: "Something else" },
] as const;

export const EXPERIENCE = [
  { value: "new", label: "New to markets" },
  { value: "some", label: "Some experience" },
  { value: "experienced", label: "Experienced" },
] as const;

const interestValues: [string, ...string[]] = ["student_story", ...INTERESTS.map((i): string => i.value)];

/** Shared by the client form and the API route. */
export const enquirySchema = z
  .object({
    fullName: z.string().trim().min(2, "Please enter your full name").max(120, "Name is too long"),
    mobile: z
      .string()
      .trim()
      .max(20)
      .optional()
      .transform((v) => (v ? v.replace(/[^\d+]/g, "") : ""))
      .refine((v) => v === "" || /^\+?\d{10,15}$/.test(v), "Enter a valid mobile number (10–15 digits)"),
    email: z
      .string()
      .trim()
      .max(160)
      .optional()
      .transform((v) => v ?? "")
      .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address"),
    interest: z.enum(interestValues).default("general"),
    experience: z.string().trim().max(60).optional().default(""),
    message: z.string().trim().max(4000, "Message is too long").optional().default(""),
    consent: z.literal(true, { error: "Please agree so we can contact you" }),
    course: z.string().trim().max(60).optional(),
    // Honeypot: real people never see or fill this field.
    company: z.string().max(200).optional(),
  })
  .refine((d) => d.mobile !== "" || d.email !== "", {
    message: "Share a mobile number or an email so we can reply",
    path: ["mobile"],
  });

export type EnquiryInput = z.input<typeof enquirySchema>;
