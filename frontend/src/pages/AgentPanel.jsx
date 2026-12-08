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
        <div><span className="eyebrow">Operations</span><h1>Agent panel</h1></div>
        <p>Advance each parcel one delivery stage at a time.</p>
      </div>
      {loading && <Loading>Loading agent tools…</Loading>}
      {error && <p className="message message-error" role="alert">{error}</p>}
      {!loading && !error && !parcels.length && (
        <section className="empty-state"><h2>No parcels to process</h2><p>New bookings will appear here.</p></section>
      )}
      <div className="agent-list">
        {parcels.map((parcel) => {
          const currentIndex = FLOW.indexOf(parcel.status);
          const nextStatus = currentIndex < 0 ? undefined : FLOW[currentIndex + 1];
          return (
            <article className="agent-row" key={parcel._id}>
              <div><span className="eyebrow">{parcel.trackingId}</span><h3>{parcel.destinationCity}</h3></div>
              <span className={`status-badge status-${parcel.status}`}>{parcel.status}</span>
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
