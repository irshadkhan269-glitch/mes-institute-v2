import type { Permission } from "@/lib/auth";

export type AdminModuleKey =
  | "overview"
  | "students"
  | "enquiries"
  | "staff"
  | "courses"
  | "lessons"
  | "batches"
  | "live-classes"
  | "assessments"
  | "challenge"
  | "enrolments"
  | "payments"
  | "promotions"
  | "ipos"
  | "certificates"
  | "settings"
  | "audit";

export type AdminModule = {
  key: AdminModuleKey;
  label: string;
  href: string;
  group: "Overview" | "People" | "Academics" | "Operations" | "System";
  permission: Permission;
  /** feature flag that, when disabled, hides the module from navigation */
  flag?: string;
};

export const ADMIN_MODULES: AdminModule[] = [
  { key: "overview", label: "Overview", href: "/admin", group: "Overview", permission: "overview.view" },
  { key: "students", label: "Students", href: "/admin/students", group: "People", permission: "students.view" },
  { key: "enquiries", label: "Enquiries", href: "/admin/enquiries", group: "People", permission: "enquiries.view" },
  { key: "staff", label: "Staff", href: "/admin/staff", group: "People", permission: "staff.manage" },
  { key: "courses", label: "Courses", href: "/admin/courses", group: "Academics", permission: "courses.manage" },
  { key: "lessons", label: "Lessons", href: "/admin/lessons", group: "Academics", permission: "lessons.manage" },
  { key: "batches", label: "Batches", href: "/admin/batches", group: "Academics", permission: "batches.manage" },
  { key: "live-classes", label: "Live Classes", href: "/admin/live-classes", group: "Academics", permission: "live_classes.manage", flag: "module.live_classes" },
  { key: "assessments", label: "Assessments", href: "/admin/assessments", group: "Academics", permission: "assessments.manage", flag: "module.assessments" },
  { key: "challenge", label: "Challenge Logs", href: "/admin/challenge", group: "Academics", permission: "students.view", flag: "module.challenge" },
  { key: "enrolments", label: "Enrolments", href: "/admin/enrolments", group: "Operations", permission: "enrolments.manage" },
  { key: "payments", label: "Payments", href: "/admin/payments", group: "Operations", permission: "payments.view" },
  { key: "promotions", label: "Promotions", href: "/admin/promotions", group: "Operations", permission: "promotions.manage" },
  { key: "ipos", label: "IPO Alerts", href: "/admin/ipos", group: "Operations", permission: "ipo.manage" },
  { key: "certificates", label: "Certificates", href: "/admin/certificates", group: "Operations", permission: "certificates.manage", flag: "module.certificates" },
  { key: "settings", label: "Settings", href: "/admin/settings", group: "System", permission: "settings.manage" },
  { key: "audit", label: "Audit Log", href: "/admin/audit", group: "System", permission: "audit.view" },
];

export const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  instructor: "Instructor",
  support: "Support",
  office_manager: "Office Manager",
  senior_manager: "Senior Manager",
  manager: "Manager",
  team_lead: "Team Lead",
  member: "Team Member",
  student: "Student",
};
