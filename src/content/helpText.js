/** In-app help copy — keep concise; full journey in docs/10-Lead-Pipeline-User-Journey.md */

export const help = {
  leadsOverview:
    'Scoped list of leads you may access. Use filters, then open a row for follow-up, stage changes, and conversion.',
  leadGeneration:
    'Capture a new prospect: name, source, stage, and any custom fields. The creator becomes owner unless a supervisor assigns otherwise.',
  leadPipelineStage:
    'Current stage reflects pipeline position. Changing stage updates the stale-task clock and reporting funnel.',
  leadFollowUp:
    'Channel = platform (Phone, Facebook, Viber, Email, …). Contact method = how you touched them (Call, Email, SMS/Message, Meeting). Outcome and next follow-up reset the stale alert.',
  leadStale:
    'If stage or engagement is unchanged longer than the system threshold (Settings), the lead appears as stale on the dashboard.',
  leadCustomFields:
    'Extra columns come from CRM field definitions (admin/DB). Values are stored per lead in custom_fields JSON.',
  leadOrganizationType:
    'Organization type is who the buyer is (e.g. Private School). Customer segment is optional size band (SME, Enterprise). Lead source is how they heard about you — set by sales on capture.',
  leadSource:
    'Lead source is the marketing/sales channel (Referrals, Website, Events). Removing an option in Settings does not erase stored values on existing leads; update the lead or restore the option if you see a legacy hint.',
  ssoProvisioning:
    'Who may use this screen: Admin, CEO, and Senior Management (continuity actors). They assign Microsoft SSO and Staff users to operational CRM roles and teams (e.g. Sales, Marketing, Customer Service). What this screen does not do: it does not grant System Admin privileges—Settings and the Admin Console stay separate. Users who already have the Admin or CEO role cannot be changed here by non-Admin continuity actors (the API enforces this too). Source of truth: MSS-HRM employee onboarding will eventually drive CRM access level (none, limited, or full); treat this queue as interim / exception handling until then. Customers: create only by converting a Lead (Leads → open lead → Convert)—never via an Add Customer action on this page.',
  reverbInbox:
    'Inbox lists omnichannel threads (ConvyMes / Outlook mirror), not every Mail.Read folder. Lead email uses Microsoft 365 send from the lead page. Reverb refreshes inbox when webhooks arrive.',
  adminConsole:
    'Operational snapshot: users awaiting assignment, SSO toggles, and realtime (Reverb) status. Deep config lives under System Settings.',
  inboxAccessSettings:
    'Controls who sees the Inbox menu and may use inbox APIs. Only roles defined as inbox-capable in the product can be enabled. After saving, CRM users refocus this tab or reload to refresh the Inbox menu (session is updated automatically).',
  productsNameSearch:
    'Type at least three characters in the Name column search. Use spaces for multiple keywords; every keyword must appear in the product or service name.',
};
