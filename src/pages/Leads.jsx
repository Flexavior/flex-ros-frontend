import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client.js';
import HelpIcon from '../components/HelpIcon.jsx';
import LeadJourneyGuide from '../components/LeadJourneyGuide.jsx';
import PicklistSelect from '../components/PicklistSelect.jsx';
import ListPagination from '../components/ListPagination.jsx';
import ListSearchInput from '../components/ListSearchInput.jsx';
import ListTablePlaceholder from '../components/ListTablePlaceholder.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { leadListEmptyMessage } from '../utils/crmListEmptyMessages.js';
import { listMetaFromResponse } from '../utils/listPagination.js';
import { help } from '../content/helpText.js';
import { isFieldRequired, validateRequiredFields } from '../utils/leadForm.js';

function formatLeadCustomValue(lead, field) {
  const raw = lead.custom_fields?.[field.field_key];
  if (raw === null || raw === undefined || raw === '') return '—';
  if (field.field_type === 'boolean') return raw ? 'Yes' : 'No';
  return String(raw);
}

function stripEmptyFields(payload) {
  const out = { ...payload };
  Object.keys(out).forEach((key) => {
    if (key === 'custom_fields') return;
    const v = out[key];
    if (v === '' || v === null || v === undefined) {
      delete out[key];
    }
  });
  if (out.custom_fields && Object.keys(out.custom_fields).length === 0) {
    delete out.custom_fields;
  }
  return out;
}

function formatLeadSaveError(err) {
  const data = err.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors).flat().find(Boolean);
    if (first) return String(first);
  }
  return data?.message || 'Could not save lead.';
}

