import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import './UserDashboard.css';

// SVG Icons
const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);

const SignOutIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
    <polyline points="16 17 21 12 16 7"></polyline>
    <line x1="21" y1="12" x2="9" y2="12"></line>
  </svg>
);

const ShieldCheckIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3FBFAC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    <polyline points="9 12 11 14 15 10"></polyline>
  </svg>
);

const ClockIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D5A035" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"></circle>
    <polyline points="12 6 12 16 14"></polyline>
  </svg>
);

const FileListIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8FB5DC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="16" y1="13" x2="8" y2="13"></line>
    <line x1="16" y1="17" x2="8" y2="17"></line>
  </svg>
);

const EditIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
  </svg>
);

const EyeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>
);

const AlertTriangleIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
    <line x1="12" y1="9" x2="12" y2="13"></line>
    <line x1="12" y1="17" x2="12.01" y2="17"></line>
  </svg>
);

export default function UserDashboard() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Helper to determine status color tier if missing from DB
  const getStatusTier = (status, dbTier) => {
    if (dbTier) return dbTier;
    if (!status) return 'med';
    const lower = status.toLowerCase();
    if (lower.includes('validated') || lower.includes('accepted')) return 'low';
    if (lower.includes('action') || lower.includes('error') || lower.includes('rejected')) return 'high';
    if (lower.includes('validation failed')) return 'validation';
    return 'med';
  };

  // Format raw Supabase database record into UI component object
  const formatClaim = (claim) => {
    const status = claim.status || 'Processing';
    const statusTier = getStatusTier(status, claim.status_tier);
    const pipelines = claim.pipeline_status || {};

    return {
      rawId: claim.id,
      id: claim.claim_reference || claim.id,
      date: claim.created_at
        ? new Date(claim.created_at).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
        : 'N/A',
      status: status,
      statusTier: statusTier,
      pipelines: {
        narrative: pipelines.narrative || 'Pending',
        photos: pipelines.photos || pipelines.vision || 'Pending',
        invoice: pipelines.invoice || 'Pending',
        police: pipelines.police || 'Pending'
      },
      invalidInputs: claim.invalid_inputs || claim.invalidInputs || [],
      validationComment: claim.validation_comments,
    };
  };

  useEffect(() => {
    let subscription;

    const fetchUserClaimsAndSubscribe = async () => {
      try {
        // 1. Get authenticated user
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
          navigate('/signin');
          return;
        }

        // 2. Query user's claims from Supabase DB
        const { data, error } = await supabase
          .from('claims')
          .select('*')
          .eq('user_email', user.email)
          .order('created_at', { ascending: false });

        if (error) throw error;

        setClaims(data.map(formatClaim));

        // 3. Realtime subscription for live database updates
        subscription = supabase
          .channel('realtime:public:claims')
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'claims',
              filter: `user_email=eq.${user.email}`
            },
            (payload) => {
              if (payload.eventType === 'UPDATE') {
                const updatedClaim = payload.new;
                setClaims((prevClaims) =>
                  prevClaims.map((c) =>
                    (c.rawId === updatedClaim.id || c.id === updatedClaim.claim_reference)
                      ? formatClaim(updatedClaim)
                      : c
                  )
                );
              } else if (payload.eventType === 'INSERT') {
                setClaims((prevClaims) => [formatClaim(payload.new), ...prevClaims]);
              }
            }
          )
          .subscribe();

      } catch (error) {
        console.error('Error fetching user claims:', error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchUserClaimsAndSubscribe();

    return () => {
      if (subscription) supabase.removeChannel(subscription);
    };
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/signin');
  };

  // Navigates to ClaimDetails with mode parameter (supports both query param and route state)
  // 1. For "View Claim" / standard claims:
  const handleViewClaim = (claimId) => {
    navigate(`/view-claim/${claimId}`);
  };

  // 2. For "Edit Claim" button:
  const handleEditClaim = (claimId) => {
    navigate(`/edit-claim/${claimId}`);
  };

  const getPipelineClass = (val) => {
    if (!val) return 'dot-na';
    const lower = val.toLowerCase();
    if (lower === 'ok') return 'dot-ok';
    if (lower === 'running') return 'dot-running';
    if (lower === 'mismatch' || lower === 'action required' || lower === 'error' || lower.includes('failed')) return 'dot-mismatch';
    return 'dot-pending';
  };

  if (loading) {
    return (
      <div className="user-dash-page">
        <div className="wrap" style={{ paddingTop: '5rem', textAlign: 'center' }}>
          <p>Loading your claims console...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="user-dash-page">
      <header className="site-header">
        <div className="navrow">
          <Link to="/" className="brand">
            <span className="brand-mark">C</span>
            <div className="brand-text">
              <span className="brand-name">ClaimValidator</span>
              <span className="brand-sub">MULTIMODAL AI BRAINS</span>
            </div>
          </Link>

          <div className="nav-actions">
            <Link to="/submit-claim" className="btn-new-claim">
              <PlusIcon /> New Claim
            </Link>
            <button onClick={handleSignOut} className="btn-signout">
              Sign Out <SignOutIcon />
            </button>
          </div>
        </div>
      </header>

      <main className="user-dash-main">
        <div className="wrap">
          <div className="dash-header">
            <div className="dash-title-group">
              <div className="header-badge">LIVE MONITORING CONSOLE</div>
              <h1>My Claim Dashboard</h1>
              <p>Track real-time status and status updates across all your submitted claim evidence.</p>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-card-head">
                <span className="stat-label">TOTAL SUBMITTED</span>
                <div className="stat-icon-bg"><FileListIcon /></div>
              </div>
              <span className="stat-value">{claims.length}</span>
              <span className="stat-subtext">Across all modalities</span>
            </div>

            <div className="stat-card card-amber">
              <div className="stat-card-head">
                <span className="stat-label">ACTIVE PROCESSING</span>
                <div className="stat-icon-bg"><ClockIcon /></div>
              </div>
              <span className="stat-value amber-glow">
                {claims.filter(c => c.status?.toLowerCase().includes('processing')).length}
              </span>
              <span className="stat-subtext">Pipelines evaluating</span>
            </div>

            <div className="stat-card card-teal">
              <div className="stat-card-head">
                <span className="stat-label">VALIDATED CLAIMS</span>
                <div className="stat-icon-bg"><ShieldCheckIcon /></div>
              </div>
              <span className="stat-value teal-glow">
                {claims.filter(c => c.status?.toLowerCase().includes('accepted') || c.status?.toLowerCase().includes('approved')).length}
              </span>
              <span className="stat-subtext">Passed verification</span>
            </div>
          </div>

          <div className="claims-card">
            <div className="claims-card-header">
              <div className="table-title-group">
                <h3>Submitted Claims History</h3>
                <span className="records-count">{claims.length} Records</span>
              </div>
              <div className="legend-pills">
                <span className="legend-item"><span className="legend-dot ok"></span> Narrative (N)</span>
                <span className="legend-item"><span className="legend-dot ok"></span> Vision (V)</span>
                <span className="legend-item"><span className="legend-dot ok"></span> Invoice (I)</span>
                <span className="legend-item"><span className="legend-dot ok"></span> Police (P)</span>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="claims-table">
                <thead>
                  <tr>
                    <th>CLAIM REF</th>
                    <th>DATE</th>
                    <th>VALIDATION STATUS</th>
                    <th>AI PIPELINES STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '2rem' }}>
                        No claims submitted yet. Click "New Claim" above to begin.
                      </td>
                    </tr>
                  ) : (
                    claims.map((claim) => {
                      const isActionRequired = claim.status === 'Validation Failed';
                      const isValidated = claim.status !== 'Validation Failed' && claim.status !== 'Submitted ';
                      
                      console.log("Checking claim data:", claim);

                      return (
                        <tr key={claim.id} className="claim-row">
                          <td className="claim-ref">
                            <span className="ref-tag">{claim.id}</span>
                          </td>
                          <td className="date-cell">{claim.date}</td>
                          <td>
                            <div className="status-cell-wrapper">
                              <span className={`status-badge status-badge--${claim.statusTier}`}>
                                <span className="status-dot"></span> {claim.status}
                              </span>

                              {isActionRequired && claim.invalidInputs && claim.invalidInputs.length > 0 && (
                                <div>
                                {/* The Tag */}
                                <div className="error-details-tag" style={{ display: 'inline-flex', marginBottom: '4px' }}>
                                  <AlertTriangleIcon /> Issue in: {claim.invalidInputs.join(', ')}
                                </div>
                                
                                {/* The Comment (forced to a new line) */}
                                {claim.validationComment && claim.validationComment.length > 0 && (
                                  <div className="mt-1">
                                  {claim.validationComment.map((comment, index) => (
                                    <div key={index} className="text-xs text-red-500 font-medium" style={{ display: 'block' }}>
                                      • {comment}
                                    </div>
                                  ))}
                                </div>
                                )}
                              </div>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="pipeline-dots">
                              <span title={`Narrative: ${claim.pipelines.narrative}`} className={`dot ${getPipelineClass(claim.pipelines.narrative)}`}>N</span>
                              <span title={`Vision AI: ${claim.pipelines.photos}`} className={`dot ${getPipelineClass(claim.pipelines.photos)}`}>V</span>
                              <span title={`Invoice OCR: ${claim.pipelines.invoice}`} className={`dot ${getPipelineClass(claim.pipelines.invoice)}`}>I</span>
                              <span title={`Police Report: ${claim.pipelines.police}`} className={`dot ${getPipelineClass(claim.pipelines.police)}`}>P</span>
                            </div>
                          </td>
                          <td className="actions-cell">
                            {isActionRequired ? (
                              // Check if it's the exact AI lock comment
                              claim.validationComment?.includes('AI image detected') ? (
                                <span className="action-locked text-red-500" title="Locked for admin review">
                                  🔒 Edit Blocked
                                </span>
                              ) : (
                                // If it's a normal error, or an unlocked error, show the button
                                <button
                                  onClick={() => handleEditClaim(claim.id)}
                                  className="btn-edit-claim"
                                  title="Click to correct invalid files"
                                >
                                  <EditIcon /> Edit Claim
                                </button>
                              )
                            ) : isValidated ? (
                              <button
                                onClick={() => handleViewClaim(claim.id)}
                                className="btn-view-claim"
                                title="Click to view submitted details and admin decision"
                              >
                                <EyeIcon /> View Claim
                              </button>
                            ) : (
                              <span className="action-none">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}