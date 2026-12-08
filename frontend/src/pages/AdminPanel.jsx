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
        <div><span className="eyebrow">System overview</span><h1>Admin panel</h1></div>
        <p>Manage parcel progress and hub operations.</p>
      </div>
      {loading && <Loading>Loading admin tools…</Loading>}
      {error && <p className="message message-error" role="alert">{error}</p>}
      {!loading && !error && (
        <>
          <section className="admin-stats" aria-label="System summary">
            <article className="admin-stat"><span className="eyebrow">All parcels</span><strong>{parcels.length}</strong></article>
            <article className="admin-stat"><span className="eyebrow">Operational hubs</span><strong>{activeHubs} / {hubs.length}</strong></article>
          </section>
          <section className="admin-section">
            <div className="section-heading"><h2>Hub operations</h2><span>{hubs.length} hubs</span></div>
            <div className="admin-hub-grid">
              {hubs.map((hub) => (
                <article className="admin-hub" key={hub._id}>
                  <div>
                    <h3>{hub.name}</h3>
                    <p>{hub.city} · {hub.pincode}</p>
                  </div>
                  <span className={`status-badge ${hub.isOperational ? 'status-delivered' : 'status-cancelled'}`}>
                    {hub.isOperational ? 'Operational' : 'Closed'}
                  </span>
                  <button
                    className="button button-outline"
                    disabled={updating === hub._id}
                    onClick={() => toggleHub(hub)}
                  >
                    {updating === hub._id ? 'Updating…' : hub.isOperational ? 'Close hub' : 'Open hub'}
                  </button>
                </article>
              ))}
            </div>
          </section>
          <section className="admin-section">
            <div className="section-heading"><h2>Parcel management</h2><span>{parcels.length} parcels</span></div>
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
