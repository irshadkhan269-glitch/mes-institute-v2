import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { AdminPageHeader, DetailList, Panel, SelectField, StatusBadge, TextAreaField, TextField } from "@/components/admin/ui";
import { can, requireStaff } from "@/lib/auth";
import { getStaffDirectory } from "@/lib/admin/context";
import { humanize, toIstLocalInput } from "@/lib/admin/format";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { addLeadActivity, updateLead } from "../actions";

export const metadata = { title: "Enquiry" };
const STATUSES = ["new", "contacted", "follow_up", "qualified", "enrolled", "not_interested", "invalid"];

function describe(a: { type: string; body: string | null; meta: unknown }, staffName: Map<string, string>) {
  const m = (a.meta ?? {}) as Record<string, string | null>;
  if (a.type === "created") return `Enquiry received${m.channel ? ` via ${humanize(m.channel)}` : ""}${m.source ? ` (${m.source})` : ""}`;
  if (a.type === "status_change") return `Status: ${humanize(m.from)} → ${humanize(m.to)}`;
  if (a.type === "assignment") return `Assigned to ${m.to ? staffName.get(m.to) ?? "staff" : "nobody"}`;
  if (a.type === "follow_up") return m.to ? `Follow-up set for ${formatDateTime(m.to)}` : "Follow-up cleared";
  return a.body ?? humanize(a.type);
}

export default async function EnquiryDetailPage(props: PageProps<"/admin/enquiries/[id]">) {
  const access = await requireStaff("enquiries.view");
  const { id } = await props.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: lead }, { data: activities }, staff] = await Promise.all([
    supabase.from("leads").select("*").eq("id", id).maybeSingle(),
    supabase.from("lead_activities").select("id, type, body, meta, actor_id, created_at").eq("lead_id", id).order("created_at", { ascending: false }),
    getStaffDirectory(),
  ]);
  if (!lead) notFound();
  const staffName = new Map(staff.map((s) => [s.id, s.full_name || "Staff"]));
  const canEdit = can(access, "enquiries.manage");
  const attribution = (lead.attribution ?? {}) as Record<string, unknown>;

  return (
    <>
      <AdminPageHeader
        title={lead.full_name}
        description={
          <span className="flex items-center gap-2">
            <StatusBadge status={lead.status} /> <span className="mono text-[12px]">{lead.reference}</span>
          </span>
        }
        back={{ href: "/admin/enquiries", label: "Enquiries" }}
      />
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <Panel title="Enquiry">
            <DetailList
              items={[
                { label: "Mobile", value: lead.mobile ? <a href={`tel:${lead.mobile}`} className="text-brand hover:underline">{lead.mobile}</a> : "—" },
                { label: "Email", value: lead.email ? <a href={`mailto:${lead.email}`} className="text-brand hover:underline">{lead.email}</a> : "—" },
                { label: "Interest", value: humanize(lead.interest) },
                { label: "Experience", value: lead.experience ? humanize(lead.experience) : "—" },
                { label: "Channel", value: humanize(lead.channel) },
                { label: "Source", value: lead.source ?? "—" },
                { label: "Received", value: formatDateTime(lead.created_at) },
                { label: "Consent to contact", value: lead.consent ? `Yes · ${formatDateTime(lead.consent_at)}` : "Not recorded" },
                { label: "Last contacted", value: lead.last_contacted_at ? formatDateTime(lead.last_contacted_at) : "Not yet" },
                { label: "Assigned to", value: lead.assigned_to ? staffName.get(lead.assigned_to) ?? "Staff" : "Unassigned" },
              ]}
            />
            {lead.message && (
              <div className="mt-5">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">Message</p>
                <p className="mt-2 whitespace-pre-wrap rounded-xl bg-ink/[0.03] p-4 text-[14px] leading-relaxed text-fg/90">{lead.message}</p>
              </div>
            )}
            {Object.keys(attribution).length > 0 && (
              <p className="mono mt-4 break-all text-[11.5px] text-muted">
                Attribution: {Object.entries(attribution).map(([k, v]) => `${k}=${String(v)}`).join(" · ")}
              </p>
            )}
          </Panel>

          {canEdit && (
            <Panel title="Log activity">
              <ActionForm action={addLeadActivity} resetOnSuccess>
                <input type="hidden" name="lead_id" value={lead.id} />
                <div className="grid gap-3">
                  <SelectField id="act-type" name="type" label="Type" options={["note", "call", "email", "meeting"].map((t) => ({ value: t, label: humanize(t) }))} />
                  <TextAreaField id="act-body" name="body" label="Details" required minLength={2} maxLength={4000} />
                  <div>
                    <SubmitButton size="sm">Log activity</SubmitButton>
                  </div>
                </div>
              </ActionForm>
            </Panel>
          )}
        </div>

        <div className="space-y-6">
          {canEdit && (
            <Panel title="Status & follow-up">
              <ActionForm action={updateLead}>
                <input type="hidden" name="id" value={lead.id} />
                <div className="grid gap-4">
                  <SelectField id="l-status" name="status" label="Status" defaultValue={lead.status} options={STATUSES.map((s) => ({ value: s, label: humanize(s) }))} />
                  <SelectField id="l-assigned" name="assigned_to" label="Assigned to" defaultValue={lead.assigned_to ?? ""} placeholder="Unassigned" options={staff.filter((s) => s.is_active).map((s) => ({ value: s.id, label: s.full_name || "Staff" }))} />
                  <TextField id="l-follow" name="next_follow_up_at" type="datetime-local" label="Next follow-up (IST)" defaultValue={toIstLocalInput(lead.next_follow_up_at)} />
                  <div>
                    <SubmitButton>Update</SubmitButton>
                  </div>
                </div>
              </ActionForm>
            </Panel>
          )}

          <Panel title="Timeline" bodyClassName="p-0">
            {activities?.length ? (
              <ol className="divide-y divide-line">
                {activities.map((a) => (
                  <li key={a.id} className="px-5 py-3">
                    <p className="flex items-center justify-between gap-3 text-[11.5px] text-muted">
                      <span className="font-mono uppercase tracking-[0.12em]">{humanize(a.type)}</span>
                      <span>{formatDateTime(a.created_at)}</span>
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-[13.5px] text-fg/90">{describe(a, staffName)}</p>
                    <p className="mt-0.5 text-[11.5px] text-muted">{a.actor_id ? staffName.get(a.actor_id) ?? "Staff" : "System"}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="p-5 text-[13px] text-muted">No activity yet.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
