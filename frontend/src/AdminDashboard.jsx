import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import { supabase } from './supabaseClient';
import './AdminDashboard.css';

// SVG Icons
const RefreshIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);

const CrossIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);

const AlertIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <line x1="12" y1="9" x2="12"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

const SignOutIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
    <polyline points="16 17 21 12 16 7"></polyline>
    <line x1="21" y1="12" x2="9" y2="12"></line>
  </svg>
);

const PdfIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="16" y1="13" x2="8" y2="13"></line>
    <line x1="16" y1="17" x2="8" y2="17"></line>
    <polyline points="10 9 9 9 8 9"></polyline>
  </svg>
);

const EyeIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>
);

const ChevronLeftIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6"></polyline>
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"></polyline>
  </svg>
);

// Deduplication Helper: Matched Parts
const getUniqueMatchedParts = (pair) => {
  if (!pair) return [];
  const matchValues = (pair.matches || []).map((m) => {
    const values = Object.values(m);
    return values.length > 1 ? values[1] : values[0];
  });
  const consistent = pair.consistent_parts || [];
  return [...new Set([...matchValues, ...consistent])].filter(Boolean);
};

// Deduplication Helper: Missing Parts
const getUniqueMissingParts = (pair) => {
  if (!pair) return [];
  const missingMap = new Map();
  (pair.inconsistent_parts || []).forEach((part) => {
    if (part) missingMap.set(part, { part, only_in: 'N/A' });
  });
  (pair.missings || []).forEach((m) => {
    if (m && m.part) missingMap.set(m.part, m);
  });
  return Array.from(missingMap.values());
};

