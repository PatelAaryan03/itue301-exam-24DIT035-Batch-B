import { useEffect, useState } from 'react';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import api, { authConfig } from '../services/api';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { token } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/parcels', authConfig(token))
      .then(({ data }) => {
        if (active) setParcels(data.data.parcels);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load parcel operations.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token]);

  async function advanceParcel(parcel) {
    const nextStatus = FLOW[FLOW.indexOf(parcel.status) + 1];
    if (!nextStatus) return;
    setError('');
    setUpdating(parcel._id);
    try {
      const { data } = await api.patch(
        `/parcels/${parcel._id}/status`,
        { status: nextStatus },
        authConfig(token)
      );
      setParcels((current) =>
        current.map((item) => item._id === parcel._id ? data.data.parcel : item)
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update parcel status.');
    } finally {
      setUpdating('');
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><span className="eyebrow"><span className="live-dot" /> OPERATIONS NETWORK</span><h1>Keep things<br className="mobile-break" /> <span>moving.</span></h1></div>
        <p>One clear next step for every shipment in the network.</p>
      </div>
      {!loading && !error && (
        <div className="agent-summary">
          <span className="agent-summary-icon" aria-hidden="true">↗</span>
          <span>SHIPMENTS IN YOUR QUEUE</span>
          <strong>{parcels.length.toString().padStart(2, '0')}</strong>
          <span className="agent-summary-live"><span className="live-dot" /> LIVE QUEUE</span>
        </div>
      )}
      {loading && <Loading>Loading agent tools…</Loading>}
      {error && <p className="message message-error" role="alert">{error}</p>}
      {!loading && !error && !parcels.length && (
        <section className="empty-state"><h2>No parcels to process</h2><p>New bookings will appear here.</p></section>
      )}
      <div className="agent-list">
        {parcels.map((parcel) => {
          const currentIndex = FLOW.indexOf(parcel.status);
          const nextStatus = currentIndex < 0 ? undefined : FLOW[currentIndex + 1];
          const progress = currentIndex < 0 ? 0 : ((currentIndex + 1) / FLOW.length) * 100;
          return (
            <article className="agent-row" key={parcel._id}>
              <div className="agent-row-main">
                <span className="eyebrow">TRACKING · {parcel.trackingId}</span>
                <h3>{parcel.destinationCity}</h3>
                <div className="agent-progress"><span style={{ width: `${progress}%` }} /></div>
                <small>{parcel.status.replaceAll('-', ' ')}</small>
              </div>
              <span className={`status-badge status-${parcel.status}`}><span className="status-dot" />{parcel.status.replaceAll('-', ' ')}</span>
              <button
                className="button button-primary"
                disabled={!nextStatus || updating === parcel._id}
                onClick={() => advanceParcel(parcel)}
              >
                {updating === parcel._id ? 'Updating…' : nextStatus ? `Mark ${nextStatus}` : 'Delivered'}
              </button>
            </article>
          );
        })}
      </div>
    </main>
  );
}
