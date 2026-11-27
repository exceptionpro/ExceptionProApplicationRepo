import React, { useState, useEffect } from 'react';
import LeftNavigation from '../components/LeftNavigation';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

interface CollaborationItem {
  id?: string;
  itemType: string;
  productName: string;
  fullDescription: string;
  quantity: number;
  unitMeasure: string;
  price: number;
  currencyType?: string;
}

interface SupplierProposal {
  id: string;
  supplierId: string;
  supplierEmail: string;
  supplierName: string;
  proposalText: string;
  evaluationStatus: string;
  createdAt: string;
  fileUrl?: string;
  fileName?: string;
}

interface CollaborationRequisitionData {
  id: string;
  title: string;
  shipTo: string;
  deliverTo: string;
  needByDate: string;
  comments: string;
  status: string;
  createdAt: string;
  buyerId: string;
  buyerEmail: string;
  buyerName: string;
  items: CollaborationItem[];
  proposals: SupplierProposal[];
  purchaseOrders?: any[];
  currentSupplierStatus?: string;
  purchaseOrderGenerated?: boolean;
  suppliers?: Array<{ id: string; email: string; name: string }>;
  acceptedSuppliers?: Array<{ id: string; email: string; name: string }>;
  declinedSuppliers?: Array<{ id: string; email: string; name: string }>;
}

