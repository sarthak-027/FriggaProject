import { useState } from "react";

const initialForm = {
  service: "",
  version: "",
  environment: "dev",
  status: "success",
  commitUrl: "",
  notes: "",
};

export default function DeploymentForm({ services, selectedServiceId, onSubmit }) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      await onSubmit({
        ...form,
        service: form.service || selectedServiceId || services[0]._id,
      });
      setForm(initialForm);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">NEW ENTRY</p>
          <h2>Log a deployment</h2>
        </div>
      </div>

      {services.length === 0 ? (
        <p className="muted-message">Create a service before logging a deployment.</p>
      ) : (
        <form className="deployment-form" onSubmit={handleSubmit}>
          <label>
            Service
            <select
              name="service"
              value={form.service || selectedServiceId || services[0]._id}
              onChange={updateField}
              required
            >
              {services.map((service) => (
                <option key={service._id} value={service._id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Version
            <input
              name="version"
              value={form.version}
              onChange={updateField}
              placeholder="1.2.0"
              pattern="(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)"
              title="Use stable semver, for example 1.2.0"
              required
            />
          </label>

          <label>
            Environment
            <select
              name="environment"
              value={form.environment}
              onChange={updateField}
            >
              <option value="dev">Development</option>
              <option value="staging">Staging</option>
              <option value="prod">Production</option>
            </select>
          </label>

          <label>
            Status
            <select name="status" value={form.status} onChange={updateField}>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
              <option value="rolled_back">Rolled back</option>
            </select>
          </label>

          <label className="form-wide">
            Commit URL <span className="optional-label">Optional</span>
            <input
              name="commitUrl"
              type="url"
              value={form.commitUrl}
              onChange={updateField}
              placeholder="https://github.com/org/repo/commit/..."
            />
          </label>

          <label className="form-wide">
            Notes <span className="optional-label">Optional</span>
            <textarea
              name="notes"
              rows="3"
              value={form.notes}
              onChange={updateField}
              placeholder="What changed in this release?"
            />
          </label>

          {error && (
            <p className="form-error form-wide" role="alert">
              {error}
            </p>
          )}

          <button
            className="submit-button form-wide"
            type="submit"
            disabled={saving}
          >
            {saving ? "Saving deployment..." : "Add deployment"}
          </button>
        </form>
      )}
    </section>
  );
}
