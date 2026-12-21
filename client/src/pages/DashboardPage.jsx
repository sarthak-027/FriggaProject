import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api/api.js";
import DeploymentForm from "../components/DeploymentForm.jsx";

const environmentNames = {
  dev: "Development",
  staging: "Staging",
  prod: "Production",
};

function formatDate(value) {
  return new Date(value).toLocaleString();
}

export default function DashboardPage({ user, onLogout }) {
  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [stats, setStats] = useState(null);
  const [deployments, setDeployments] = useState([]);
  const [filters, setFilters] = useState({
    service: "",
    environment: "",
    status: "",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [deploymentsLoading, setDeploymentsLoading] = useState(true);
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [serviceError, setServiceError] = useState("");
  const [creatingService, setCreatingService] = useState(false);
  const visibleDeployments = deployments.filter((deployment) => {
    const query = searchTerm.trim().toLowerCase();
    return (
      !query ||
      [
        deployment.service.name,
        deployment.version,
        deployment.environment,
        deployment.status,
        deployment.notes,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    );
  });

  const loadDeployments = useCallback(async () => {
    setDeploymentsLoading(true);
    setListError("");

    try {
      const query = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) query.set(key, value);
      });
      const suffix = query.toString() ? `?${query.toString()}` : "";
      const result = await apiRequest(`/deployments${suffix}`);
      setDeployments(result.data.deployments);
    } catch (requestError) {
      setListError(requestError.message);
    } finally {
      setDeploymentsLoading(false);
    }
  }, [filters]);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [serviceResult, statsResult] = await Promise.all([
        apiRequest("/services"),
        apiRequest("/deployments/stats"),
      ]);
      setServices(serviceResult.data.services);
      setSelectedServiceId((current) =>
        serviceResult.data.services.some((service) => service._id === current)
          ? current
          : serviceResult.data.services[0]?._id || "",
      );
      setStats(statsResult.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    loadDeployments();
  }, [loadDeployments]);

  async function addDeployment(deployment) {
    await apiRequest("/deployments", {
      method: "POST",
      body: JSON.stringify(deployment),
    });
    await Promise.all([loadDashboardData(), loadDeployments()]);
  }

  async function createService(event) {
    event.preventDefault();
    setServiceError("");
    setCreatingService(true);

    try {
      const result = await apiRequest("/services", {
        method: "POST",
        body: JSON.stringify({
          name: serviceName,
          description: serviceDescription,
        }),
      });
      const service = result.data.service;
      setServices((current) => [service, ...current]);
      setSelectedServiceId(service._id);
      setServiceName("");
      setServiceDescription("");
    } catch (requestError) {
      setServiceError(requestError.message);
    } finally {
      setCreatingService(false);
    }
  }

  async function deleteDeployment(id) {
    if (!window.confirm("Delete this deployment record?")) return;

    try {
      await apiRequest(`/deployments/${id}`, { method: "DELETE" });
      await Promise.all([loadDashboardData(), loadDeployments()]);
    } catch (requestError) {
      setListError(requestError.message);
    }
  }

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function filterByEnvironment(environment) {
    setFilters((current) => ({
      ...current,
      environment: current.environment === environment ? "" : environment,
    }));
  }

  function clearFilters() {
    setFilters({ service: "", environment: "", status: "" });
    setSearchTerm("");
  }

  return (
    <main className="dashboard">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="DeployLog home">
          <span className="brand-mark">D</span>
          <span>DeployLog</span>
        </a>
        <div className="account-menu">
          <span>{user.email}</span>
          <button className="secondary-button" onClick={onLogout}>
            Sign out
          </button>
        </div>
      </header>

      <div className="dashboard-content">
        <section className="dashboard-heading">
          <div>
            <p className="eyebrow">RELEASE OPERATIONS</p>
            <h1>Deployment log</h1>
            <p className="dashboard-subtitle">
              Track what shipped, where it went, and how it went.
            </p>
          </div>
        </section>

        {error && (
          <p className="form-error page-error" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <section className="panel loading-panel" aria-live="polite">
            Loading dashboard...
          </section>
        ) : stats ? (
          <>
            <section className="stats-grid" aria-label="Deployment statistics">
              <StatCard label="Total deployments" value={stats.totalDeployments} />
              <StatCard label="Successful" value={stats.successCount} tone="good" />
              <StatCard label="Failed" value={stats.failedCount} tone="bad" />
              <StatCard
                label="Failure rate"
                value={`${stats.failureRate}%`}
                tone={stats.failureRate > 0 ? "bad" : "good"}
              />
            </section>

            <section className="environment-grid" aria-label="Latest deployments by environment">
              {["dev", "staging", "prod"].map((environment) => {
                const latest = stats.lastDeploymentByEnvironment.find(
                  (entry) => entry.environment === environment,
                )?.deployment;

                return (
                  <button
                    className="environment-card"
                    key={environment}
                    type="button"
                    aria-pressed={filters.environment === environment}
                    onClick={() => filterByEnvironment(environment)}
                  >
                    <span className="environment-label">
                      {environmentNames[environment]}
                    </span>
                    {latest ? (
                      <>
                        <strong>{latest.service.name} · v{latest.version}</strong>
                        <span className={`status-text ${latest.status}`}>
                          {latest.status.replace("_", " ")}
                        </span>
                        <span className="muted-text">
                          {formatDate(latest.createdAt)}
                        </span>
                      </>
                    ) : (
                      <span className="muted-text">No deployments yet</span>
                    )}
                  </button>
                );
              })}
            </section>
          </>
        ) : null}

        <section className="panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR SOFTWARE</p>
              <h2>Add a service</h2>
            </div>
          </div>
          <form className="service-form" onSubmit={createService}>
            <label>
              Service name
              <input
                value={serviceName}
                onChange={(event) => setServiceName(event.target.value)}
                placeholder="e.g. Payments API"
                required
              />
            </label>
            <label>
              Description <span className="optional-label">Optional</span>
              <input
                value={serviceDescription}
                onChange={(event) => setServiceDescription(event.target.value)}
                placeholder="What does this service do?"
              />
            </label>
            {serviceError && (
              <p className="form-error form-wide" role="alert">
                {serviceError}
              </p>
            )}
            <button
              className="submit-button"
              type="submit"
              disabled={creatingService}
            >
              {creatingService ? "Creating service..." : "Create service"}
            </button>
          </form>
        </section>

        <DeploymentForm
          services={services}
          selectedServiceId={selectedServiceId}
          onSubmit={addDeployment}
        />

        <section className="panel">
          <div className="section-heading list-heading">
            <div>
              <p className="eyebrow">HISTORY</p>
              <h2>Deployments</h2>
            </div>
            <span className="result-count">
              {visibleDeployments.length} {visibleDeployments.length === 1 ? "record" : "records"}
            </span>
          </div>

          <div className="filter-toolbar">
            <div className="filter-row">
              <label>
                Service
                <select name="service" value={filters.service} onChange={updateFilter}>
                  <option value="">All services</option>
                  {services.map((service) => (
                    <option value={service._id} key={service._id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Environment
                <select
                  name="environment"
                  value={filters.environment}
                  onChange={updateFilter}
                >
                  <option value="">All environments</option>
                  <option value="dev">Development</option>
                  <option value="staging">Staging</option>
                  <option value="prod">Production</option>
                </select>
              </label>
              <label>
                Status
                <select name="status" value={filters.status} onChange={updateFilter}>
                  <option value="">All statuses</option>
                  <option value="success">Success</option>
                  <option value="failed">Failed</option>
                  <option value="rolled_back">Rolled back</option>
                </select>
              </label>
            </div>
            <label className="search-field">
              Search deployments
              <input
                className="deployment-search"
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Service, version, notes..."
              />
            </label>
          </div>

          {(searchTerm || Object.values(filters).some(Boolean)) && (
            <button className="clear-filters" type="button" onClick={clearFilters}>
              Clear filters
            </button>
          )}

          {listError && (
            <p className="form-error" role="alert">
              {listError}
            </p>
          )}

          {deploymentsLoading ? (
            <p className="muted-message" aria-live="polite">
              Loading deployments...
            </p>
          ) : listError ? null : visibleDeployments.length === 0 ? (
            <div className="empty-state">
              <strong>No deployments found</strong>
              <span>Try changing the filters or add a new deployment above.</span>
            </div>
          ) : (
            <div className="deployment-list">
              {visibleDeployments.map((deployment) => (
                <article className="deployment-row" key={deployment._id}>
                  <div className="deployment-main">
                    <span className="deployment-version">v{deployment.version}</span>
                    <div className="deployment-details">
                      <strong>{deployment.service.name}</strong>
                      <span>
                        {environmentNames[deployment.environment]} ·{" "}
                        {formatDate(deployment.createdAt)}
                      </span>
                      {deployment.notes && (
                        <p className="deployment-notes">{deployment.notes}</p>
                      )}
                      {deployment.commitUrl && (
                        <a
                          href={deployment.commitUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View commit
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="deployment-actions">
                    <span className={`status-pill ${deployment.status}`}>
                      {deployment.status.replace("_", " ")}
                    </span>
                    <button
                      className="delete-button"
                      onClick={() => deleteDeployment(deployment._id)}
                      aria-label={`Delete deployment ${deployment.version}`}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function StatCard({ label, value, tone = "" }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <strong className={tone}>{value}</strong>
    </article>
  );
}