const CollaborationRequestNotificationPage: React.FC = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<CollaborationRequisitionData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [modalError, setModalError] = useState<string>('');

  const checkIsPoGenerated = (req: CollaborationRequisitionData): boolean => {
    if (req.currentSupplierStatus === 'Purchase Order Generated') return true;
    const myEmail = user?.email || localStorage.getItem('email');
    if (req.purchaseOrders && req.purchaseOrders.length > 0) {
      if (myEmail) {
        return req.purchaseOrders.some((po: any) =>
          po.supplierEmail && po.supplierEmail.toLowerCase() === myEmail.toLowerCase()
        );
      }
      return true;
    }
    return Boolean(req.purchaseOrderGenerated && req.status === 'Purchase Order Generated');
  };

  const hasSupplierResponded = (req: CollaborationRequisitionData): boolean => {
    if (
      req.currentSupplierStatus === 'Accepted' ||
      req.currentSupplierStatus === 'Declined' ||
      req.currentSupplierStatus === 'Proposal Submitted'
    ) {
      return true;
    }

    const myEmail = (user?.email || localStorage.getItem('email') || '').toLowerCase();
    const myId = (user as any)?.id ? String((user as any).id).toLowerCase() : '';

    if (req.acceptedSuppliers && req.acceptedSuppliers.length > 0) {
      const isInAccepted = req.acceptedSuppliers.some(
        (s) =>
          (myEmail && s.email && s.email.toLowerCase() === myEmail) ||
          (myId && s.id && String(s.id).toLowerCase() === myId)
      );
      if (isInAccepted) return true;
    }

    if (req.declinedSuppliers && req.declinedSuppliers.length > 0) {
      const isInDeclined = req.declinedSuppliers.some(
        (s) =>
          (myEmail && s.email && s.email.toLowerCase() === myEmail) ||
          (myId && s.id && String(s.id).toLowerCase() === myId)
      );
      if (isInDeclined) return true;
    }

    if (req.proposals && req.proposals.length > 0) {
      const hasMyProposal = req.proposals.some(
        (p) =>
          (myEmail && p.supplierEmail && p.supplierEmail.toLowerCase() === myEmail) ||
          (myId && p.supplierId && String(p.supplierId).toLowerCase() === myId)
      );
      if (hasMyProposal) return true;
    }

    return false;
  };

  // Accept Modal State
  const [acceptModalReq, setAcceptModalReq] = useState<CollaborationRequisitionData | null>(null);
  const [acceptComments, setAcceptComments] = useState('');

  // Decline Modal State
  const [declineModalReq, setDeclineModalReq] = useState<CollaborationRequisitionData | null>(null);
  const [declineComments, setDeclineComments] = useState('');

  // Proposal Modal State
  const [proposalModalReq, setProposalModalReq] = useState<CollaborationRequisitionData | null>(null);
  const [proposalText, setProposalText] = useState('');
  const [proposalFile, setProposalFile] = useState<File | null>(null);
  const [proposalUploading, setProposalUploading] = useState<boolean>(false);

  const ALLOWED_PROPOSAL_FILE_EXTENSIONS = ['.docx', '.xlsx', '.txt', '.pdf'];
  const MAX_PROPOSAL_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

  const getFileUrl = (url?: string) => {
    if (!url) return '';
    const normalizedUrl = url.replace(/\\/g, '/');
    if (normalizedUrl.startsWith('/uploads/') || normalizedUrl.startsWith('uploads/')) {
      const cleanUrl = normalizedUrl.startsWith('/') ? normalizedUrl : '/' + normalizedUrl;
      const baseUrl = api.defaults.baseURL || 'http://localhost:9090';
      return `${baseUrl}${cleanUrl}`;
    }
    return normalizedUrl;
  };

  // Details Modal State
  const [viewingReq, setViewingReq] = useState<CollaborationRequisitionData | null>(null);

  useEffect(() => {
    fetchSupplierCollaborationRequests();
  }, []);

  const fetchSupplierCollaborationRequests = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/collaboration-requisitions/requests');
      setRequests(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch collaboration request notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAcceptModal = (req: CollaborationRequisitionData) => {
    setAcceptModalReq(req);
    setAcceptComments('');
    setModalError('');
  };

  const handleSubmitAccept = async () => {
    if (!acceptModalReq) return;
    if (!acceptComments.trim()) {
      setModalError('Comments are mandatory when accepting a collaboration request.');
      return;
    }

    setError('');
    setSuccess('');
    setModalError('');
    try {
      await api.put(`/api/collaboration-requisitions/${acceptModalReq.id}/accept`, {
        comments: acceptComments.trim(),
      });
      setSuccess('Collaboration Requisition request accepted successfully!');
      setAcceptModalReq(null);
      setAcceptComments('');
      fetchSupplierCollaborationRequests();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to accept collaboration requisition';
      setModalError(msg);
      setError(msg);
    }
  };

  const handleOpenDeclineModal = (req: CollaborationRequisitionData) => {
    setDeclineModalReq(req);
    setDeclineComments('');
    setModalError('');
  };

  const handleSubmitDecline = async () => {
    if (!declineModalReq) return;
    if (!declineComments.trim()) {
      setModalError('Comments/reason are mandatory when declining a collaboration request.');
      return;
    }

    setError('');
    setSuccess('');
    setModalError('');
    try {
      await api.put(`/api/collaboration-requisitions/${declineModalReq.id}/decline`, {
        comments: declineComments.trim(),
      });
      setSuccess('Collaboration Requisition request declined!');
      setDeclineModalReq(null);
      setDeclineComments('');
      fetchSupplierCollaborationRequests();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to decline collaboration requisition';
      setModalError(msg);
      setError(msg);
    }
  };

  const handleOpenProposalModal = (req: CollaborationRequisitionData) => {
    setProposalModalReq(req);
    setProposalText('');
    setProposalFile(null);
    setModalError('');
  };

  const handleProposalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setModalError('');
    if (!e.target.files || e.target.files.length === 0) {
      setProposalFile(null);
      return;
    }
    const file = e.target.files[0];
    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_PROPOSAL_FILE_EXTENSIONS.includes(ext)) {
      setModalError(`Invalid file format. Allowed formats are: ${ALLOWED_PROPOSAL_FILE_EXTENSIONS.join(', ')}`);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_PROPOSAL_FILE_SIZE) {
      setModalError('File size exceeds the 10 MB limit. Please select a smaller file.');
      e.target.value = '';
      return;
    }
    setProposalFile(file);
  };

  const handleSendProposal = async () => {
    if (!proposalModalReq) return;
    if (!proposalText.trim()) {
      setModalError('Comments/proposal text are mandatory when submitting a proposal.');
      return;
    }

    setError('');
    setSuccess('');
    setModalError('');
    try {
      setProposalUploading(true);
      let uploadedFileUrl: string | undefined = undefined;
      let originalFileName: string | undefined = undefined;

      if (proposalFile) {
        const formData = new FormData();
        formData.append('file', proposalFile);
        const uploadRes = await api.post('/api/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        uploadedFileUrl = uploadRes.data?.fileUrl;
        originalFileName = proposalFile.name;
      }

      await api.post(`/api/collaboration-requisitions/${proposalModalReq.id}/proposal`, {
        proposalText: proposalText.trim(),
        fileUrl: uploadedFileUrl,
        fileName: originalFileName,
      });

      setSuccess('Supplier Proposal sent successfully to Buyer!');
      setProposalModalReq(null);
      setProposalText('');
      setProposalFile(null);
      fetchSupplierCollaborationRequests();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to send supplier proposal';
      setModalError(msg);
      setError(msg);
    } finally {
      setProposalUploading(false);
    }
  };

  const getSupplierStatusBadge = (req: CollaborationRequisitionData) => {
    if (checkIsPoGenerated(req)) {
      return (
        <span
          className="badge"
          style={{
            background: 'rgba(59, 130, 246, 0.2)',
            color: '#3b82f6',
            border: '1px solid rgba(59, 130, 246, 0.4)',
            padding: '0.25rem 0.6rem',
            borderRadius: '4px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
          }}
        >
          <span>📦</span> Purchase Order Generated
        </span>
      );
    }

    const myEmail = (user?.email || localStorage.getItem('email') || '').toLowerCase();
    const myId = (user as any)?.id ? String((user as any).id).toLowerCase() : '';

    const isMyAccepted =
      req.currentSupplierStatus === 'Accepted' ||
      Boolean(
        req.acceptedSuppliers &&
        req.acceptedSuppliers.some(
          (s) =>
            (myEmail && s.email && s.email.toLowerCase() === myEmail) ||
            (myId && s.id && String(s.id).toLowerCase() === myId)
        )
      ) ||
      Boolean(
        req.proposals &&
        req.proposals.some(
          (p) =>
            p.evaluationStatus === 'Accepted' &&
            ((myEmail && p.supplierEmail && p.supplierEmail.toLowerCase() === myEmail) ||
              (myId && p.supplierId && String(p.supplierId).toLowerCase() === myId))
        )
      );

    if (isMyAccepted) {
      return <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', padding: '0.25rem 0.6rem', borderRadius: '4px', fontWeight: 600 }}>Accepted</span>;
    }

    const isMyDeclined =
      req.currentSupplierStatus === 'Declined' ||
      Boolean(
        req.declinedSuppliers &&
        req.declinedSuppliers.some(
          (s) =>
            (myEmail && s.email && s.email.toLowerCase() === myEmail) ||
            (myId && s.id && String(s.id).toLowerCase() === myId)
        )
      ) ||
      Boolean(
        req.proposals &&
        req.proposals.some(
          (p) =>
            p.evaluationStatus === 'Declined' &&
            ((myEmail && p.supplierEmail && p.supplierEmail.toLowerCase() === myEmail) ||
              (myId && p.supplierId && String(p.supplierId).toLowerCase() === myId))
        )
      );

    if (isMyDeclined) {
      return <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', padding: '0.25rem 0.6rem', borderRadius: '4px', fontWeight: 600 }}>Declined</span>;
    }

    const isMyProposalSubmitted =
      req.currentSupplierStatus === 'Proposal Submitted' ||
      Boolean(
        req.proposals &&
        req.proposals.some(
          (p) =>
            (myEmail && p.supplierEmail && p.supplierEmail.toLowerCase() === myEmail) ||
            (myId && p.supplierId && String(p.supplierId).toLowerCase() === myId)
        )
      );

    if (isMyProposalSubmitted) {
      return <span className="badge" style={{ background: 'rgba(99, 102, 241, 0.2)', color: '#6366f1', padding: '0.25rem 0.6rem', borderRadius: '4px', fontWeight: 600 }}>Proposal Submitted</span>;
    }

    return <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#f59e0b', padding: '0.25rem 0.6rem', borderRadius: '4px', fontWeight: 600 }}>Pending from Buyer</span>;
  };

  return (
    <div className="feed-container" style={{ maxWidth: '1400px', width: '100%' }}>
      <LeftNavigation activePage="collaboration-request-notification" />

      <main style={{ flex: 1, width: '100%', maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: '2rem' }}>

        <div className="glass-card glass-card-lg" style={{ padding: '2rem', width: '100%', maxWidth: 'none' }}>
          <h2 className="card-title" style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Collaboration Requests</h2>
          <p className="card-subtitle" style={{ marginBottom: '1.5rem' }}>Review collaboration requisition requests submitted by Buyers and submit proposals</p>

          {error && <div className="alert-error" style={{ marginBottom: '1.25rem' }}>{error}</div>}
          {success && <div className="alert-success" style={{ marginBottom: '1.25rem' }}>{success}</div>}

          {loading ? (
            <div>Loading collaboration requests...</div>
          ) : requests.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
              No incoming collaboration requisition requests at this time.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {requests.map((req) => (
                <div
                  key={req.id}
                  style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '12px',
                    padding: '1.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  {/* Record Top / Header */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderBottom: '1px solid var(--border-color)',
                      paddingBottom: '0.75rem',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Collaboration Request</span>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0.1rem 0 0 0', color: 'var(--text-primary)' }}>{req.title}</h3>
                    </div>
                    <div>{getSupplierStatusBadge(req)}</div>
                  </div>

                  {/* Record Fields Grid */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '1rem',
                      fontSize: '0.9rem',
                    }}
                  >
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 500, display: 'block', marginBottom: '0.2rem' }}>Buyer Details</span>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{req.buyerName}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{req.buyerEmail}</div>
                    </div>

                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 500, display: 'block', marginBottom: '0.2rem' }}>Ship To</span>
                      <div style={{ color: 'var(--text-primary)' }}>{req.shipTo}</div>
                    </div>

                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 500, display: 'block', marginBottom: '0.2rem' }}>Deliver To</span>
                      <div style={{ color: 'var(--text-primary)' }}>{req.deliverTo}</div>
                    </div>

                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 500, display: 'block', marginBottom: '0.2rem' }}>Need By Date</span>
                      <div style={{ color: 'var(--text-primary)' }}>{req.needByDate}</div>
                    </div>

                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 500, display: 'block', marginBottom: '0.2rem' }}>Comments</span>
                      <div style={{ color: 'var(--text-primary)' }}>{req.comments || '-'}</div>
                    </div>
                  </div>

                  {/* Display existing proposals sent for this request - only for current supplier */}
                  {(() => {
                    const myEmail = (user?.email || localStorage.getItem('email') || '').toLowerCase();
                    const myProposals = (req.proposals || []).filter(
                      (p) => myEmail && p.supplierEmail && p.supplierEmail.toLowerCase() === myEmail
                    );
                    if (myProposals.length === 0) return null;

                    return (
                      <div style={{ background: 'var(--glass-bg)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                        <strong style={{ color: 'var(--accent-primary)', display: 'block', marginBottom: '0.25rem' }}>Proposals Sent:</strong>
                        {myProposals.map((p) => (
                          <div key={p.id} style={{ marginBottom: '0.25rem', color: 'var(--text-primary)' }}>
                            • "{p.proposalText}" — Status: <strong style={{ color: p.evaluationStatus === 'Accepted' ? '#10b981' : p.evaluationStatus === 'Declined' ? '#ef4444' : '#f59e0b' }}>{p.evaluationStatus || 'Need to Evaluate'}</strong> <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({new Date(p.createdAt).toLocaleDateString()})</span>
                            {p.fileUrl && (
                              <a
                                href={getFileUrl(p.fileUrl)}
                                download={p.fileName || 'proposal-attachment'}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  marginLeft: '0.5rem',
                                  color: 'var(--accent-primary, #6366f1)',
                                  textDecoration: 'underline',
                                  fontSize: '0.8rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.2rem',
                                }}
                              >
                                📎 {p.fileName || 'Attachment'}
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  {/* Action Buttons: Accept, Decline, Proposal, View Items */}
                  {(() => {
                    const isPoGen = checkIsPoGenerated(req);
                    const isResponded = hasSupplierResponded(req);
                    const isActionDisabled = isPoGen || isResponded;
                    const disabledReason = isPoGen
                      ? 'Purchase Order has already been generated'
                      : 'You have already responded to this collaboration request';

                    return (
                      <div
                        style={{
                          display: 'flex',
                          gap: '0.75rem',
                          alignItems: 'center',
                          paddingTop: '0.85rem',
                          borderTop: '1px solid var(--border-color)',
                          marginTop: '0.25rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <button
                          className="btn"
                          disabled={isActionDisabled}
                          style={{
                            padding: '0.45rem 1.25rem',
                            fontSize: '0.85rem',
                            background: '#10b981',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: isActionDisabled ? 'not-allowed' : 'pointer',
                            fontWeight: 600,
                            opacity: isActionDisabled ? 0.45 : 1,
                            filter: isActionDisabled ? 'saturate(70%) brightness(0.85)' : 'none',
                          }}
                          onClick={() => !isActionDisabled && handleOpenAcceptModal(req)}
                          title={isActionDisabled ? disabledReason : 'Accept Request'}
                        >
                          Accept
                        </button>
                        <button
                          className="btn"
                          disabled={isActionDisabled}
                          style={{
                            padding: '0.45rem 1.25rem',
                            fontSize: '0.85rem',
                            background: '#ef4444',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: isActionDisabled ? 'not-allowed' : 'pointer',
                            fontWeight: 600,
                            opacity: isActionDisabled ? 0.45 : 1,
                            filter: isActionDisabled ? 'saturate(70%) brightness(0.85)' : 'none',
                          }}
                          onClick={() => !isActionDisabled && handleOpenDeclineModal(req)}
                          title={isActionDisabled ? disabledReason : 'Decline Request'}
                        >
                          Decline
                        </button>
                        <button
                          className="btn btn-secondary"
                          disabled={isActionDisabled}
                          style={{
                            padding: '0.45rem 1.25rem',
                            fontSize: '0.85rem',
                            width: 'auto',
                            margin: 0,
                            fontWeight: 600,
                            background: 'var(--accent-glow)',
                            color: 'var(--accent-primary)',
                            borderColor: 'var(--accent-primary)',
                            cursor: isActionDisabled ? 'not-allowed' : 'pointer',
                            opacity: isActionDisabled ? 0.45 : 1,
                            filter: isActionDisabled ? 'saturate(70%) brightness(0.85)' : 'none',
                          }}
                          onClick={() => !isActionDisabled && handleOpenProposalModal(req)}
                          title={isActionDisabled ? disabledReason : 'Submit Proposal'}
                        >
                          Proposal
                        </button>
                        <button
                          className="btn btn-secondary"
                          disabled={false}
                          style={{
                            padding: '0.45rem 1.25rem',
                            fontSize: '0.85rem',
                            width: 'auto',
                            margin: 0,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                          onClick={() => setViewingReq(req)}
                        >
                          View Items
                        </button>

                        {isPoGen && (
                          <span style={{ fontSize: '0.8rem', color: '#3b82f6', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginLeft: 'auto' }}>
                            ✓ Purchase Order Generated by Buyer
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ))}
            </div>
          )}
        </div>

      </main>

      {/* MODAL: ACCEPT COLLABORATION REQUEST */}
      {acceptModalReq && (
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div className="glass-card" style={{ width: '90%', maxWidth: '600px', padding: '2rem' }}>
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>Accept Collaboration Request</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Accept collaboration request for "<strong>{acceptModalReq.title}</strong>" from Buyer {acceptModalReq.buyerName}.
            </p>

            {modalError && <div className="alert-error" style={{ marginBottom: '1.25rem' }}>{modalError}</div>}

            <div className="form-group">
              <label className="form-label">Accept Comments / Remarks *</label>
              <textarea
                className="form-input"
                rows={4}
                placeholder="Enter mandatory comments for accepting this collaboration request (will be sent to Buyer's Notifications)..."
                value={acceptComments}
                onChange={(e) => setAcceptComments(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setAcceptModalReq(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: '#10b981', borderColor: '#10b981' }}
                onClick={handleSubmitAccept}
              >
                Accept & Send Comments
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DECLINE COLLABORATION REQUEST */}
      {declineModalReq && (
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div className="glass-card" style={{ width: '90%', maxWidth: '600px', padding: '2rem' }}>
            <h3 className="card-title" style={{ marginBottom: '0.5rem', color: '#ef4444' }}>Decline Collaboration Request</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Decline collaboration request for "<strong>{declineModalReq.title}</strong>" from Buyer {declineModalReq.buyerName}.
            </p>

            {modalError && <div className="alert-error" style={{ marginBottom: '1.25rem' }}>{modalError}</div>}

            <div className="form-group">
              <label className="form-label">Decline Reason / Comments *</label>
              <textarea
                className="form-input"
                rows={4}
                placeholder="Enter mandatory reason/comments for declining this collaboration request (will be sent to Buyer's Notifications)..."
                value={declineComments}
                onChange={(e) => setDeclineComments(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeclineModalReq(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, padding: '0.5rem 1.25rem', cursor: 'pointer' }}
                onClick={handleSubmitDecline}
              >
                Decline & Send Reason
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SUPPLIER PROPOSALS POPUP */}
      {proposalModalReq && (
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div className="glass-card" style={{ width: '90%', maxWidth: '600px', padding: '2rem' }}>
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>Supplier Proposal</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Send proposal comments for "<strong>{proposalModalReq.title}</strong>" to Buyer {proposalModalReq.buyerName}
            </p>

            {modalError && <div className="alert-error" style={{ marginBottom: '1.25rem' }}>{modalError}</div>}

            <div className="form-group">
              <label className="form-label">Proposal Comments / Content *</label>
              <textarea
                className="form-input"
                rows={5}
                placeholder="Enter mandatory proposal comments, detailed proposal terms, pricing adjustments, delivery timeframe, etc."
                value={proposalText}
                onChange={(e) => setProposalText(e.target.value)}
                required
              />
            </div>

            {/* Optional File Attachment */}
            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Attach Proposal Document <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 400 }}>(Optional - Max 10 MB)</span></span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>.docx, .xlsx, .txt, .pdf</span>
              </label>

              <div
                style={{
                  border: '1px dashed var(--border-color, #475569)',
                  borderRadius: '8px',
                  padding: '1rem',
                  background: 'var(--bg-secondary, rgba(255, 255, 255, 0.02))',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                {!proposalFile ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <label
                      className="btn btn-secondary"
                      style={{
                        cursor: 'pointer',
                        padding: '0.4rem 0.85rem',
                        fontSize: '0.82rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        margin: 0,
                      }}
                    >
                      <span>📎</span> Choose File
                      <input
                        type="file"
                        accept=".docx,.xlsx,.txt,.pdf"
                        onChange={handleProposalFileChange}
                        disabled={proposalUploading}
                        style={{ display: 'none' }}
                      />
                    </label>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      No file chosen yet (formats: .docx, .xlsx, .txt, .pdf up to 10 MB)
                    </span>
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'var(--bg-primary, #0f172a)',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color, #334155)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                      <span style={{ fontSize: '1.2rem' }}>📄</span>
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                          {proposalFile.name}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {(proposalFile.size / (1024 * 1024)).toFixed(2)} MB
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProposalFile(null)}
                      disabled={proposalUploading}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        padding: '0.2rem 0.5rem',
                      }}
                    >
                      ✕ Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setProposalModalReq(null);
                  setProposalFile(null);
                }}
                disabled={proposalUploading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSendProposal}
                disabled={proposalUploading}
              >
                {proposalUploading ? 'Sending...' : 'Send Proposal'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW ITEMS DETAILS */}
      {viewingReq && (
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div className="glass-card" style={{ width: '90%', maxWidth: '650px', padding: '2rem', maxHeight: '85vh', overflowY: 'auto' }}>
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>Items for "{viewingReq.title}"</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Buyer: {viewingReq.buyerName} ({viewingReq.buyerEmail})
            </p>

            {viewingReq.items && viewingReq.items.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem' }}>Product Name</th>
                    <th style={{ padding: '0.5rem' }}>Description</th>
                    <th style={{ padding: '0.5rem' }}>Qty</th>
                    <th style={{ padding: '0.5rem' }}>Unit</th>
                    <th style={{ padding: '0.5rem' }}>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {viewingReq.items.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '0.5rem', fontWeight: 600 }}>{item.productName}</td>
                      <td style={{ padding: '0.5rem' }}>{item.fullDescription}</td>
                      <td style={{ padding: '0.5rem' }}>{item.quantity}</td>
                      <td style={{ padding: '0.5rem' }}>{item.unitMeasure}</td>
                      <td style={{ padding: '0.5rem' }}>{item.currencyType ? `${item.currencyType} ` : '$'}{item.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ color: 'var(--text-muted)', padding: '1rem', textAlign: 'center' }}>No items attached.</div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setViewingReq(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default CollaborationRequestNotificationPage;
