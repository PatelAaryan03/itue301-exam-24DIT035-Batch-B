import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Loading from '../components/Loading';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import api, { authConfig } from '../services/api';

const FILTERS = ['all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/parcels/my', authConfig(token))
      .then(({ data }) => {
        if (active) setParcels(data.data.parcels);
      })
      .catch((requestError) => {
        if (requestError.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (active) setError('Unable to load your parcels. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token, logout, navigate]);

  async function cancelParcel(trackingId) {
    setActionError('');
    const parcel = parcels.find((item) => item.trackingId === trackingId);
    if (!parcel) return;
    try {
      const { data } = await api.patch(
        `/parcels/${parcel._id}/cancel`,
        {},
        authConfig(token)
      );
      setParcels((current) =>
        current.map((item) => item._id === parcel._id ? data.data.parcel : item)
      );
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(requestError.response?.data?.message || 'Unable to cancel this parcel.');
    }
  }

  const visibleParcels = parcels.filter(
    (parcel) => filter === 'all' || parcel.status === filter
  );
  const activeParcels = parcels.filter(
    (parcel) => ['booked', 'in-transit', 'out-for-delivery'].includes(parcel.status)
  ).length;
  const deliveredParcels = parcels.filter((parcel) => parcel.status === 'delivered').length;

  return (
    <main className="page-shell">
      <div className="page-heading heading-with-action">
        <div><span className="eyebrow"><span className="live-dot" /> YOUR DELIVERY FEED</span><h1>Every move,<br className="mobile-break" /> <span>in view.</span></h1></div>
        <label className="filter-control">
          <span>Show</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            {FILTERS.map((status) => (
              <option key={status} value={status}>{status === 'all' ? 'All statuses' : status}</option>
            ))}
          </select>
        </label>
      </div>
      {!loading && !error && parcels.length > 0 && (
        <section className="parcel-overview" aria-label="Shipment summary">
          <article className="overview-card overview-card-featured">
            <span className="overview-icon" aria-hidden="true">↗</span>
            <span>IN MOTION</span>
            <strong>{activeParcels.toString().padStart(2, '0')}</strong>
            <small>Active shipments</small>
          </article>
          <article className="overview-card">
            <span className="overview-icon overview-icon-light" aria-hidden="true">◉</span>
            <span>ALL SHIPMENTS</span>
            <strong>{parcels.length.toString().padStart(2, '0')}</strong>
            <small>Across your account</small>
          </article>
          <article className="overview-card">
            <span className="overview-icon overview-icon-light" aria-hidden="true">✓</span>
            <span>COMPLETED</span>
            <strong>{deliveredParcels.toString().padStart(2, '0')}</strong>
            <small>Delivered to destination</small>
          </article>
          <div className="overview-aside"><span className="live-dot" /> Live updates are on</div>
        </section>
      )}
      {loading && <Loading>Loading your parcels…</Loading>}
      {!loading && error && <p className="message message-error" role="alert">{error}</p>}
      {actionError && <p className="message message-error" role="alert">{actionError}</p>}
      {!loading && !error && visibleParcels.length === 0 && (
        <section className="empty-state">
          <span className="empty-icon" aria-hidden="true">↗</span>
          <h2>{parcels.length ? 'No parcels match this filter' : 'No parcels yet'}</h2>
          <p>{parcels.length ? 'Try another status to see your shipments.' : 'Book your first parcel to see its tracking details here.'}</p>
        </section>
      )}
      {!loading && !error && visibleParcels.length > 0 && (
        <div className="parcel-grid">
          {visibleParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={cancelParcel}
            />
          ))}
        </div>
      )}
    </main>
  );
}
