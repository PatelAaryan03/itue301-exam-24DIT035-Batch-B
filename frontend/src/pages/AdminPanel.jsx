import { useEffect, useState } from 'react';
import Loading from '../components/Loading';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import api, { authConfig } from '../services/api';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function AdminPanel() {
  const { token } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/admin/parcels', authConfig(token)),
      api.get('/admin/hubs', authConfig(token))
    ])
      .then(([parcelResponse, hubResponse]) => {
        if (!active) return;
        setParcels(parcelResponse.data.data.parcels);
        setHubs(hubResponse.data.data.hubs);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Unable to load admin dashboard.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token]);

  async function advanceParcel(parcel) {
    const currentIndex = FLOW.indexOf(parcel.status);
    const nextStatus = currentIndex < 0 ? undefined : FLOW[currentIndex + 1];
    if (!nextStatus) return;
    setError('');
    setUpdating(parcel._id);
    try {
      const { data } = await api.patch(
        `/admin/parcels/${parcel._id}/status`,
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

  async function toggleHub(hub) {
    setError('');
    setUpdating(hub._id);
    try {
      const { data } = await api.patch(
        `/admin/hubs/${hub._id}`,
        {},
        authConfig(token)
      );
      setHubs((current) =>
        current.map((item) => item._id === hub._id ? data.data.hub : item)
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update hub.');
    } finally {
      setUpdating('');
    }
  }

  const activeHubs = hubs.filter((hub) => hub.isOperational).length;

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><span className="eyebrow"><span className="live-dot" /> NETWORK CONTROL</span><h1>See the whole<br className="mobile-break" /> <span>picture.</span></h1></div>
        <p>Your operation, at a glance. Every hub. Every shipment.</p>
      </div>
      {loading && <Loading>Loading admin tools…</Loading>}
      {error && <p className="message message-error" role="alert">{error}</p>}
      {!loading && !error && (
        <>
          <section className="admin-stats" aria-label="System summary">
            <article className="admin-stat admin-stat-dark">
              <span className="admin-stat-top"><span className="admin-stat-icon" aria-hidden="true">↗</span><span>NETWORK VOLUME</span></span>
              <strong>{parcels.length.toString().padStart(2, '0')}</strong>
              <small>Total tracked shipments</small>
            </article>
            <article className="admin-stat">
              <span className="admin-stat-top"><span className="admin-stat-icon admin-stat-icon-light" aria-hidden="true">⌖</span><span>HUB UPTIME</span></span>
              <strong>{activeHubs}<i> / {hubs.length}</i></strong>
              <small>Hubs operational right now</small>
            </article>
          </section>
          <section className="admin-section">
            <div className="section-heading">
              <div><span className="eyebrow">THE LAST MILE</span><h2>Hub operations</h2></div>
              <span className="section-count">{hubs.length.toString().padStart(2, '0')} LOCATIONS</span>
            </div>
            <div className="admin-hub-grid">
              {hubs.map((hub) => (
                <article className="admin-hub" key={hub._id}>
                  <div>
                    <div className="hub-card-top"><span className="hub-symbol" aria-hidden="true">⌖</span><span className={`hub-state ${hub.isOperational ? 'hub-state-open' : 'hub-state-closed'}`}><span />{hub.isOperational ? 'Live' : 'Paused'}</span></div>
                    <h3>{hub.name}</h3>
                    <p>{hub.city} <span>·</span> {hub.pincode}</p>
                  </div>
                  <button
                    className={`button ${hub.isOperational ? 'button-outline' : 'button-primary'}`}
                    disabled={updating === hub._id}
                    onClick={() => toggleHub(hub)}
                  >
                    {updating === hub._id ? 'Updating…' : hub.isOperational ? 'Pause operations' : 'Resume operations'} <span aria-hidden="true">↗</span>
                  </button>
                </article>
              ))}
            </div>
          </section>
          <section className="admin-section">
            <div className="section-heading">
              <div><span className="eyebrow">IN TRANSIT, IN FOCUS</span><h2>Parcel management</h2></div>
              <span className="section-count">{parcels.length.toString().padStart(2, '0')} SHIPMENTS</span>
            </div>
            {!parcels.length ? (
              <div className="empty-state"><h2>No parcels yet</h2><p>Customer bookings will appear here.</p></div>
            ) : (
              <div className="admin-parcel-list">
                {parcels.map((parcel) => {
                  const currentIndex = FLOW.indexOf(parcel.status);
                  const nextStatus = currentIndex < 0 ? undefined : FLOW[currentIndex + 1];
                  return (
                    <article className="admin-parcel-row" key={parcel._id}>
                      <ParcelCard
                        trackingId={parcel.trackingId}
                        destinationCity={parcel.destinationCity}
                        weightKg={parcel.weightKg}
                        serviceType={parcel.serviceType}
                        status={parcel.status}
                        charge={parcel.charge}
                      />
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
            )}
          </section>
        </>
      )}
    </main>
  );
}
