import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import api, { authConfig } from '../services/api';

function calculateCharge(weight, serviceType) {
  const baseCharge = 50 + 20 * Number(weight);
  return Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge);
}

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubError, setHubError] = useState('');
  const [form, setForm] = useState({
    originHubId: '',
    destinationCity: '',
    weightKg: '',
    serviceType: 'standard'
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const estimatedCharge = calculateCharge(form.weightKg || 0, form.serviceType);

  useEffect(() => {
    let active = true;
    api.get('/hubs')
      .then(({ data }) => {
        if (active) {
          const operationalHubs = data.data.hubs.filter((hub) => hub.isOperational);
          setHubs(operationalHubs);
          setForm((current) => ({
            ...current,
            originHubId: current.originHubId || operationalHubs[0]?._id || ''
          }));
        }
      })
      .catch((requestError) => {
        if (active) setHubError(requestError.response?.data?.message || 'Unable to load hubs.');
      })
      .finally(() => {
        if (active) setHubsLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const { data } = await api.post('/parcels', form, authConfig(token));
      setMessage(`Parcel booked. Your tracking ID is ${data.data.parcel.trackingId}.`);
      setForm((current) => ({
        ...current,
        destinationCity: '',
        weightKg: '',
        serviceType: 'standard'
      }));
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(requestError.response?.data?.message || 'Unable to book your parcel. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><span className="eyebrow"><span className="live-dot" /> SHIPMENT STUDIO</span><h1>Send something<br className="mobile-break" /> <span>somewhere.</span></h1></div>
        <p>A few details are all it takes. We’ll handle the journey.</p>
      </div>
      <div className="booking-layout">
        <section className="panel booking-panel">
          <div className="panel-intro">
            <div className="panel-icon" aria-hidden="true">↗</div>
            <div><h2>Shipment details</h2><p>Let’s get your parcel moving.</p></div>
            <span className="step-count">01 <i>/</i> 02</span>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field field-wide">
                <label htmlFor="hub"><span>01</span> Origin hub</label>
                {hubsLoading ? <Loading>Loading hubs…</Loading> : (
                  <select
                    id="hub"
                    required
                    value={form.originHubId}
                    onChange={(event) => setForm({ ...form, originHubId: event.target.value })}
                  >
                    {hubs.map((hub) => (
                      <option key={hub._id} value={hub._id}>{hub.name} · {hub.city}</option>
                    ))}
                  </select>
                )}
                {hubError && <p className="message message-error">{hubError}</p>}
                {!hubsLoading && !hubs.length && <p className="message message-error">No operational hubs are available.</p>}
              </div>
              <div className="field field-wide">
                <label htmlFor="destination"><span>02</span> Destination city</label>
                <input
                  id="destination"
                  required
                  value={form.destinationCity}
                  onChange={(event) => setForm({ ...form, destinationCity: event.target.value })}
                  placeholder="e.g. Vadodara"
                />
              </div>
              <div className="field">
                <label htmlFor="weight"><span>03</span> Weight (kg)</label>
                <input
                  id="weight"
                  type="number"
                  min="0.1"
                  max="30"
                  step="0.1"
                  required
                  value={form.weightKg}
                  onChange={(event) => setForm({ ...form, weightKg: event.target.value })}
                  placeholder="0.1 – 30"
                />
              </div>
              <div className="field">
                <label htmlFor="service"><span>04</span> Service type</label>
                <select
                  id="service"
                  value={form.serviceType}
                  onChange={(event) => setForm({ ...form, serviceType: event.target.value })}
                >
                  <option value="standard">Standard</option>
                  <option value="express">Express</option>
                </select>
              </div>
            </div>
            {error && <p className="message message-error" role="alert">{error}</p>}
            {message && <p className="message message-success" role="status">{message}</p>}
            <button
              className="button button-primary booking-submit"
              disabled={loading || hubsLoading || !hubs.length || !form.originHubId}
            >
              {loading ? 'Preparing your shipment…' : 'Create shipment'} <span aria-hidden="true">↗</span>
            </button>
          </form>
        </section>
        <aside className="estimate-card">
          <div className="estimate-topline"><span className="estimate-icon" aria-hidden="true">✳</span><span>LIVE ESTIMATE</span></div>
          <span className="eyebrow">Your delivery, priced clearly</span>
          <div className="estimate-price">₹{estimatedCharge}</div>
          <p>One transparent price. No surprises at the door.</p>
          <div className="estimate-rule"><span>Base fee</span><strong>₹50</strong></div>
          <div className="estimate-rule"><span>Weight rate</span><strong>₹20 / kg</strong></div>
          {form.serviceType === 'express' && <div className="estimate-rule"><span>Express service</span><strong>× 1.5</strong></div>}
          <div className="estimate-footnote"><span className="secure-dot" /> Final total verified at checkout</div>
        </aside>
      </div>
    </main>
  );
}
