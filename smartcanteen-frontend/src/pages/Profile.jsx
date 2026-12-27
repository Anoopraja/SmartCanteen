import { useEffect, useState } from 'react';
import { api } from '../api.js';

const roleLabels = { student: 'Student', canteen: 'Canteen team', admin: 'Administrator' };

export default function Profile({ user, onUpdated }) {
  const [profile, setProfile] = useState(user);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    api.profile().then((data) => {
      if (!active) return;
      setProfile(data);
      setName(data.name);
      setPhone(data.phone || '');
      onUpdated(data);
    }).catch((e) => {
      if (active) setError(e.message);
    });
    return () => { active = false; };
  }, [onUpdated]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const updated = await api.updateProfile({ name, phone });
      setProfile(updated);
      onUpdated(updated);
      setSaved(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const initials = (profile.name || '?').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const memberSince = profile.createdAt
    ? new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(profile.createdAt))
    : 'SmartCanteen member';

  return (
    <main className="profile-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">YOUR ACCOUNT</span>
          <h1>Profile & settings</h1>
          <p>Keep your account details up to date.</p>
        </div>
        <span className="profile-role-tag">{roleLabels[profile.role] || 'Member'}</span>
      </header>

      <div className="profile-layout">
        <section className="profile-summary" aria-label="Account summary">
          <div className="profile-avatar" aria-hidden="true">{initials}</div>
          <h2>{profile.name}</h2>
          <p>{profile.email}</p>
          <div className="profile-summary-rule" />
          <span className="profile-summary-label">MEMBER SINCE</span>
          <strong>{memberSince}</strong>
        </section>

        <section className="profile-form-panel">
          <div className="profile-section-heading">
            <div>
              <span className="eyebrow">PERSONAL DETAILS</span>
              <h2>Account information</h2>
            </div>
          </div>
          <form onSubmit={save} className="profile-form">
            <label>
              Full name
              <input value={name} onChange={(e) => setName(e.target.value)} minLength="2" maxLength="60" required />
            </label>
            <label>
              Email address
              <input type="email" value={profile.email} readOnly aria-readonly="true" />
              <small>Email changes require account verification.</small>
            </label>
            <label>
              Phone number <span className="optional-label">OPTIONAL</span>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength="20" pattern="\+?[0-9 ()-]{7,20}" placeholder="+91 98765 43210" />
            </label>
            <p className="profile-error" role="alert">{error}</p>
            {saved && <p className="profile-success" role="status">Your profile has been updated.</p>}
            <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          </form>
        </section>
      </div>
    </main>
  );
}