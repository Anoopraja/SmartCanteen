import { useEffect, useState } from 'react'
import {
  Printer,
  RefreshCw,
  Settings2,
  CheckCircle2,
  PackageCheck,
} from 'lucide-react'
import { api } from '../../api/client.js'
import { money } from '../../utils/format.js'
import ErrorBox from '../common/ErrorBox.jsx'
import Empty from '../common/Empty.jsx'
import Modal from '../common/Modal.jsx'
import PrintCard, { printLabels } from './PrintCard.jsx'

export default function PrintQueue({ isAdmin, notify }) {
  const [jobs, setJobs] = useState([]),
    [config, setConfig] = useState(null),
    [filter, setFilter] = useState('active'),
    [error, setError] = useState(''),
    [pickup, setPickup] = useState(null),
    [code, setCode] = useState(''),
    [editRates, setEditRates] = useState(false),
    [busy, setBusy] = useState(false)
  async function load() {
    try {
      const [j, c] = await Promise.all([
        api('/prints/queue'),
        api('/prints/config'),
      ])
      setJobs(j.jobs)
      setConfig(c)
    } catch (e) {
      setError(e.message)
    }
  }
  useEffect(() => {
    load()
    const t = setInterval(load, 8000)
    return () => clearInterval(t)
  }, [])
  async function update(id, status, extra = {}) {
    setBusy(true)
    setError('')
    try {
      const data = await api('/prints/' + id + '/status', {
        method: 'PATCH',
        body: { status, ...extra },
      })
      setPickup(null)
      setCode('')
      await load()
      notify(
        data.job.cleanup === 'pending'
          ? 'Request updated. File cleanup needs retry.'
          : printLabels[status],
      )
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function cleanup(job) {
    setBusy(true)
    setError('')
    try {
      await api('/prints/' + job.id + '/cleanup', { method: 'POST' })
      await load()
      notify('Cleanup checked.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function saveRates(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const rates = Object.fromEntries(
      ['A4', 'A3'].map((p) => [
        p,
        {
          bw: Number(form.get(p + 'bw')),
          colour: Number(form.get(p + 'colour')),
        },
      ]),
    )
    setBusy(true)
    setError('')
    try {
      await api('/prints/rates', { method: 'PATCH', body: { rates } })
      setEditRates(false)
      await load()
      notify('Print rates updated.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const visible = jobs.filter(
    (j) =>
      filter === 'all' ||
      (filter === 'active' &&
        ['submitted', 'printing', 'ready'].includes(j.status)) ||
      (filter === 'cleanup' && j.cleanup === 'pending') ||
      j.status === filter,
  )
  return (
    <section className="print-queue">
      <div className="section-heading compact">
        <div>
          <div className="eyebrow">DOCUMENT SERVICES</div>
          <h2>Print requests</h2>
          <p>
            Download the document, print the requested copies, and confirm
            pickup.
          </p>
        </div>
        <button className="secondary" onClick={load}>
          <RefreshCw size={17} /> Refresh
        </button>
      </div>
      <ErrorBox message={error} />
      {config && !config.enabled && (
        <div className="print-notice">
          <Printer size={20} />
          <p>{config.reason}</p>
        </div>
      )}
      {config?.rates && (
        <div className="print-rates-panel">
          <div>
            <strong>Price per page</strong>
            <div className="small muted">
              {['A4', 'A3'].map((p) => (
                <span key={p}>
                  {p}: B&W {money(config.rates[p].bw)} · Colour{' '}
                  {money(config.rates[p].colour)} &nbsp;{' '}
                </span>
              ))}
            </div>
          </div>
          {isAdmin && (
            <button
              className="secondary"
              onClick={() => {
                setEditRates(true)
                setError('')
              }}
            >
              <Settings2 size={17} /> Edit rates
            </button>
          )}
        </div>
      )}
      <label className="print-filter">
        Show{' '}
        <select
          aria-label="Filter print requests"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="active">Active requests</option>
          <option value="all">All requests</option>
          <option value="cleanup">Cleanup pending</option>
          {Object.entries(printLabels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {!visible.length ? (
        <Empty
          icon={Printer}
          title="No print requests"
          body="New student print requests will appear here."
        />
      ) : (
        <div className="print-queue-grid">
          {visible.map((job) => (
            <PrintCard
              key={job.id}
              job={job}
              staff
              action={
                <>
                  {job.status === 'submitted' && (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => update(job.id, 'printing')}
                    >
                      Accept & print
                    </button>
                  )}
                  {job.status === 'printing' && (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => update(job.id, 'ready')}
                    >
                      <CheckCircle2 size={16} /> Mark ready
                    </button>
                  )}
                  {job.status === 'ready' && (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => {
                        setPickup(job)
                        setCode('')
                        setError('')
                      }}
                    >
                      Confirm pickup
                    </button>
                  )}
                  {['submitted', 'printing', 'ready'].includes(job.status) && (
                    <button
                      className="secondary danger"
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm(
                            'Cancel this print request and remove its file?',
                          )
                        )
                          update(job.id, 'cancelled')
                      }}
                    >
                      Cancel
                    </button>
                  )}
                  {job.cleanup === 'pending' && (
                    <button
                      className="secondary"
                      disabled={busy}
                      onClick={() => cleanup(job)}
                    >
                      Retry cleanup
                    </button>
                  )}
                </>
              }
            />
          ))}
        </div>
      )}
      {pickup && (
        <Modal title="Confirm print pickup" onClose={() => setPickup(null)}>
          <h2>Print pickup</h2>
          <p className="muted">
            Confirm the printed pages and payment at the counter, then enter the
            student's code.
          </p>
          <ErrorBox message={error} />
          <form
            onSubmit={(e) => {
              e.preventDefault()
              update(pickup.id, 'collected', { code })
            }}
          >
            <label>
              Pickup code
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                pattern="[0-9]{4}"
                maxLength={4}
                required
              />
            </label>
            <button className="primary full" disabled={busy}>
              <PackageCheck size={17} /> Confirm collected
            </button>
          </form>
        </Modal>
      )}
      {editRates && isAdmin && (
        <Modal title="Edit print rates" onClose={() => setEditRates(false)}>
          <h2>Edit per-page rates</h2>
          <p className="muted">
            These rates apply to new requests. Existing requests keep their
            submitted total.
          </p>
          <ErrorBox message={error} />
          <form onSubmit={saveRates}>
            {['A4', 'A3'].map((p) => (
              <div className="row" key={p}>
                <label className="flex1">
                  {p} B&W (₹)
                  <input
                    type="number"
                    name={p + 'bw'}
                    min="1"
                    max="1000"
                    required
                    defaultValue={config.rates[p].bw}
                  />
                </label>
                <label className="flex1">
                  {p} colour (₹)
                  <input
                    type="number"
                    name={p + 'colour'}
                    min="1"
                    max="1000"
                    required
                    defaultValue={config.rates[p].colour}
                  />
                </label>
              </div>
            ))}
            <button className="primary full" disabled={busy}>
              Save rates
            </button>
          </form>
        </Modal>
      )}
    </section>
  )
}
