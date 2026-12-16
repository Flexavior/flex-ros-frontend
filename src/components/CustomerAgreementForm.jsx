import React, { useState } from 'react';
import api from '../api/client.js';

/**
 * Upload executed NDA/MoU/contract/renewal files on the customer or lead contract panel.
 */
export default function CustomerAgreementForm({ customerId, onSaved, compact = false }) {
  const [form, setForm] = useState({
    type: 'contract',
    title: '',
    signatory_name: '',
  });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!customerId || !file) {
      setError('Choose a signed PDF or document to upload.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.append('customer_id', String(customerId));
      body.append('type', form.type);
      body.append('title', form.title.trim());
      if (form.signatory_name.trim()) {
        body.append('signatory_name', form.signatory_name.trim());
      }
      body.append('file', file);
      body.append('mark_executed', '1');
      await api.post('/agreements', body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm({ type: 'renewal', title: '', signatory_name: '' });
      setFile(null);
      onSaved?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  if (!customerId) {
    return null;
  }

  return (
    <form onSubmit={submit} style={{ marginTop: compact ? 8 : 16 }}>
      <h4>{compact ? 'Upload signed document' : 'Upload executed agreement'}</h4>
      <p className="kpi-sub">
        Download a template above, get signatures, then upload the duly signed file here. Use
        {' '}
        <strong>Renewal</strong>
        {' '}
        for subsequent contract terms.
      </p>
      <div className={compact ? 'grid cols-2' : 'grid cols-3'}>
        <div className="form-row">
          <label htmlFor="agreement-type">Type</label>
          <select
            id="agreement-type"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            <option value="nda">NDA</option>
            <option value="mou">MoU</option>
            <option value="contract">Contract</option>
            <option value="renewal">Renewal</option>
          </select>
        </div>
        <div className="form-row">
          <label htmlFor="agreement-title">Title *</label>
          <input
            id="agreement-title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. IT Managed Service 2026"
            required
          />
        </div>
        <div className="form-row">
          <label htmlFor="agreement-signatory">Signatory</label>
          <input
            id="agreement-signatory"
            value={form.signatory_name}
            onChange={(e) => setForm({ ...form, signatory_name: e.target.value })}
          />
        </div>
        <div className="form-row" style={{ gridColumn: compact ? '1 / -1' : undefined }}>
          <label htmlFor="agreement-file">Signed file *</label>
          <input
            id="agreement-file"
            type="file"
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            required
          />
        </div>
      </div>
      <button type="submit" className="small" disabled={busy}>
        {busy ? 'Uploading…' : 'Upload & record sign-off'}
      </button>
      {error && <p className="error-text">{error}</p>}
    </form>
  );
}

export function AgreementDocumentActions({ agreement, onError }) {
  const download = async () => {
    try {
      const res = await api.get(`/agreements/${agreement.id}/document`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = agreement.original_filename || agreement.title || 'agreement';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      onError?.('Download failed.');
    }
  };

  if (!agreement.storage_path && !agreement.original_filename) {
    return <span className="kpi-sub">—</span>;
  }

  return (
    <button type="button" className="small" onClick={download}>
      Download signed
    </button>
  );
}