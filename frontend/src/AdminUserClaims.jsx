import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from './supabaseClient';
import './AdminUserClaims.css';

// SVG Icons
const ArrowLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12"></line>
    <polyline points="12 19 5 12 12 5"></polyline>
  </svg>
);

const EyeIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>
);

const GavelIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 13l5 5m-2 2l-5-5m-6-1l7-7 3 3-7 7-3-3z"></path>
    <path d="M3 21h8"></path>
  </svg>
);

const CrossIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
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

const SupportIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
    <line x1="12" y1="2" x2="12" y2="12"></line>
  </svg>
);

const ShieldAlertIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    <line x1="12" y1="8" x2="12" y2="12"></line>
    <line x1="12" y1="16" x2="12.01" y2="16"></line>
  </svg>
);

const CheckIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);

export default function AdminUserClaims() {
  const { userEmail } = useParams();
  const decodedEmail = userEmail ? decodeURIComponent(userEmail) : '';
  const navigate = useNavigate();

  const [userInfo, setUserInfo] = useState(null);
  const [claims, setClaims] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [supportComment, setSupportComment] = useState('');

  // Floating Modals state
  const [selectedInputsClaim, setSelectedInputsClaim] = useState(null);
  const [selectedSupportClaim, setSelectedSupportClaim] = useState(null);
  const [activeDocument, setActiveDocument] = useState(null);
  const [ticketSent, setTicketSent] = useState(false);

  // AI Image Action states inside Modal
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [modalFeedback, setModalFeedback] = useState(null);

  useEffect(() => {
    fetchUserDataAndClaims();

    const claimsSubscription = supabase
      .channel('realtime-claims-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'claims',
          filter: decodedEmail ? `user_email=eq.${decodedEmail}` : undefined,
        },
        () => {
          fetchUserDataAndClaims();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(claimsSubscription);
    };
  }, [userEmail]);

  const fetchUserDataAndClaims = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch User Profile by Email
      if (decodedEmail) {
        const { data: userData, error: userErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('email', decodedEmail)
          .maybeSingle();

        if (!userErr && userData) {
          setUserInfo(userData);
        }
      }

      // 2. Fetch Claims by user_email directly
      const { data: claimsData, error: claimsErr } = await supabase
        .from('claims')
        .select('*')
        .eq('user_email', decodedEmail)
        .order('created_at', { ascending: false });

      if (claimsErr) {
        console.error('Supabase fetch error:', claimsErr.message);
        setClaims([]);
        return;
      }

      // 3. Format Live Database Rows
      if (claimsData && claimsData.length > 0) {
        const formattedClaims = claimsData.map((data) => {
          const invalidInputs = Array.isArray(data.invalid_inputs)
            ? data.invalid_inputs
            : data.invalid_inputs ? [data.invalid_inputs] : [];
            
          const validationComments = Array.isArray(data.validation_comments)
            ? data.validation_comments
            : data.validation_comments ? [data.validation_comments] : [];

          const defaultPipelines = { N: 'passed', V: 'passed', I: 'passed', P: 'passed', C: 'passed', R: 'passed', Rep: 'passed' };
          const dbPipelines = typeof data.pipeline_status === 'object' && data.pipeline_status !== null
            ? data.pipeline_status
            : defaultPipelines;

          const photoUrls = Array.isArray(data.image_urls) 
            ? data.image_urls 
            : data.image_urls ? [data.image_urls] : [];

          return {
            rawId: data.id,
            id: data.claim_reference || data.id,
            created_at: data.created_at,
            status: data.status || 'Submitted',
            decision: data.decision || null,
            invalid_inputs: invalidInputs,
            validation_comments: validationComments,
            validation_error: data.validation_error || invalidInputs.join(', ') || validationComments.join(' | '),
            error_details: data.error_details || null,
            failed_module: data.failed_module || null,
            ai_error_details: data.ai_error_details || null,
            failed_layer: data.failed_layer,
            pipelines: data.pipeline_status || {},
            client_inputs: {
              description: data.narrative || data.user_description || 'No description provided.',
              invoice_file: {
                name: data.invoice_name || (data.invoice_url ? data.invoice_url.split('/').pop() : 'Invoice.pdf'),
                url: data.invoice_url || '#'
              },
              police_report_file: {
                name: data.police_name || (data.police_report_url ? data.police_report_url.split('/').pop() : 'PoliceReport.pdf'),
                url: data.police_report_url || '#'
              },
              photos: photoUrls.map((url, idx) => ({ id: idx + 1, title: `Damage Photo ${idx + 1}`, url }))
            }
          };
        });

        setClaims(formattedClaims);
      } else {
        setClaims([]);
      }
    } catch (error) {
      console.error('Error loading claims repository:', error.message);
      setClaims([]);
    } finally {
      setIsLoading(false);
    }
  };

  // const handleNavigateToOutput = (claimId, isDecisionMode) => {
  //   navigate(`/admin/claim/${claimId}`, { state: { decisionMode: isDecisionMode } });
  // };

  const handleNavigateToOutput = (claimId, isDecisionMode = false) => {
    if (!claimId) {
      console.error("Missing claimId for navigation");
      return;
    }
  
    // Find claim to pass clean reference ID
    const targetClaim = claims.find(c => c.id === claimId || c.rawId === claimId);
    const refId = targetClaim ? targetClaim.id : claimId;
  
    // Navigate directly to /admin/claim/:claimId matching your App.jsx route
    navigate(`/admin/claim/${refId}`, {
      state: {
        decisionMode: isDecisionMode, // true for "Take a Decision", false for "View Output"
        userEmail: userEmail || email // Passes current user's email along in location.state
      }
    });
  };

  const handleOpenPdfViewer = (fileData) => {
    const targetUrl = (fileData?.url && fileData.url !== "#" && fileData.url !== "")
      ? fileData.url 
      : "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";

    setActiveDocument({
      name: fileData?.name || "Document.pdf",
      url: targetUrl
    });
  };

  const handleSendTicket = async () => {
    if (!selectedSupportClaim) return;
  
    // 1. Update local React state
    setClaims(prev => prev.map(c => {
      if (c.id === selectedSupportClaim.id) {
        return {
          ...c,
          technical_failure_admin_comment: supportComment
        };
      }
      return c;
    }));
  
    // 2. Update Supabase database
    if (selectedSupportClaim?.rawId) {
      const { error } = await supabase
        .from('claims')
        .update({
          technical_failure_admin_comment: supportComment
        })
        .eq('id', selectedSupportClaim.rawId);
  
      if (error) {
        console.error('Error updating support comment:', error.message);
      }
    }
  
    // 3. UI feedback feedback and modal cleanup
    setTicketSent(true);
    setTimeout(() => {
      setTicketSent(false);
      setSupportComment('');
      setSelectedSupportClaim(null);
    }, 2000);
  };