export default function AdminDashboard() {
  const { claimId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const isDecisionMode = location.state?.decisionMode ?? true;

  const [claimData, setClaimData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const [showInputsModal, setShowInputsModal] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [activeDocument, setActiveDocument] = useState(null);

  const [currentImageIdx, setCurrentImageIdx] = useState(0);

  const [adminNotes, setAdminNotes] = useState('');
  const [decisionStatus, setDecisionStatus] = useState('PENDING_REVIEW');
  const [actionFeedback, setActionFeedback] = useState(null);

  // 1. Single useEffect for route changes
  useEffect(() => {
    fetchClaimData();
  }, [claimId]);

  // 2. Direct fetch and state initialization
  const fetchClaimData = async () => {
    if (!claimId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\$/i.test(claimId);

      let query = supabase.from('claims').select('*');

      if (isUuid) {
        query = query.or(`id.eq.${claimId},claim_reference.eq.${claimId}`);
      } else {
        query = query.eq('claim_reference', claimId);
      }

      const { data, error } = await query.maybeSingle();

      if (error) throw error;

      if (data) {
        setClaimData(data);
        // Initialize decision status and comment directly from DB columns
        setDecisionStatus(data.status || 'Pending Review');
        setAdminNotes(data.admin_comment || '');
      } else {
        setClaimData(null);
      }
    } catch (err) {
      console.error('Error fetching claim from Supabase:', err.message);
      setClaimData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isDecisionMode && !adminNotes && claimData) {
      setAdminNotes(
        claimData.admin_comment ||
          'Claim verified against invoice and police report. All documents line up. Approved for reimbursement.'
      );
      setDecisionStatus(claimData.decision_status || 'ACCEPTED');
    }
  }, [isDecisionMode, claimData]);

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    navigate('/signin');
  };

  const handleDecision = async (newStatus) => {
    if (!isDecisionMode) return;
  
    // 1. Determine final comment (use default string if empty)
    let finalComment = adminNotes.trim();
  
    if (!finalComment) {
      if (newStatus === 'Accepted') {
        finalComment = 'All documents match the reported incident.';
      } else if (newStatus === 'Rejected') {
        finalComment = 'We are sorry to inform you that your claim request has been rejected.';
      } else if (newStatus === 'Flagged') {
        finalComment = 'Claim flagged for manual audit review.';
      }
    }
  
    // 2. Optimistically update local state
    setAdminNotes(finalComment);
    setDecisionStatus(newStatus);
  
    // 3. Persist to Supabase ('status' and 'admin_comment' columns)
    try {
      let query = supabase.from('claims').update({
        status: newStatus,
        admin_comment: finalComment
      });
  
      if (claimData?.id) {
        query = query.eq('id', claimData.id);
      } else {
        query = query.eq('claim_reference', claimId);
      }
  
      const { error } = await query;
      if (error) throw error;
  
      setActionFeedback({
        type: 'success',
        message: `Claim status updated to "${newStatus}" successfully.`
      });
  
      // Sync claimData state
      setClaimData((prev) => ({
        ...prev,
        status: newStatus,
        admin_comment: finalComment
      }));
    } catch (err) {
      console.error('Failed to update decision in Supabase:', err);
      setActionFeedback({
        type: 'error',
        message: `Failed to save decision: ${err.message}`
      });
    }
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleViewDocument = (fileData) => {
    const targetUrl =
      fileData?.url && fileData.url !== '#' && fileData.url !== ''
        ? fileData.url
        : 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

    setActiveDocument({
      name: fileData?.name || 'Document.pdf',
      url: targetUrl
    });
  };

  const getRiskColorClass = (level) => {
    switch (level?.toUpperCase()) {
      case 'HIGH':
        return 'badge-risk-high';
      case 'MEDIUM':
        return 'badge-risk-medium';
      case 'LOW':
        return 'badge-risk-low';
      default:
        return 'badge-risk-neutral';
    }
  };

  // Loading Guard
  if (isLoading) {
    return (
      <div className="admin-page" style={{ padding: '60px', textAlign: 'center', color: '#fff' }}>
        <h2>Loading Claim #{claimId}...</h2>
      </div>
    );
  }

  // Not Found Guard
  if (!claimData) {
    return (
      <div className="admin-page" style={{ padding: '60px', textAlign: 'center', color: '#fff' }}>
        <h2>Claim Not Found</h2>
        <p>No database record found matching ID: {claimId}</p>
        <button
          onClick={() => navigate('/admin/users')}
          className="btn-action refresh-btn"
          style={{ marginTop: '20px' }}
        >
          Back to Users Directory
        </button>
      </div>
    );
  }

  // Derived Fields & Normalization
  const displayClaimId = claimData.claim_reference || claimData.claim_id || claimData.id || claimId;
  const policyholderName = claimData.policyholder || claimData.full_name || claimData.user_email || 'Policyholder';
  const submissionDate = claimData.created_at || claimData.timestamp || new Date().toISOString();
  // Cleanly extract from your 'risk' column and handle casing (e.g., 'High' -> 'HIGH')
  const riskLevel = (claimData?.risk || 'LOW').toUpperCase();

  // Calculate percentage width strictly from the text level
  const riskWidth = riskLevel === "HIGH" ? 85 : riskLevel === 'MEDIUM' ? 50 : 20;

  const consistencyData = claimData.consistency_output || claimData.consistency_layer || {};
  const rawImages = claimData.image_urls || claimData.pipelines?.vision_cv?.images || [];

  const visionImages = (Array.isArray(rawImages) ? rawImages : []).map((img, idx) => {
    if (typeof img === 'string') {
      return {
        id: idx,
        title: `Vehicle Photo ${idx + 1}`,
        url: img
      };
    }
    return {
      id: img.id || idx,
      title: img.title || `Vehicle Photo ${idx + 1}`,
      url: img.url || img.image_url || img.src || ''
    };
  });

  const handlePrevImage = () => {
    if (visionImages.length === 0) return;
    setCurrentImageIdx((prev) => (prev === 0 ? visionImages.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    if (visionImages.length === 0) return;
    setCurrentImageIdx((prev) => (prev === visionImages.length - 1 ? 0 : prev + 1));
  };

  const pairwisePairs = [
    { key: 'description_invoice', label: 'User Description ↔ Invoice' },
    { key: 'image_invoice', label: 'Image ↔ Invoice' },
    { key: 'invoice_police_report', label: 'Invoice ↔ Police Report' },
    { key: 'image_description', label: 'Image ↔ User Description' },
    { key: 'description_police_report', label: 'User Description ↔ Police Report' },
    { key: 'image_police_report', label: 'Image ↔ Police Report' }
  ];

  return (
    <div className="admin-page">
      {/* HEADER NAVBAR */}
      <header className="site-header">
        <div className="wrap navrow">
          <Link to="/" className="brand">
            <span className="brand-mark">C</span>
            <div className="brand-text">
              <span className="brand-name">ClaimValidator</span>
              <span className="brand-sub">AI SHIELD PORTAL</span>
            </div>
          </Link>

          <div className="header-links">
            <Link to="/admin/users" className="nav-badge-link">
              Users Directory
            </Link>
            <Link to="/dashboard" className="nav-badge-link">
              My Dashboard
            </Link>
            <button onClick={handleSignOut} className="signout-btn">
              Sign Out <SignOutIcon />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="admin-main">
        <div className="wrap">
          {/* HEADER & CLAIM OVERVIEW */}
          <div className="dash-header">
            <div className="dash-header-left">
              <div className="header-top-bar">
                <span className="header-badge">
                  {isDecisionMode ? 'ADMIN EVALUATION CONSOLE' : 'CLAIM OUTPUT VIEWER'}
                </span>
                <span className="status-live">● Live Stream</span>
              </div>
              <div className="claim-title-row">
                <h1>
                  Claim Output: <span className="highlight-id">{displayClaimId}</span>
                </h1>
                <span className={`status-pill status-${decisionStatus.toLowerCase()}`}>
                  {decisionStatus.replace('_', ' ')}
                </span>
              </div>

              {/* Policy number string removed as requested */}
              <p className="claim-meta">
                Policyholder: <strong>{policyholderName}</strong> | Submitted:{' '}
                {new Date(submissionDate).toLocaleString()}
              </p>
            </div>

            <div className="dash-header-actions">
              <button onClick={() => setShowInputsModal(true)} className="btn-action inputs-btn">
                <EyeIcon /> View Client Inputs
              </button>

              <button onClick={() => setShowPdfModal(true)} className="btn-action pdf-btn">
                <PdfIcon /> Preview PDF Report
              </button>

              <button onClick={fetchClaimData} className="btn-action refresh-btn" disabled={isLoading}>
                <RefreshIcon /> {isLoading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>

          {/* TOP METRICS CARDS */}
          <div className="metrics-grid">
            {/* Risk Level Metric Card */}
            <div className={`metric-card risk-card ${getRiskColorClass(riskLevel)}`}>
              <div className="metric-header">
                <span className="metric-label">RISK LEVEL</span>
              </div>
              <div className="metric-value-container">
                <span className="metric-value" style={{ fontSize: '2rem', textTransform: 'uppercase' }}>
                  {riskLevel}
                </span>
              </div>
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill risk-fill"
                  style={{ width: `${riskWidth}%` }}
                ></div>
              </div>
            </div>

            {/* Overall Consistency Score */}
            <div className="metric-card consistency-card">
              <div className="metric-header">
                <span className="metric-label">OVERALL CONSISTENCY</span>
                <span className="metric-badge">Cross-Modal</span>
              </div>
              <div className="metric-value-container">
                <span className="metric-value">
                  {((consistencyData.overall_consistency_score || 0) * 100).toFixed(0)}%
                </span>
              </div>
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill consistency-fill"
                  style={{ width: `${(consistencyData.overall_consistency_score || 0) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* CONSISTENCY LAYER SECTION */}
          <section className="dashboard-section">
            <div className="section-title-row">
              <h2 className="section-title">Consistency Layer Analysis</h2>
              <span className="overall-score-pill">
                Overall: <strong>{((consistencyData.overall_consistency_score || 0) * 100).toFixed(0)}%</strong>
              </span>
            </div>

            <div className="consistency-grid">
              {pairwisePairs.map(({ key, label }) => {
                const pair = consistencyData[key];
                if (!pair) return null;

                const scorePct = ((pair.consistency_score || 0) * 100).toFixed(1);
                const uniqueMatchedParts = getUniqueMatchedParts(pair);
                const uniqueMissingParts = getUniqueMissingParts(pair);

                return (
                  <div key={key} className="consistency-card">
                    <div className="consistency-card-header">
                      <span className="pair-title">{label}</span>
                      <span className={`pair-score ${pair.consistency_score >= 0.8 ? 'high-score' : 'med-score'}`}>
                        {scorePct}%
                      </span>
                    </div>

                    <div className="consistency-card-body">
                      {pair.is_car_info_consistent !== undefined && (
                        <div className="info-consistency-tag">
                          <span>Car Info Consistent:</span>
                          <strong className={pair.is_car_info_consistent ? 'txt-green' : 'txt-red'}>
                            {pair.is_car_info_consistent ? 'YES' : 'NO'}
                          </strong>
                        </div>
                      )}

                      <div className="parts-block">
                        <span className="parts-label txt-green">
                          ● Matched / Consistent Parts ({uniqueMatchedParts.length}):
                        </span>
                        <div className="tags-row">
                          {uniqueMatchedParts.map((part, i) => (
                            <span key={i} className="part-tag tag-match">
                              {part}
                            </span>
                          ))}
                        </div>
                      </div>

                      {uniqueMissingParts.length > 0 && (
                        <div className="parts-block">
                          <span className="parts-label txt-warning">
                            Missing Parts ({uniqueMissingParts.length}):
                          </span>
                          <div className="missing-list">
                            {uniqueMissingParts.map((m, i) => (
                              <div key={i} className="missing-item">
                                <span className="part-name">{m.part}</span>
                                {m.only_in !== 'N/A' && (
                                  <span className="only-in-tag">
                                    Only in: <strong>{m.only_in}</strong>
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* VEHICLE DAMAGE INSPECTION PHOTOS */}
          <section className="dashboard-section">
            <div className="section-title-row">
              <h2 className="section-title">Vehicle Damage Inspection Photos</h2>
              <span className="header-badge">Vision CV Inspection</span>
            </div>

            <div className="single-image-inspection-card">
              {visionImages.length > 0 ? (
                <div className="image-carousel-container">
                  <div className="carousel-header">
                    <span className="carousel-title">{visionImages[currentImageIdx]?.title}</span>
                    <span className="carousel-counter">
                      Image {currentImageIdx + 1} of {visionImages.length}
                    </span>
                  </div>

                  <div className="carousel-viewer">
                    <button className="carousel-btn btn-prev" onClick={handlePrevImage} title="Previous Image">
                      <ChevronLeftIcon />
                    </button>

                    <div className="image-frame">
                      <img
                        src={visionImages[currentImageIdx]?.url}
                        alt={visionImages[currentImageIdx]?.title}
                        className="car-image-slide"
                      />
                      <div className="segmentation-overlay-badge">CV Damage Mask Active</div>
                    </div>

                    <button className="carousel-btn btn-next" onClick={handleNextImage} title="Next Image">
                      <ChevronRightIcon />
                    </button>
                  </div>
                </div>
              ) : (
                <p style={{ padding: '20px', color: '#888' }}>No vehicle damage photos attached to this claim.</p>
              )}
            </div>
          </section>

          {/* FINAL ADMIN DECISION & REMARKS */}
          <section className="dashboard-section">
            <h2 className="section-title">Final Admin Decision & Remarks</h2>
            <div className="decision-card">
              
              {/* Action Feedback Banner */}
              {actionFeedback && (
                <div className={`feedback-alert feedback-${actionFeedback.type}`} style={{ marginBottom: '15px' }}>
                  {actionFeedback.message}
                </div>
              )}

              {/* Read-Only Status Banner (Only visible when viewing recorded output) */}
              {!isDecisionMode && (
                <div className="feedback-alert feedback-success" style={{ marginBottom: '20px' }}>
                  ✓ Decision Recorded: <strong>{(claimData?.status || decisionStatus || 'ACCEPTED').toUpperCase()}</strong> (Read-Only Mode)
                </div>
              )}

              {/* Notes Textarea */}
              <div className="decision-form-group">
                <label htmlFor="adminNotes">
                  {isDecisionMode
                    ? 'Admin Review Notes & Justification Remarks:'
                    : 'Recorded Admin Review Notes:'}
                </label>
                <textarea
                  id="adminNotes"
                  rows="4"
                  placeholder={
                    isDecisionMode
                      ? 'Enter detailed reasons, notes for policyholder, or internal audit remarks...'
                      : 'No notes recorded.'
                  }
                  value={isDecisionMode ? adminNotes : (claimData?.admin_comment || adminNotes)}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  disabled={!isDecisionMode}
                  className="admin-textarea"
                  style={
                    !isDecisionMode
                      ? { opacity: 0.85, cursor: 'not-allowed', backgroundColor: '#0D0D0D' }
                      : {}
                  }
                />
              </div>

              {/* Decision Action Buttons */}
              <div className="decision-actions-row">
                <button
                  type="button"
                  onClick={() => handleDecision('Accepted')}
                  disabled={!isDecisionMode}
                  className="btn-decision btn-accept"
                  style={
                    !isDecisionMode && (claimData?.status || decisionStatus) !== 'Accepted'
                      ? { opacity: 0.35, cursor: 'not-allowed' }
                      : {}
                  }
                >
                  <CheckIcon /> {isDecisionMode ? 'Accept Claim' : 'Claim Accepted'}
                </button>

                <button
                  type="button"
                  onClick={() => handleDecision('Rejected')}
                  disabled={!isDecisionMode}
                  className="btn-decision btn-reject"
                  style={
                    !isDecisionMode && (claimData?.status || decisionStatus) !== 'Rejected'
                      ? { opacity: 0.35, cursor: 'not-allowed' }
                      : {}
                  }
                >
                  <CrossIcon /> {isDecisionMode ? 'Reject Claim' : 'Claim Rejected'}
                </button>

                <button
                  type="button"
                  onClick={() => handleDecision('Flagged')}
                  disabled={!isDecisionMode}
                  className="btn-decision btn-flag"
                  style={
                    !isDecisionMode && (claimData?.status || decisionStatus) !== 'Flagged'
                      ? { opacity: 0.35, cursor: 'not-allowed' }
                      : {}
                  }
                >
                  <AlertIcon /> {isDecisionMode ? 'Flag for Audit' : 'Flagged for Audit'}
                </button>
              </div>

            </div>
          </section>
        </div>
      </main>

      {/* MODAL 1: VIEW CLIENT INPUTS */}
      {showInputsModal && (
        <div className="modal-overlay" onClick={() => setShowInputsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                Client Submitted Inputs — Claim <span className="highlight-id">{displayClaimId}</span>
              </h3>
              <button className="close-btn" onClick={() => setShowInputsModal(false)}>
                <CrossIcon />
              </button>
            </div>
            <div className="modal-body">
              <div className="input-group">
                <label className="input-label">User Incident Description:</label>
                <div className="input-box-text">
                  {claimData.user_description || claimData.client_inputs?.description || 'No description provided.'}
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Uploaded Vehicle Photos ({visionImages.length}):</label>
                <div className="inputs-photos-grid">
                  {visionImages.map((img) => (
                    <div key={img.id} className="input-photo-card">
                      <img src={img.url} alt={img.title} />
                      <span>{img.title}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Uploaded Verification Documents:</label>
                <div className="input-files-row">
                  <div className="file-card">
                    <PdfIcon />
                    <div className="file-info">
                      <strong>Repair Invoice Document</strong>
                      <span>{claimData.invoice_url ? 'Invoice.pdf' : 'Not Provided'}</span>
                    </div>
                    {claimData.invoice_url && (
                      <button
                        type="button"
                        onClick={() => handleViewDocument({ name: 'Invoice.pdf', url: claimData.invoice_url })}
                        className="btn-file-view"
                      >
                        View File
                      </button>
                    )}
                  </div>

                  <div className="file-card">
                    <PdfIcon />
                    <div className="file-info">
                      <strong>Police Report Document</strong>
                      <span>{claimData.police_report_url ? 'PoliceReport.pdf' : 'Not Provided'}</span>
                    </div>
                    {claimData.police_report_url && (
                      <button
                        type="button"
                        onClick={() => handleViewDocument({ name: 'PoliceReport.pdf', url: claimData.police_report_url })}
                        className="btn-file-view"
                      >
                        View File
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: DIRECT PDF FILE VIEWER */}
      {activeDocument && (
        <div className="modal-overlay" onClick={() => setActiveDocument(null)}>
          <div className="modal-content doc-viewer-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="doc-modal-title">
                <PdfIcon />
                <span>{activeDocument.name}</span>
              </div>
              <button className="close-btn" onClick={() => setActiveDocument(null)}>
                <CrossIcon />
              </button>
            </div>
            <div className="doc-viewer-body">
              <iframe src={activeDocument.url} title={activeDocument.name} className="doc-pdf-iframe" />
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EMBEDDED PDF AUDIT REPORT PREVIEW */}
      {showPdfModal && (
        <div className="modal-overlay" onClick={() => setShowPdfModal(false)}>
          <div className="modal-content pdf-modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Claim Validation Audit Report — {displayClaimId}</h3>
              <div className="modal-header-actions">
                <button onClick={handleExportPdf} className="btn-action pdf-btn">
                  <PdfIcon /> Export / Print PDF
                </button>
                <button className="close-btn" onClick={() => setShowPdfModal(false)}>
                  <CrossIcon />
                </button>
              </div>
            </div>
            
            <div className="pdf-view-body">
              <div className="report-paper markdown-report">
                {claimData?.report ? (
                  <ReactMarkdown>{claimData.report}</ReactMarkdown>
                ) : (
                  <p style={{ padding: '20px', color: '#888', fontStyle: 'italic' }}>
                    No generated audit report available for this claim.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}