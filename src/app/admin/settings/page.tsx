import { Check, Minus } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, Panel, StatusBadge, Table, Td, Th, Tr } from "@/components/admin/ui";
import { NativeSelect } from "@/components/ui/input";
import { requireStaff } from "@/lib/auth";
import { humanize } from "@/lib/admin/format";
import { integrationStatus } from "@/lib/integrations";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDateTime } from "@/lib/utils";
import { togglePermission, updateFlag } from "./actions";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireStaff("settings.manage");
  const supabase = await createClient();
  const [{ data: roles }, { data: permissions }, { data: grants }, { data: flags }] = await Promise.all([
    supabase.from("roles").select("key, name, is_staff, sort_order").order("sort_order"),
    supabase.from("permissions").select("key, module, description").order("module").order("key"),
    supabase.from("role_permissions").select("role_key, permission_key"),
    supabase.from("feature_flags").select("*").order("key"),
  ]);
  const staffRoles = (roles ?? []).filter((r) => r.is_staff && r.key !== "super_admin");
  const granted = new Set((grants ?? []).map((g) => `${g.role_key}:${g.permission_key}`));
  const integrations = integrationStatus();

  return (
    <>
      <AdminPageHeader title="Settings" description="Super Admin controls: what each role can do, which modules are switched on, and which integrations are connected." />

      <Panel id="permissions" title="Roles & permissions" description="Changes apply immediately, server-side and in database Row Level Security. Super Admin always has every permission." bodyClassName="p-0">
        <Table caption="Role permission matrix" className="rounded-none border-0">
          <thead>
            <tr>
              <Th className="sticky left-0 z-10 bg-card">Permission</Th>
              <Th align="center">Super Admin</Th>
              {staffRoles.map((r) => (
                <Th key={r.key} align="center" className="whitespace-nowrap">
                  {r.name}
                </Th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(permissions ?? []).map((perm) => (
              <Tr key={perm.key}>
                <Td className="sticky left-0 z-10 bg-card">
                  <span className="mono block text-[12px] text-fg">{perm.key}</span>
                  <span className="block text-[11.5px] text-muted">{perm.description}</span>
                </Td>
                <Td align="center">
                  <Check className="mx-auto size-4 text-brand/60" aria-label="Always granted" />
                </Td>
                {staffRoles.map((r) => {
                  const on = granted.has(`${r.key}:${perm.key}`);
                  return (
                    <Td key={r.key} align="center" className="py-2">
                      <ActionForm action={togglePermission} compact silentSuccess>
                        <input type="hidden" name="role_key" value={r.key} />
                        <input type="hidden" name="permission_key" value={perm.key} />
                        <input type="hidden" name="grant" value={on ? "false" : "true"} />
                        <SubmitButton
                          size="xs"
                          variant={on ? "primary" : "ghost"}
                          className={cn("size-8 rounded-lg p-0", !on && "border border-line-strong")}
                          title={`${on ? "Revoke" : "Grant"} ${perm.key} ${on ? "from" : "to"} ${r.name}`}
                          confirm={perm.key === "settings.manage" || perm.key === "staff.manage" ? `${on ? "Revoke" : "Grant"} ${perm.key} ${on ? "from" : "to"} ${r.name}?` : undefined}
                        >
                          {on ? <Check className="size-4" aria-hidden /> : <Minus className="size-3.5 opacity-40" aria-hidden />}
                          <span className="sr-only">{`${on ? "Granted — revoke" : "Not granted — grant"} ${perm.key} for ${r.name}`}</span>
                        </SubmitButton>
                      </ActionForm>
                    </Td>
                  );
                })}
              </Tr>
            ))}
          </tbody>
        </Table>
      </Panel>

      <Panel id="modules" title="Modules & feature flags" description="Switch features on or off for the website, academy and admin. Disabled modules are hidden from navigation." className="mt-6" bodyClassName="p-0">
        <ul className="divide-y divide-line">
          {(flags ?? []).map((flag) => (
            <li key={flag.key} className="px-5 py-4">
              <ActionForm action={updateFlag} compact>
                <input type="hidden" name="key" value={flag.key} />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="mono text-[12.5px] text-fg">{flag.key}</p>
                    <p className="text-[13px] text-muted">{flag.description}</p>
                    <p className="text-[11.5px] text-muted">Updated {formatDateTime(flag.updated_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={flag.enabled ? "active" : "inactive"} label={flag.enabled ? "On" : "Off"} />
                    <label className="sr-only" htmlFor={`aud-${flag.key}`}>
                      Audience for {flag.key}
                    </label>
                    <NativeSelect id={`aud-${flag.key}`} name="audience" defaultValue={flag.audience} className="h-8 w-auto rounded-lg px-2.5 pr-8 text-[12.5px]">
                      {["all", "staff", "students"].map((a) => (
                        <option key={a} value={a}>
                          {humanize(a)}
                        </option>
                      ))}
                    </NativeSelect>
                    <SubmitButton size="xs" variant={flag.enabled ? "secondary" : "primary"} name="enabled" value={flag.enabled ? "false" : "true"}>
                      {flag.enabled ? "Turn off" : "Turn on"}
                    </SubmitButton>
                    <SubmitButton size="xs" variant="ghost" name="enabled" value={flag.enabled ? "true" : "false"}>
                      Save audience
                    </SubmitButton>
                  </div>
                </div>
              </ActionForm>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel id="integrations" title="Integrations" description="Connection status only. Secrets live in server environment variables and are never shown here. Integrations stay inactive until valid credentials are present." className="mt-6" bodyClassName="p-0">
        <Table caption="Integration status" className="rounded-none border-0">
          <thead>
            <tr>
              <Th>Integration</Th>
              <Th>Status</Th>
              <Th>Environment variables</Th>
              <Th>Notes</Th>
            </tr>
          </thead>
          <tbody>
            {integrations.map((i) => (
              <Tr key={i.key}>
                <Td className="text-fg">{i.label}</Td>
                <Td>
                  <StatusBadge status={i.configured ? "active" : "pending"} label={i.configured ? "Configured" : "Not configured"} />
                </Td>
                <Td className="mono text-[11.5px] text-muted">{i.requiredEnv.length ? i.requiredEnv.join(", ") : "—"}</Td>
                <Td className="text-[12.5px] text-muted">{i.note ?? ""}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Panel>
    </>
  );
}