// Allow Edit Action (Permit Re-upload)
const handleAllowEdit = async (claimId) => {
  const claim = claims.find(c => c.id === claimId);
  if (!claim) return;

  // Replace "AI image detected" with "AI images detected" in the comments array
  const currentComments = Array.isArray(claim.validation_comments) ? claim.validation_comments : [];
  
  const updatedComments = currentComments.map(comment => 
    comment.replace(/AI image detected/i, 'AI images detected')
  );

  // If "AI image detected" wasn't already in the array, ensure "AI images detected" is included
  if (!updatedComments.includes('AI images detected')) {
    updatedComments.push('AI images detected');
  }

  // 1. Update local React state (only validation_comments)
  setClaims(prev => prev.map(c => {
    if (c.id === claimId) {
      return {
        ...c,
        validation_comments: updatedComments
      };
    }
    return c;
  }));

  // 2. Update Supabase DB (only validation_comments column)
  if (claim?.rawId) {
    await supabase
      .from('claims')
      .update({
        validation_comments: updatedComments
      })
      .eq('id', claim.rawId);
  }

  setModalFeedback({ type: 'success', text: 'Permission granted! Client can now re-upload authentic photos.' });
  setTimeout(() => {
    setModalFeedback(null);
    setSelectedInputsClaim(null);
  }, 1600);
};

  // Reject Claim Action
  const handleConfirmReject = async (claimId) => {
    if (!rejectionReason.trim()) return;
    const claim = claims.find(c => c.id === claimId);

    setClaims(prev => prev.map(c => {
      if (c.id === claimId) {
        return {
          ...c,
          status: 'Rejected',
          admin_comment: rejectionReason
        };
      }
      return c;
    }));

    if (claim?.rawId) {
      await supabase.from('claims').update({
        status: 'Rejected',
        admin_comment: rejectionReason
      }).eq('id', claim.rawId);
    }

    setModalFeedback({ type: 'rejected', text: `Claim ${claimId} rejected. Reason recorded.` });
    setTimeout(() => {
      setModalFeedback(null);
      setShowRejectForm(false);
      setRejectionReason('');
      setSelectedInputsClaim(null);
    }, 1600);
  };

