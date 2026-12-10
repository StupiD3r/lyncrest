import { peso } from '../lib/utils';
import Icon from './Icon';
import { EmptyState, ResponsiveTable } from './ui';

// Lots shown either as a card grid or a table.
// renderAction(lot) returns the action control for a lot (or null).
export default function LotList({ lots, viewMode, renderAction, onSelect, showRecordedBy = false, emptyText }) {
  if (lots.length === 0) {
    return <EmptyState icon="map" title="No lots yet">{emptyText}</EmptyState>;
  }

  if (viewMode === 'table') {
    return (
      <ResponsiveTable>
        <thead>
          <tr>
            <th>Address</th>
            <th>City/Municipality</th>
            <th>Status</th>
            <th>Receipt #</th>
            <th>Amount</th>
            <th>Buyer</th>
            <th>Process</th>
            {showRecordedBy && <th>Recorded by</th>}
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {lots.map((lot) => (
            <tr key={lot.id} className={lot.sale_id ? 'row-success' : ''}>
              <td className="cell-strong">{lot.address}</td>
              <td>{lot.city_municipality}</td>
              <td>
                <span className={`status-pill ${lot.sale_id ? 'status-approved' : 'status-available'}`}>
                  {lot.sale_id ? 'Sold' : 'Available'}
                </span>
              </td>
              <td>{lot.receipt_no || '—'}</td>
              <td className="cell-num">{lot.sale_id ? peso(lot.sale_amount) : '—'}</td>
              <td>{lot.buyer_name || '—'}</td>
              <td>{lot.sale_id ? `${lot.buying_process} · ${lot.applicant_status}` : '—'}</td>
              {showRecordedBy && <td>{lot.sold_by_name || '—'}</td>}
              <td className="cell-actions">{renderAction(lot) || <span className="muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </ResponsiveTable>
    );
  }

  return (
    <div className="lot-grid">
      {lots.map((lot) => {
        const clickable = onSelect && !lot.sale_id;
        return (
          <article
            key={lot.id}
            className={`lot-card${lot.sale_id ? ' lot-sold' : ''}${clickable ? ' clickable' : ''}`}
            onClick={clickable ? () => onSelect(lot) : undefined}
            role={clickable ? 'button' : undefined}
            tabIndex={clickable ? 0 : undefined}
            onKeyDown={clickable ? (e) => (e.key === 'Enter' || e.key === ' ') && onSelect(lot) : undefined}
          >
            <div className="lot-card-top">
              <span className={`status-pill ${lot.sale_id ? 'status-approved' : 'status-available'}`}>
                {lot.sale_id ? 'Sold' : 'Available'}
              </span>
              {renderAction(lot)}
            </div>
            <div className="lot-address">{lot.address}</div>
            <div className="lot-city">
              <Icon name="map" size={14} /> {lot.city_municipality}
            </div>
            {lot.sale_id ? (
              <dl className="lot-sale-info">
                <div><dt>Amount</dt><dd>{peso(lot.sale_amount)}</dd></div>
                <div><dt>Buyer</dt><dd>{lot.buyer_name}</dd></div>
                <div><dt>Receipt</dt><dd>{lot.receipt_no}</dd></div>
                <div><dt>Process</dt><dd>{lot.buying_process} · {lot.applicant_status}</dd></div>
                {showRecordedBy && lot.sold_by_name && (
                  <div><dt>Recorded by</dt><dd>{lot.sold_by_name}</dd></div>
                )}
              </dl>
            ) : (
              clickable && <div className="lot-cta">Tap to record sale →</div>
            )}
          </article>
        );
      })}
    </div>
  );
}