export default function Leads() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [leads, setLeads] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [schema, setSchema] = useState({ picklists: {}, required_fields: { create: [], capture: [] }, custom_fields: { lead: [] } });
  const [statusFilter, setStatusFilter] = useState(searchParams.get('stage') || '');
  const [sourceFilter, setSourceFilter] = useState('');
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    lead_source: '',
    current_stage: '',
    product_interest: '',
    organization_type: '',
    customer_segment: '',
    industry: '',
    geo_location: '',
    interest_level: '',
    buying_timeline: '',
    notes: '',
    custom_fields: {},
  });
  const [error, setError] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [meta, setMeta] = useState(null);
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [saving, setSaving] = useState(false);
  const stageQuery = searchParams.get('stage') || '';

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchDraft.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchDraft]);

  useEffect(() => { setPage(1); }, [search]);

  useEffect(() => {
    setStatusFilter(stageQuery);
  }, [stageQuery]);

  const updateStageFilter = (stage) => {
    setStatusFilter(stage);
    const next = new URLSearchParams(searchParams);
    if (stage) next.set('stage', stage);
    else next.delete('stage');
    setSearchParams(next, { replace: true });
  };

  const load = () => {
    const params = { page, per_page: perPage };
    if (statusFilter) params.current_stage = statusFilter;
    if (sourceFilter) params.lead_source = sourceFilter;
    const q = search.trim();
    if (q) params.q = q;

    setListLoading(true);
    setListError(null);
    api.get('/leads', { params })
      .then((res) => {
        setLeads(res.data.data || []);
        setMeta(listMetaFromResponse(res.data));
      })
      .catch((err) => {
        setListError(err.response?.data?.message || 'Failed to load leads. Try again.');
      })
      .finally(() => setListLoading(false));
  };

  useEffect(() => {
    api.get('/leads/schema')
      .then((res) => {
        const nextSchema = res.data || { picklists: {}, custom_fields: { lead: [] } };
        setSchema(nextSchema);
        setForm((prev) => ({
          ...prev,
          lead_source: prev.lead_source || (nextSchema.picklists?.lead_source?.[0] || ''),
          current_stage: prev.current_stage || (nextSchema.picklists?.current_stage?.[0] || ''),
          organization_type: prev.organization_type || (nextSchema.picklists?.organization_type?.[0] || ''),
          product_interest: prev.product_interest || (nextSchema.picklists?.product_interest?.[0] || ''),
        }));
      })
      .catch(() => {});
  }, []);

  useEffect(load, [statusFilter, sourceFilter, page, perPage, search]);

  useEffect(() => { setPage(1); }, [statusFilter, sourceFilter]);

  useEffect(() => {
    api.get('/dashboard/metrics')
      .then((res) => setMetrics(res.data))
      .catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);
    const required = schema.required_fields?.create || ['name', 'lead_source', 'current_stage', 'organization_type', 'product_interest'];
    const missingMsg = validateRequiredFields(form, required);
    if (missingMsg) {
      setError(missingMsg);
      setSaving(false);
      return;
    }
    try {
      const res = await api.post('/leads', stripEmptyFields(form));
      const leadId = res.data?.id;
      setShowForm(false);
      if (leadId) {
        navigate(`/leads/${leadId}`, { replace: true });
        return;
      }
      load();
    } catch (err) {
      setError(formatLeadSaveError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="page-title">
          Leads
          <HelpIcon text={help.leadsOverview} title="Leads list" label="Help: leads list" />
        </h1>
        <button onClick={() => setShowForm(!showForm)}>{showForm ? 'Close' : '+ New Lead'}</button>
      </div>

      {metrics && (
        <div className="leads-kpi-strip" aria-label="Lead pipeline summary">
          <div className="grid cols-4 leads-kpi-grid">
            <div className="card kpi kpi-compact">
              <div className="kpi-label">Open leads</div>
              <div className="kpi-value">{metrics.leads?.open ?? 0}</div>
            </div>
            <div className="card kpi kpi-compact">
              <div className="kpi-label">Conversion</div>
              <div className="kpi-value">{metrics.conversion_rate ?? 0}%</div>
            </div>
            <div className="card kpi kpi-compact">
              <div className="kpi-label">Stale</div>
              <div className="kpi-value">{metrics.stale_tasks?.count ?? 0}</div>
              <HelpIcon text={help.leadStale} title="Stale leads" label="Help: stale leads" />
            </div>
            <div className="card kpi kpi-compact">
              <div className="kpi-label">Appointments (7d)</div>
              <div className="kpi-value">{metrics.appointments_this_week ?? 0}</div>
            </div>
          </div>
        </div>
      )}

      <LeadJourneyGuide />

      {showForm && (
        <form className="card" onSubmit={submit}>
          <h3 className="form-section-title">
            New lead
            <HelpIcon text={help.leadGeneration} title="Create lead" label="Help: create lead" />
          </h3>
          <div className="grid cols-3">
            <div className="form-row">
              <label>Name<span className="field-required" aria-hidden="true"> *</span></label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-row"><label>Company</label>
              <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div>
            <div className="form-row"><label>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="form-row"><label>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <PicklistSelect
              label="Lead Source"
              value={form.lead_source}
              options={schema.picklists?.lead_source}
              allowEmpty={false}
              required={isFieldRequired(schema, 'create', 'lead_source')}
              onChange={(v) => setForm({ ...form, lead_source: v })}
            />
            <PicklistSelect
              label="Current Stage"
              value={form.current_stage}
              options={schema.picklists?.current_stage}
              allowEmpty={false}
              required={isFieldRequired(schema, 'create', 'current_stage')}
              onChange={(v) => setForm({ ...form, current_stage: v })}
            />
            <PicklistSelect
              label="Organization type"
              value={form.organization_type}
              options={schema.picklists?.organization_type}
              allowEmpty={false}
              required={isFieldRequired(schema, 'create', 'organization_type')}
              onChange={(v) => setForm({ ...form, organization_type: v })}
            />
            <PicklistSelect
              label="Product interest"
              value={form.product_interest}
              options={schema.picklists?.product_interest}
              allowEmpty={false}
              required={isFieldRequired(schema, 'create', 'product_interest')}
              onChange={(v) => setForm({ ...form, product_interest: v })}
            />
            <PicklistSelect
              label="Customer segment (optional)"
              value={form.customer_segment}
              options={schema.picklists?.customer_segment}
              onChange={(v) => setForm({ ...form, customer_segment: v })}
            />
            <PicklistSelect
              label="Industry"
              value={form.industry}
              options={schema.picklists?.industry}
              onChange={(v) => setForm({ ...form, industry: v })}
            />
            <PicklistSelect
              label="Geo location"
              value={form.geo_location}
              options={schema.picklists?.geo_location}
              onChange={(v) => setForm({ ...form, geo_location: v })}
            />
            <PicklistSelect
              label="Potential (yield)"
              value={form.interest_level}
              options={schema.picklists?.interest_level}
              onChange={(v) => setForm({ ...form, interest_level: v })}
            />
            <PicklistSelect
              label="Buying timeline"
              value={form.buying_timeline}
              options={schema.picklists?.buying_timeline}
              onChange={(v) => setForm({ ...form, buying_timeline: v })}
            />
            <div className="form-row"><label>Notes</label>
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          {(schema.custom_fields?.lead || []).length > 0 && (
            <div className="grid cols-3">
              <p className="kpi-sub" style={{ gridColumn: '1 / -1' }}>
                Custom fields
                <HelpIcon text={help.leadCustomFields} title="Custom fields" label="Help: custom fields" />
              </p>
              {schema.custom_fields.lead.map((field) => (
                <div className="form-row" key={field.field_key}>
                  <label>{field.label}</label>
                  {field.field_type === 'select' ? (
                    <select
                      value={form.custom_fields[field.field_key] || ''}
                      onChange={(e) => setForm({
                        ...form,
                        custom_fields: { ...form.custom_fields, [field.field_key]: e.target.value },
                      })}
                    >
                      <option value="">Select...</option>
                      {(field.options || []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  ) : field.field_type === 'boolean' ? (
                    <select
                      value={form.custom_fields[field.field_key] === true ? 'true' : form.custom_fields[field.field_key] === false ? 'false' : ''}
                      onChange={(e) => {
                        const v = e.target.value;
                        setForm({
                          ...form,
                          custom_fields: {
                            ...form.custom_fields,
                            [field.field_key]: v === '' ? undefined : v === 'true',
                          },
                        });
                      }}
                    >
                      <option value="">Select...</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  ) : (
                    <input
                      type={field.field_type === 'date' ? 'date' : 'text'}
                      value={form.custom_fields[field.field_key] || ''}
                      onChange={(e) => setForm({
                        ...form,
                        custom_fields: { ...form.custom_fields, [field.field_key]: e.target.value },
                      })}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
          <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Lead'}</button>
        </form>
      )}

      <div className="card">
        <div className="grid cols-3">
          <div className="form-row">
            <label htmlFor="leads-filter-stage">Filter by stage</label>
            <select id="leads-filter-stage" name="current_stage" value={statusFilter} onChange={(e) => updateStageFilter(e.target.value)}>
              <option value="">All</option>
              {(schema.picklists?.current_stage || []).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="leads-filter-source">Filter by source</label>
            <select id="leads-filter-source" name="lead_source" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
              <option value="">All</option>
              {(schema.picklists?.lead_source || []).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <ListSearchInput
            id="leads-list-search"
            inline
            value={searchDraft}
            onChange={setSearchDraft}
            placeholder="Name, company, or client ID"
          />
        </div>
        {error && <p className="error-text">{error}</p>}
        <div className="table-scroll" role="region" aria-label="Leads list">
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Company</th>
                <th scope="col">Lead Source</th>
                <th scope="col">Segment</th>
                <th scope="col">Industry</th>
                <th scope="col">Geo</th>
                <th scope="col">Current Stage</th>
                <th scope="col">Qualify Alert</th>
                {(schema.custom_fields?.lead || []).map((field) => (
                  <th scope="col" key={field.field_key}>{field.label}</th>
                ))}
                <th scope="col">Owner</th>
                <th scope="col">Client ID</th>
                <th scope="col">Last change</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td><Link to={`/leads/${l.id}`}>{l.name}</Link></td>
                  <td>{l.company || '—'}</td>
                  <td>{l.lead_source || l.source || '—'}</td>
                  <td>{l.organization_type || l.customer_segment || '—'}</td>
                  <td>{l.industry || '—'}</td>
                  <td>{l.geo_location || '—'}</td>
                  <td><span className="badge pending">{l.current_stage || l.status || '—'}</span></td>
                  <td>
                    {l.needs_qualify_review ? (
                      <span className="badge stale">{l.idle_touch_count} idle touches</span>
                    ) : (
                      <span className="kpi-sub">—</span>
                    )}
                  </td>
                  {(schema.custom_fields?.lead || []).map((field) => (
                    <td key={field.field_key}>{formatLeadCustomValue(l, field)}</td>
                  ))}
                  <td>{l.owner?.name || '—'}</td>
                  <td>{l.customer?.client_id || '—'}</td>
                  <td>{l.status_updated_at ? new Date(l.status_updated_at).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              <ListTablePlaceholder
                colSpan={12 + (schema.custom_fields?.lead || []).length}
                loading={listLoading}
                isEmpty={!leads.length}
                hasActiveFilters={!!(search || statusFilter || sourceFilter)}
                emptyMessage={leadListEmptyMessage(user)}
                filteredEmptyMessage="No leads match your search or filters."
                error={listError}
                onRetry={load}
              />
            </tbody>
          </table>
        </div>
        <ListPagination
          meta={meta}
          onPageChange={setPage}
          onPerPageChange={(n) => { setPerPage(n); setPage(1); }}
        />
      </div>
    </div>
  );
}
