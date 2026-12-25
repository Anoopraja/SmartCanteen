import { FileText, Download, Clock3, CheckCircle2 } from 'lucide-react'
import { money, shortId, formatTime } from '../../utils/format.js'

export const printLabels = {
  submitted: 'Request submitted',
  printing: 'Printing',
  ready: 'Ready for pickup',
  collected: 'Collected',
  cancelled: 'Cancelled',
}
const printClass = {
  submitted: 'placed',
  printing: 'preparing',
  ready: 'ready',
  collected: 'collected',
  cancelled: 'cancelled',
}

export default function PrintCard({ job, staff = false, action }) {
  return (
    <article className="order-card print-card">
      <div className="row between print-card-head">
        <div className="row">
          <div className="print-file-icon">
            <FileText size={23} />
          </div>
          <div className="flex1">
            <div className="eyebrow">
              #{shortId(job.id)} · {formatTime(job.created)}
            </div>
            <h3>{job.filename}</h3>
            {staff && <p className="muted small">{job.customer}</p>}
          </div>
        </div>
        <span className={'badge ' + printClass[job.status]}>
          <i />
          {printLabels[job.status]}
        </span>
      </div>
      <div className="print-details">
        <span>
          {job.pages} {job.pages === 1 ? 'page' : 'pages'} · {job.copies}{' '}
          {job.copies === 1 ? 'copy' : 'copies'} · {job.paper}
        </span>
        <span>{job.colour === 'bw' ? 'Black & white' : 'Colour'}</span>
        <strong>{money(job.total)}</strong>
      </div>
      {job.note && <p className="small muted">Note: {job.note}</p>}
      {job.canDownload && (
        <a
          className="secondary file-download"
          href={'/api/prints/' + job.id + '/file'}
        >
          <Download size={16} /> Download file
        </a>
      )}
      {!staff && job.status === 'ready' && (
        <div className="pickup">
          <div>
            <strong>Prints are ready!</strong>
            <p>Show this code at the print counter.</p>
          </div>
          <b>{job.pickupCode}</b>
        </div>
      )}
      {job.cleanup === 'deleted' && (
        <p className="small muted">
          <CheckCircle2 size={15} /> Uploaded file deleted after completion.
        </p>
      )}
      {job.cleanup === 'pending' && staff && (
        <p className="error">
          <Clock3 size={16} /> Storage cleanup pending; retry below.
        </p>
      )}
      {action && <div className="order-actions">{action}</div>}
    </article>
  )
}
