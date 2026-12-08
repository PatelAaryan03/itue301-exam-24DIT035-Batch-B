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
  return (
    <article className="parcel-card">
      <div className="parcel-card-heading">
        <div>
          <span className="eyebrow">Tracking ID</span>
          <h3>{trackingId}</h3>
        </div>
        <span className={`status-badge ${STATUS_CLASSES[status] || ''}`}>
          {STATUS_LABELS[status] || status}
        </span>
      </div>
      {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
      <dl className="parcel-details">
        <div><dt>Destination</dt><dd>{destinationCity}</dd></div>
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