// Render Status Badge with explicit stacked failure details
const renderStatusBadge = (claim) => {
  const statusRaw = claim.status || '';
  const statusLower = statusRaw.toLowerCase();

  const invalidInputs = Array.isArray(claim.invalid_inputs)
    ? claim.invalid_inputs
    : claim.invalid_inputs ? [claim.invalid_inputs] : [];
    
  const validationComments = Array.isArray(claim.validation_comments)
    ? claim.validation_comments
    : claim.validation_comments ? [claim.validation_comments] : [];

  // 1. Validation Failed / AI Image Detected (Stacked Layout)
  if (
    statusLower.includes('validation failed') || 
    statusLower.includes('ai image') || 
    statusLower.includes('ai_detected') || 
    statusLower.includes('needs client') ||
    statusLower.includes('action required')
  ) {
    let issueTarget = invalidInputs.length > 0 
      ? invalidInputs.join(', ') 
      : (statusLower.includes('ai') ? 'Images' : 'Invoice');

    const formattedIssueTarget = issueTarget.replace(/Vision\s*\(Photos\)/i, 'Images');

    let commentText = validationComments.length > 0 
      ? validationComments[0] 
      : (statusLower.includes('ai') ? 'AI image detected' : (claim.validation_error || 'Invalid input provided'));

    return (
      <div className="status-badge-stack">
        <span className="status-pill status-validation-failed">
          ● Validation Failed
        </span>
        {formattedIssueTarget && (
          <div className="status-issue-badge">
            ⚠️ Issue In: {formattedIssueTarget}
          </div>
        )}
        {commentText && (
          <div className="status-comment-line">
            ● {commentText}
          </div>
        )}
      </div>
    );
  }

  // 2. Technical System Error
  if (statusLower.includes('system error') || statusLower.includes('pipeline failure') || statusLower.includes('error')) {
    return (
      <span className="status-pill status-system-error">
        ● System Error
      </span>
    );
  }

  // 3. Approved / Accepted
  if (statusLower === 'approved' || statusLower === 'accepted' || claim.decision === 'Approved') {
    return (
      <span className="status-pill status-approved">
        ● Decision: Accepted
      </span>
    );
  }

  // 4. Rejected
  if (statusLower === 'rejected' || claim.decision === 'Rejected') {
    return (
      <span className="status-pill status-rejected">
        ● Decision: Rejected
      </span>
    );
  }

  // 5. Validating (Processing AI Pipelines)
  if (statusLower === 'validating' || statusLower.includes('validat')) {
    return (
      <span className="status-pill status-initial-pending">
        ● Validating
      </span>
    );
  }

  // 6. Submitted (Just received, waiting for pipeline)
  if (statusLower === 'submitted') {
    return (
      <span className="status-pill status-initial-pending">
        ● Submitted
      </span>
    );
  }

  // 7. Pending Decision / Pending Review (Ready for Admin Decision)
  if (statusLower.includes('pending') || statusLower.includes('review')) {
    return (
      <span className="status-pill status-pending">
        ● Pending Decision
      </span>
    );
  }

  // 8. Processing (Active AI Pipeline Execution)
  if (statusLower === 'processing' || statusLower.includes('process')) {
    return (
      <span className="status-pill status-initial-pending">
        ● Processing
      </span>
    );
  }

  // 9. Default Fallback
  return (
    <span className="status-pill status-pending">
      ● {statusRaw}
    </span>
  );
};

