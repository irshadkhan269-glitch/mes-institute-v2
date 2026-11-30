import { Alert } from "@/components/ui/alert";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, Disclosure, EmptyState, FormRow, SelectField, StatusBadge, Table, Td, TextField, Th, Tr } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { initials } from "@/lib/admin/format";
import { ROLE_LABEL } from "@/lib/admin/modules";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { grantExtraRole, inviteStaff, revokeExtraRole, setStaffActive, setStaffRole } from "./actions";

export const metadata = { title: "Staff" };
const STAFF_ROLES = ["super_admin", "admin", "instructor", "support", "office_manager", "senior_manager", "manager", "team_lead", "member"];

export default async function StaffPage() {
  const access = await requireStaff("staff.manage");
  const supabase = await createClient();
  const [{ data: staff, error }, { data: extra }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, phone, role, is_active, created_at").order("is_active", { ascending: false }).order("full_name"),
    supabase.from("user_roles").select("user_id, role_key"),
  ]);
  const isSuper = access.role === "super_admin";
  const grantable = STAFF_ROLES.filter((r) => isSuper || (r !== "super_admin" && r !== "admin"));
  const roleOptions = grantable.map((r) => ({ value: r, label: ROLE_LABEL[r] ?? r }));
  const canInvite = Boolean(createAdminClient());

  return (
    <>
      <AdminPageHeader title="Staff" description="Staff accounts, primary roles and additional role grants. What each role can do is set in Settings → Roles & permissions." />
      <Disclosure summary="Invite a staff member">
        {canInvite ? (
          <ActionForm action={inviteStaff} resetOnSuccess>
            <FormRow className="lg:grid-cols-[1fr_1fr_220px_auto] lg:items-end">
              <TextField id="inv-name" name="full_name" label="Full name" required maxLength={120} />
              <TextField id="inv-email" name="email" type="email" label="Work email" required />
              <SelectField id="inv-role" name="role" label="Role" defaultValue="instructor" options={roleOptions} />
              <SubmitButton>Send invite</SubmitButton>
            </FormRow>
            <p className="mt-3 text-[12.5px] text-muted">They receive an email link to set a password, then sign in at /login.</p>
          </ActionForm>
        ) : (
          <Alert tone="info" title="Invitations need the server key">
            Add SUPABASE_SERVICE_ROLE_KEY to the server environment to invite staff from here. Until then, create the user in Supabase Auth and set
            app_metadata <code className="mono">{`{"account_type":"staff","staff_role":"instructor"}`}</code> — the database creates their staff profile automatically.
          </Alert>
        )}
      </Disclosure>

      {error ? (
        <EmptyState title="Could not load staff" />
      ) : !staff?.length ? (
        <EmptyState title="No staff profiles visible" />
      ) : (
        <Table caption="Staff">
          <thead>
            <tr>
              <Th>Staff member</Th>
              <Th>Primary role</Th>
              <Th>Additional roles</Th>
              <Th>Status</Th>
              <Th align="right">Access</Th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => {
              const self = s.id === access.userId;
              const extras = (extra ?? []).filter((e) => e.user_id === s.id);
              const lockedAdmin = (s.role === "super_admin" || s.role === "admin") && !isSuper;
              return (
                <Tr key={s.id}>
                  <Td>
                    <span className="flex items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-[11px] text-fg/80">{initials(s.full_name)}</span>
                      <span className="min-w-0">
                        <span className="block text-fg">
                          {s.full_name || "Unnamed"} {self && <span className="text-[11px] text-brand">(you)</span>}
                        </span>
                        <span className="block text-[12px] text-muted">
                          {s.email} · since {formatDate(s.created_at)}
                        </span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    {self || lockedAdmin ? (
                      <span className="text-[13px] text-fg/90">{ROLE_LABEL[s.role] ?? s.role}</span>
                    ) : (
                      <ActionForm action={setStaffRole} compact>
                        <input type="hidden" name="id" value={s.id} />
                        <div className="flex items-end gap-1.5">
                          <SelectField id={`role-${s.id}`} name="role" label={<span className="sr-only">Role for {s.full_name}</span>} defaultValue={s.role} options={roleOptions} className="[&_label]:mb-0" />
                          <SubmitButton size="xs" variant="secondary">
                            Save
                          </SubmitButton>
                        </div>
                      </ActionForm>
                    )}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {extras.map((e) => (
                        <ActionForm key={e.role_key} action={revokeExtraRole} compact className="inline-block">
                          <input type="hidden" name="user_id" value={s.id} />
                          <input type="hidden" name="role_key" value={e.role_key} />
                          <span className="inline-flex items-center gap-1 rounded-full border border-line-strong py-0.5 pl-2.5 pr-1 text-[12px]">
                            {ROLE_LABEL[e.role_key] ?? e.role_key}
                            <SubmitButton size="xs" variant="ghost" className="h-5 px-1.5" confirm={`Remove ${ROLE_LABEL[e.role_key] ?? e.role_key} from ${s.full_name}?`}>
                              ×<span className="sr-only">Remove role</span>
                            </SubmitButton>
                          </span>
                        </ActionForm>
                      ))}
                      {!self && (
                        <details>
                          <summary className="cursor-pointer text-[12px] text-brand">Add</summary>
                          <ActionForm action={grantExtraRole} compact className="mt-2">
                            <input type="hidden" name="user_id" value={s.id} />
                            <div className="flex items-end gap-1.5">
                              <SelectField id={`extra-${s.id}`} name="role_key" label={<span className="sr-only">Additional role</span>} options={roleOptions.filter((r) => r.value !== s.role && !extras.some((e) => e.role_key === r.value))} className="[&_label]:mb-0" />
                              <SubmitButton size="xs">Grant</SubmitButton>
                            </div>
                          </ActionForm>
                        </details>
                      )}
                    </div>
                  </Td>
                  <Td>
                    <StatusBadge status={s.is_active ? "active" : "inactive"} />
                  </Td>
                  <Td align="right">
                    {!self && !lockedAdmin && (
                      <ActionForm action={setStaffActive} compact className="inline-block">
                        <input type="hidden" name="id" value={s.id} />
                        {s.is_active ? (
                          <SubmitButton size="xs" variant="danger" name="active" value="false" confirm={`Deactivate ${s.full_name}? They will lose admin access immediately.`}>
                            Deactivate
                          </SubmitButton>
                        ) : (
                          <SubmitButton size="xs" variant="secondary" name="active" value="true">
                            Reactivate
                          </SubmitButton>
                        )}
                      </ActionForm>
                    )}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
