const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In transit',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled'
};

const STATUS_CLASSES = {
  booked: 'status-booked',
  'in-transit': 'status-in-transit',
  'out-for-delivery': 'status-out-for-delivery',
  delivered: 'status-delivered',
  cancelled: 'status-cancelled'
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel
}) {
  const progress = {
    booked: 25,
    'in-transit': 55,
    'out-for-delivery': 82,
    delivered: 100,
    cancelled: 0
  }[status] || 0;

  return (
    <article className="parcel-card">
      <div className="parcel-card-heading">
        <div>
          <span className="eyebrow"><span className="tracking-mark" /> TRACKING ID</span>
          <h3>{trackingId}</h3>
        </div>
        <span className={`status-badge ${STATUS_CLASSES[status] || ''}`}>
          <span className="status-dot" />
          {STATUS_LABELS[status] || status}
        </span>
      </div>
      <div className={`parcel-progress ${status === 'cancelled' ? 'parcel-progress-cancelled' : ''}`} aria-label={`Delivery progress: ${STATUS_LABELS[status] || status}`}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <div className="parcel-destination"><span>DELIVERING TO</span><strong>{destinationCity}</strong><span className="destination-arrow" aria-hidden="true">↗</span></div>
      {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
      <dl className="parcel-details">
        <div><dt>Weight</dt><dd>{weightKg} kg</dd></div>
        <div><dt>Service</dt><dd>{serviceType}</dd></div>
        <div><dt>Charge</dt><dd>₹{charge}</dd></div>
      </dl>
      {status === 'booked' && onCancel && (
        <button className="button button-outline" onClick={() => onCancel(trackingId)}>
          Cancel parcel
        </button>
      )}
    </article>
  );
}
