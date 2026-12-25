import { useEffect, useRef, useState } from 'react'
import {
  Printer,
  UploadCloud,
  FileText,
  Palette,
  Copy,
  ShieldCheck,
  LogIn,
  RefreshCw,
} from 'lucide-react'
import { api } from '../api/client.js'
import { money } from '../utils/format.js'
import ErrorBox from '../components/common/ErrorBox.jsx'
import Empty from '../components/common/Empty.jsx'
import PrintCard from '../components/prints/PrintCard.jsx'

export default function PrintPage({ user, auth, notify }) {
  const [config, setConfig] = useState(null),
    [jobs, setJobs] = useState([]),
    [file, setFile] = useState(null),
    [pages, setPages] = useState(0),
    [copies, setCopies] = useState(1),
    [colour, setColour] = useState('bw'),
    [paper, setPaper] = useState('A4'),
    [note, setNote] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [reading, setReading] = useState(false)
  const selection = useRef(0),
    input = useRef(null)
  async function load() {
    if (!user) return
    try {
      const [c, j] = await Promise.all([api('/prints/config'), api('/prints')])
      setConfig(c)
      setJobs(j.jobs)
    } catch (e) {
      setError(e.message)
    }
  }
  useEffect(() => {
    load()
    if (!user) return
    const t = setInterval(load, 8000)
    return () => clearInterval(t)
  }, [user?.id])
  const rates = config?.rates?.[paper]
  const validCopies = Number.isInteger(copies) && copies >= 1 && copies <= 20
  const multiplier = pages && validCopies ? pages * copies : 0
  async function selectFile(f) {
    const seq = ++selection.current
    setError('')
    setFile(null)
    setPages(0)
    setReading(false)
    if (!f) return
    if (
      !['application/pdf', 'image/jpeg', 'image/png'].includes(f.type) ||
      f.size > 4 * 1024 * 1024 ||
      f.size === 0
    ) {
      setError('Choose a PDF, JPG or PNG file, up to 4 MB.')
      return
    }
    setReading(true)
    try {
      let count = 1
      if (f.type === 'application/pdf') {
        const { PDFDocument } = await import('pdf-lib')
        count = (
          await PDFDocument.load(await f.arrayBuffer(), {
            updateMetadata: false,
          })
        ).getPageCount()
      }
      if (seq !== selection.current) return
      if (!count || count > 100) throw Error('PDF must contain 1–100 pages.')
      setPages(count)
      setFile(f)
    } catch (e) {
      if (seq === selection.current)
        setError(
          e.message.includes('pages')
            ? e.message
            : 'Choose a readable, unlocked PDF.',
        )
    } finally {
      if (seq === selection.current) setReading(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (!user) {
      auth()
      return
    }
    if (!file || !pages || !validCopies || !rates || !config.enabled) return
    setBusy(true)
    setError('')
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('copies', copies)
      form.append('colour', colour)
      form.append('paper', paper)
      form.append('note', note)
      form.append('expectedTotal', String(multiplier * rates[colour]))
      await api('/prints', { method: 'POST', body: form })
      setFile(null)
      setPages(0)
      setNote('')
      if (input.current) input.current.value = ''
      await load()
      notify('Print request submitted. Track it here.')
    } catch (e) {
      setError(e.message)
      await load()
    } finally {
      setBusy(false)
    }
  }
  async function cancel(id) {
    if (!confirm('Cancel this print request and remove the uploaded file?'))
      return
    try {
      await api('/prints/' + id + '/cancel', { method: 'POST' })
      await load()
      notify('Print request cancelled.')
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <main className="student-main print-main">
      <div className="print-hero">
        <div>
          <span className="hero-tag">
            <span /> CAMPUS PRINT COUNTER
          </span>
          <h1>Print from your hostel.</h1>
          <p>
            Upload, compare B&W and colour rates, then pick up when your
            documents are ready.
          </p>
        </div>
        <span className="print-hero-icon">
          <Printer size={76} />
        </span>
      </div>
      {!user ? (
        <Empty
          icon={LogIn}
          title="Sign in to order prints"
          body="Your files and print requests are linked only to your account."
          action={
            <button className="primary" onClick={auth}>
              Sign in
            </button>
          }
        />
      ) : (
        <>
          <ErrorBox message={error} />
          {config && !config.enabled && (
            <div className="print-notice">
              <ShieldCheck size={20} />
              <div>
                <strong>Secure uploads are not currently available.</strong>
                <p>
                  {config.reason} You can still compare the sample rates below
                  without uploading a document.
                </p>
              </div>
            </div>
          )}
          <div className="print-layout">
            <form className="print-panel" onSubmit={submit}>
              <div className="section-heading compact">
                <div>
                  <div className="eyebrow">NEW PRINT REQUEST</div>
                  <h2>Print options</h2>
                </div>
              </div>
              <label className="upload-zone">
                <UploadCloud size={34} />
                <strong>
                  {reading
                    ? 'Reading pages…'
                    : file
                      ? file.name
                      : 'Choose a document'}
                </strong>
                <span>PDF, JPG, PNG · 4 MB max · up to 100 pages</span>
                <input
                  ref={input}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
                  aria-label="Choose document"
                  onChange={(e) => selectFile(e.target.files?.[0])}
                  disabled={busy}
                />
                <small>
                  {pages
                    ? pages +
                      ' ' +
                      (pages === 1 ? 'page' : 'pages') +
                      ' detected locally'
                    : 'Page count checked before upload'}
                </small>
              </label>
              <div className="row print-options">
                <label className="flex1">
                  <Copy size={16} /> Copies
                  <input
                    type="number"
                    min="1"
                    max="20"
                    required
                    value={Number.isNaN(copies) ? '' : copies}
                    onChange={(e) => setCopies(e.target.valueAsNumber)}
                  />
                </label>
                <label className="flex1">
                  Paper size
                  <select
                    value={paper}
                    onChange={(e) => setPaper(e.target.value)}
                  >
                    <option>A4</option>
                    <option>A3</option>
                  </select>
                </label>
              </div>
              <h3 className="print-choice-title">
                <Palette size={19} /> Compare print prices
              </h3>
              <div className="price-cards">
                {[
                  ['bw', 'Black & white'],
                  ['colour', 'Colour'],
                ].map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    className={'price-card ' + (colour === key ? 'chosen' : '')}
                    aria-pressed={colour === key}
                    onClick={() => setColour(key)}
                  >
                    <span className={'color-swatch ' + key}>
                      {key === 'bw' ? 'B&W' : 'COLOR'}
                    </span>
                    <strong>{label}</strong>
                    {rates ? (
                      <>
                        <span>{money(rates[key])} / page</span>
                        <b>
                          {multiplier ? money(rates[key] * multiplier) : '—'}
                        </b>
                      </>
                    ) : (
                      <span>Rates loading…</span>
                    )}
                  </button>
                ))}
              </div>
              <p className="small muted print-cost-note">
                {pages && validCopies
                  ? `${pages} page(s) × ${copies} copy/copies · ${paper}`
                  : 'Choose a file to calculate the total.'}{' '}
                · Pay at pickup. Rates set by admin.
              </p>
              <label>
                Print instructions (optional)
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={200}
                  placeholder="e.g. Single-sided, staple together"
                />
              </label>
              <div className="print-total">
                <span>Total · {colour === 'bw' ? 'B&W' : 'Colour'}</span>
                <strong>
                  {rates && multiplier
                    ? money(rates[colour] * multiplier)
                    : '—'}
                </strong>
              </div>
              <p className="small muted print-privacy">
                <ShieldCheck size={17} /> Uploaded files are private and removed
                after pickup or cancellation. Do not upload sensitive originals
                until the service is approved for real use.
              </p>
              <button
                className="primary full"
                disabled={
                  !config?.enabled ||
                  !file ||
                  !pages ||
                  !validCopies ||
                  busy ||
                  reading
                }
              >
                <Printer size={18} />
                {busy ? 'Uploading securely…' : 'Submit print request'}
              </button>
            </form>
            <section className="print-history">
              <div className="section-heading compact">
                <div>
                  <div className="eyebrow">TRACK YOUR PRINTS</div>
                  <h2>My requests</h2>
                </div>
                <button
                  className="icon-btn"
                  aria-label="Refresh print requests"
                  onClick={load}
                >
                  <RefreshCw size={18} />
                </button>
              </div>
              {!jobs.length ? (
                <Empty
                  icon={FileText}
                  title="No print requests"
                  body="Submitted documents will appear here with live status."
                />
              ) : (
                jobs.map((job) => (
                  <PrintCard
                    key={job.id}
                    job={job}
                    action={
                      job.status === 'submitted' ? (
                        <button
                          className="secondary danger"
                          onClick={() => cancel(job.id)}
                        >
                          Cancel request
                        </button>
                      ) : null
                    }
                  />
                ))
              )}
            </section>
          </div>
        </>
      )}
    </main>
  )
}
