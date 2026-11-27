import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const countries = [
  'India', 'United States', 'United Kingdom', 'Canada', 'Australia',
  'Germany', 'France', 'Japan', 'China', 'Singapore', 'United Arab Emirates'
];

const ProfileCompletion: React.FC = () => {
  const { user, setProfileCompleted, logout } = useAuth();
  const navigate = useNavigate();

  const gmailAddress = user?.email || localStorage.getItem('email') || '';

  const [accountType, setAccountType] = useState<string>('Buyer');
  const [organizationName, setOrganizationName] = useState<string>('');
  const [legalName, setLegalName] = useState<string>('');
  const [streetAddress, setStreetAddress] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [pincode, setPincode] = useState<string>('');
  const [state, setState] = useState<string>('');
  const [country, setCountry] = useState<string>('India');
  const [contactNumber, setContactNumber] = useState<string>('');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (accountType !== 'Buyer' && accountType !== 'Supplier') {
      setError('Please select Account Type as either Buyer or Supplier.');
      return;
    }

    const payload = {
      organizationName: organizationName.trim(),
      legalName: legalName.trim(),
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
      state: state.trim(),
      country: country.trim() || 'India',
      contactNumber: contactNumber.trim(),
    };

    setSaving(true);
    try {
      await api.post(`/api/auth/social-complete?accountType=${encodeURIComponent(accountType)}`, payload);
      setProfileCompleted(accountType);
      setSuccess('Profile saved! Logging you into ExceptionPro...');
      setTimeout(() => {
        navigate('/feed');
      }, 1000);
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Profile completion failed. Check backend connectivity.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="main-content">
      <div className="glass-card glass-card-lg">
        <h2 className="card-title" style={{ color: 'var(--accent-primary)' }}>Complete Your Profile</h2>
        <p className="card-subtitle">
          Select your Account Type (Buyer or Supplier). Profile details below are optional and can also be updated anytime from View Profile &rarr; Edit Profile.
        </p>

        {error && <div className="alert-error">{error}</div>}
        {success && <div className="alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group half-width">
              <label className="form-label">
                Account Type <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                className="form-input"
                style={{ appearance: 'auto', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
                required
              >
                <option value="Buyer">Buyer</option>
                <option value="Supplier">Supplier</option>
              </select>
            </div>

            <div className="form-group half-width">
              <label className="form-label">
                Email Address <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="email"
                className="form-input"
                value={gmailAddress}
                readOnly
                disabled
                style={{ opacity: 0.75, cursor: 'not-allowed' }}
              />
            </div>
          </div>

          <div className="separator" style={{ margin: '1rem 0 1.5rem 0' }}>Profile Details</div>

          <div>
            <div className="form-row">
              <div className="form-group half-width">
                <label className="form-label">Organization Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Company Org Name"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                />
              </div>

              <div className="form-group half-width">
                <label className="form-label">Legal Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Legal Entity Name"
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group half-width">
                <label className="form-label">Street Address</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="123 Corporate Lane, Suite 100"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                />
              </div>

              <div className="form-group half-width">
                <label className="form-label">Contact Number</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="Enter Contact Number"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group half-width">
                <label className="form-label">City</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div className="form-group half-width">
                <label className="form-label">Pincode</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group half-width">
                <label className="form-label">State</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                />
              </div>

              <div className="form-group half-width">
                <label className="form-label">Country</label>
                <select
                  className="form-input"
                  style={{ appearance: 'auto', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                >
                  {countries.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button
              type="submit"
              className="btn-primary"
              disabled={saving}
              style={{ flex: 1, marginTop: 0 }}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => logout()}
              style={{ flex: 1, marginTop: 0 }}
            >
              Logout
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileCompletion;