// Helper to map DB keys (narrative, vision, etc.) & values (ok, PENDING, error) to CSS classes
const getPipeStatus = (pipelineObj, layerCode) => {
  if (!pipelineObj) return 'pending';

  // Handle case where DB sends JSON string instead of parsed object
  let parsedObj = pipelineObj;
  if (typeof pipelineObj === 'string') {
    try {
      parsedObj = JSON.parse(pipelineObj);
    } catch (e) {
      return 'pending';
    }
  }

  // Key mapping between UI shortcodes and DB column keys
  const keyMap = {
    N: 'narrative',
    V: 'vision',
    I: 'invoice',
    P: 'police',
    C: 'consistency',
    R: 'risk',
    Rep: 'report'
  };

  const dbKey = keyMap[layerCode] || layerCode;
  
  // Extract raw value (checking both full key & fallback layerCode)
  const rawVal = parsedObj[dbKey] || parsedObj[layerCode] || 'pending';
  const val = String(rawVal).toLowerCase().trim();

  if (val === 'ok' || val === 'passed' || val === 'success' || val === 'completed') return 'ok';
  if (val === 'error' || val === 'failed' || val === 'flagged') return 'error';
  if (val === 'running' || val === 'in_progress' || val === 'processing') return 'running';
  
  return 'pending'; // Default for 'pending', 'PENDING', or undefined
};

  return (
    <div className="admin-user-claims-page">
      {/* HEADER NAVBAR */}
      <header className="site-header">
        <div className="wrap navrow">
          <Link to="/" className="brand">
            <span className="brand-mark">C</span>
            <div className="brand-text">
              <span className="brand-name">ClaimValidator</span>
              <span className="brand-sub">ADMIN PORTAL</span>
            </div>
          </Link>

          <button onClick={() => navigate('/admin/users')} className="btn-back-users">
            <ArrowLeftIcon /> Back to Policyholder Directory
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="user-claims-main">
        <div className="wrap">
          
          {/* USER CONSOLE HEADER */}
          <div className="dash-header">
            <div className="header-top-bar">
              <span className="header-badge">POLICYHOLDER SUBMISSIONS REPOSITORY</span>
              <span className="status-live">● Live Stream</span>
            </div>
            <h1>{userInfo?.full_name || userInfo?.name || "name"}'s Submissions</h1>
            <p className="user-sub-email">
              Policyholder Email: <span className="mono-text">{decodedEmail}</span>
            </p>
          </div>

          {/* STATS OVERVIEW */}
          <div className="stats-row">
            <div className="stat-card">
              <span className="stat-label">TOTAL SUBMITTED</span>
              <div className="stat-val-group">
                <span className="stat-value gold-text">{claims.length}</span>
                <span className="stat-sub">Across all modalities</span>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-label">PENDING DECISION</span>
              <div className="stat-val-group">
                <span className="stat-value teal-text">
                  {claims.filter(c => !c.decision && (c.status === 'Pending Review' || c.status === 'Submitted')).length}
                </span>
                <span className="stat-sub">Requires admin action</span>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-label">COMPLETED REVIEWS</span>
              <div className="stat-val-group">
                <span className="stat-value teal-text">
                  {claims.filter(c => c.status === 'Accepted' || c.status === 'Rejected').length}
                </span>
                <span className="stat-sub">Decisions archived</span>
              </div>
            </div>
          </div>

          {/* CLAIMS TABLE CARD */}
          <div className="table-card">
            <div className="table-header-title-bar">
              <div className="title-group">
                <h3>Submitted Claims History</h3>
                <span className="records-pill">{claims.length} Records</span>
              </div>

              {/* PIPELINES LEGEND (7 LAYERS) */}
              <div className="pipelines-legend">
                <span>● Narrative (N)</span>
                <span>● Vision (V)</span>
                <span>● Invoice (I)</span>
                <span>● Police (P)</span>
                <span>● Consistency (C)</span>
                <span>● Risk Score (R)</span>
                <span>● Report Gen (Rep)</span>
              </div>
            </div>

            <table className="claims-table">
              <thead>
                <tr>
                  <th>CLAIM REF</th>
                  <th>DATE</th>
                  <th>VALIDATION STATUS</th>
                  <th>AI PIPELINES STATUS (7 LAYERS)</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="table-loading">Loading policyholder claims...</td>
                  </tr>
                ) : claims.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="table-empty">No claims submitted by this user yet.</td>
                  </tr>
                ) : (
                  claims.map((claim) => {
                    const statusLower = (claim.status || '').toLowerCase();
                  
                    const isAiDetected = statusLower.includes('ai image') || statusLower.includes('ai_detected');
                    const isSystemError = statusLower.includes('system error') || statusLower.includes('pipeline failure') || statusLower.includes('error');
                    const isValidationFailed = statusLower.includes('validation failed') || statusLower.includes('needs client') || isAiDetected;
                    
                    // In-flight states (Submitted, Validating, Processing)
                    const isInFlight = 
                      statusLower === 'submitted' || 
                      statusLower === 'validating' || 
                      statusLower === 'processing' || 
                      statusLower.includes('validat') || 
                      statusLower.includes('process');
                    
                    // Finalized states
                    const hasDecision = statusLower === 'approved' || statusLower === 'accepted' || statusLower === 'rejected' || Boolean(claim.decision);
                  
                    return (
                      <tr key={claim.id}>
                        <td className="claim-ref-cell">
                          <span className="claim-ref-tag">{claim.id}</span>
                        </td>
                  
                        <td className="date-cell">
                          {claim.created_at ? new Date(claim.created_at).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : 'N/A'}
                        </td>
                  
                        <td>
                          {renderStatusBadge(claim)}
                        </td>
                  
                        <td className="pipelines-cell">
                          <div className="pipeline-boxes">
                            <span className={`pipe-box ${getPipeStatus(claim.pipelines, 'N')}`} title="Narrative Engine">N</span>
                            <span className={`pipe-box ${getPipeStatus(claim.pipelines, 'V')}`} title="Vision Engine">V</span>
                            <span className={`pipe-box ${getPipeStatus(claim.pipelines, 'I')}`} title="Invoice OCR">I</span>
                            <span className={`pipe-box ${getPipeStatus(claim.pipelines, 'P')}`} title="Police OCR">P</span>
                            <span className={`pipe-box ${getPipeStatus(claim.pipelines, 'C')}`} title="Consistency Layer">C</span>
                            <span className={`pipe-box ${getPipeStatus(claim.pipelines, 'R')}`} title="Risk Score Layer">R</span>
                            <span className={`pipe-box ${getPipeStatus(claim.pipelines, 'Rep')}`} title="Report Generation">Rep</span>
                          </div>
                        </td>
                  
                        <td className="actions-cell">
                          {isSystemError ? (
                            <button className="btn-action btn-tech-support" onClick={() => setSelectedSupportClaim(claim)}>
                              <SupportIcon /> Contact Support
                            </button>
                          ) : (isValidationFailed || isInFlight) ? (
                            /* Submitted, Validating, Processing & Validation Failed all route to View Inputs */
                            <button className="btn-action btn-view-inputs" onClick={() => setSelectedInputsClaim(claim)}>
                              <EyeIcon /> View Inputs
                            </button>
                          ) : hasDecision ? (
                            /* Approved / Rejected route to View Output */
                            <button className="btn-action btn-view-output" onClick={() => handleNavigateToOutput(claim.id, false)}>
                              <EyeIcon /> View Output
                            </button>
                          ) : (
                            /* Only Pending Review / Pending Decision enables Take a Decision */
                            <button className="btn-action btn-take-decision" onClick={() => handleNavigateToOutput(claim.id, true)}>
                              <GavelIcon /> Take a Decision
                            </button>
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
      </main>

      {/* FLOATING MODAL 1: VIEW CLIENT INPUTS MODAL */}
      {selectedInputsClaim && (
        <div className="modal-overlay" onClick={() => setSelectedInputsClaim(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Client Submitted Inputs — Claim <span className="highlight-id">{selectedInputsClaim.id}</span></h3>
              <button className="close-btn" onClick={() => setSelectedInputsClaim(null)}><CrossIcon /></button>
            </div>
            <div className="modal-body">

              {/* AI Image Detection Alert Banner */}
              {selectedInputsClaim.validation_comments.includes('AI image detected') && (
                <div className="ai-detected-warning-banner">
                  <ShieldAlertIcon />
                  <div>
                    <strong>AI Fraud Detection Flagged:</strong> The vision pipeline detected high synthetic/AI generation in the submitted vehicle photos. Client editing is currently restricted.
                  </div>
                </div>
              )}

              {/* Validation Failed Alert Banner */}
              {selectedInputsClaim.status === 'Validation Failed' && (
                <div className="validation-warning-banner">
                  ⚠️ <strong>Validation Notice</strong>
                  
                  {selectedInputsClaim.invalid_inputs?.length > 0 && (
                    <div className="mt-1 text-xs text-red-300">
                      <strong>Invalid Inputs:</strong> {selectedInputsClaim.invalid_inputs.join(', ')}
                    </div>
                  )}
                  {selectedInputsClaim.validation_comments?.length > 0 && (
                    <div className="mt-1 text-xs text-amber-200">
                      <strong>Comments:</strong> {selectedInputsClaim.validation_comments.join(' | ')}
                    </div>
                  )}
                </div>
              )}

              {/* 1. Description */}
              <div className="input-group">
                <label className="input-label">User Incident Description:</label>
                <div className="input-box-text">
                  {selectedInputsClaim.client_inputs?.description || "No description provided."}
                </div>
              </div>

              {/* 2. Vehicle Photos */}
              <div className="input-group">
                <label className="input-label">
                  Uploaded Vehicle Photos ({selectedInputsClaim.client_inputs?.photos?.length || 0}):
                </label>
                <div className="inputs-photos-grid">
                  {selectedInputsClaim.client_inputs?.photos?.length > 0 ? (
                    selectedInputsClaim.client_inputs.photos.map((img) => (
                      <div key={img.id} className="input-photo-card">
                        <img src={img.url} alt={img.title} />
                        <span>{img.title}</span>
                      </div>
                    ))
                  ) : (
                    <div className="no-photos-msg">No vehicle photos uploaded.</div>
                  )}
                </div>
              </div>

              {/* 3. Invoice & Police Files */}
              <div className="input-group">
                <label className="input-label">Uploaded Verification Documents:</label>
                <div className="input-files-row">
                  <div className="file-card">
                    <PdfIcon />
                    <div className="file-info">
                      <strong>Repair Invoice Document</strong>
                      <span>{selectedInputsClaim.client_inputs?.invoice_file?.name || 'Invoice.pdf'}</span>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => handleOpenPdfViewer(selectedInputsClaim.client_inputs?.invoice_file)} 
                      className="btn-file-view"
                    >
                      View File
                    </button>
                  </div>

                  <div className="file-card">
                    <PdfIcon />
                    <div className="file-info">
                      <strong>Police Report Document</strong>
                      <span>{selectedInputsClaim.client_inputs?.police_report_file?.name || 'PoliceReport.pdf'}</span>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => handleOpenPdfViewer(selectedInputsClaim.client_inputs?.police_report_file)} 
                      className="btn-file-view"
                    >
                      View File
                    </button>
                  </div>
                </div>
              </div>

              {/* 4. ADMIN CONTROL PANEL FOR AI IMAGE DETECTED */}
              {selectedInputsClaim.validation_comments.includes('AI image detected') && (
                <div className="admin-ai-action-panel">
                  <h4>Admin Intervention & Resolution:</h4>
                  <p>Choose whether to grant the client permission to re-upload authentic photos, or reject the claim directly with a stated reason.</p>

                  {modalFeedback ? (
                    <div className={`modal-feedback-banner ${modalFeedback.type}`}>
                      {modalFeedback.text}
                    </div>
                  ) : (
                    <>
                      <div className="ai-panel-buttons">
                        <button 
                          className="btn-allow-edit" 
                          onClick={() => handleAllowEdit(selectedInputsClaim.id)}
                        >
                          <CheckIcon /> Allow Edit (Permit Re-upload)
                        </button>

                        <button 
                          className="btn-direct-reject" 
                          onClick={() => setShowRejectForm(!showRejectForm)}
                        >
                          <CrossIcon /> Reject Claim
                        </button>
                      </div>

                      {showRejectForm && (
                        <div className="reject-reason-box">
                          <label className="input-label">State Reason for Rejection:</label>
                          <textarea 
                            className="support-textarea"
                            placeholder="e.g. Claim rejected due to submission of AI-generated synthetic vehicle photos."
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            rows="3"
                          />
                          <button 
                            className="btn-confirm-rejection"
                            onClick={() => handleConfirmReject(selectedInputsClaim.id)}
                            disabled={!rejectionReason.trim()}
                          >
                            Confirm Rejection
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* FLOATING MODAL 2: IN-APP TECHNICAL SUPPORT MODAL */}
      {selectedSupportClaim && (
        <div className="modal-overlay" onClick={() => { setSelectedSupportClaim(null); setSupportComment(''); }}>
          <div className="modal-content support-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="support-title-group">
                <SupportIcon />
                <h3>Technical Support — Claim <span className="highlight-id">{selectedSupportClaim.id}</span></h3>
              </div>
              <button className="close-btn" onClick={() => { setSelectedSupportClaim(null); setSupportComment(''); }}>
                <CrossIcon />
              </button>
            </div>
            
            <div className="modal-body">
              <div className="support-error-banner">
                🚨 <strong>Pipeline Failure Detected:</strong>
                <div className="error-code-text">{selectedSupportClaim.error_details || "System error in pipeline processing"}</div>
              </div>

              <div className="support-info-grid">
                <div className="support-info-item">
                  <span>Failed Layer:</span>
                  <strong>{selectedSupportClaim.failed_layer || "Consistency Layer (C)"}</strong>
                </div>
                <div className="support-info-item">
                  <span>Support Channel:</span>
                  <strong className="gold-text">support@claimvalidator.ai</strong>
                </div>
              </div>

              <div className="support-action-area">
                <label className="input-label">Admin Notes for Support Team (Optional):</label>
                <textarea 
                  className="support-textarea" 
                  placeholder="Describe what happened or request pipeline re-run..."
                  rows="3"
                  value={supportComment}
                  onChange={(e) => setSupportComment(e.target.value)}
                ></textarea>

                {ticketSent ? (
                  <div className="ticket-sent-badge">✓ Support Ticket Dispatch Confirmed!</div>
                ) : (
                  <button className="btn-send-support-ticket" onClick={handleSendTicket}>
                    Dispatch Support Ticket
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* PDF VIEWER EMBEDDED MODAL */}
      {activeDocument && (
        <div className="modal-overlay" onClick={() => setActiveDocument(null)}>
          <div className="modal-content pdf-viewer-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Viewing Document: {activeDocument.name}</h3>
              <button className="close-btn" onClick={() => setActiveDocument(null)}><CrossIcon /></button>
            </div>
            <div className="modal-body pdf-body">
              <iframe 
                src={activeDocument.url} 
                title={activeDocument.name}
                width="100%" 
                height="500px" 
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}