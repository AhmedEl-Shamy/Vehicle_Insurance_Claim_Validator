import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from './supabaseClient';
import './ClaimDetails.css';

// SVG Icons
const ArrowLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12"></line>
    <polyline points="12 19 5 12 12 5"></polyline>
  </svg>
);

const FileIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D5A035" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
    <polyline points="13 2 13 9 20 9"></polyline>
  </svg>
);

const AlertOctagonIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E57373" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon>
    <line x1="12" y1="8" x2="12" y2="12"></line>
    <line x1="12" y1="16" x2="12.01" y2="16"></line>
  </svg>
);

const CheckCircleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3FBFAC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
    <polyline points="22 4 12 14.01 9 11.01"></polyline>
  </svg>
);

const WarningIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E2AD42" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
    <line x1="12" y1="9" x2="12" y2="13"></line>
    <line x1="12" y1="17" x2="12.01" y2="17"></line>
  </svg>
);

const UploadCloudIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="16 16 12 12 8 16"></polyline>
    <line x1="12" y1="12" x2="12" y2="21"></line>
    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"></path>
  </svg>
);

const ChevronLeftIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6"></polyline>
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"></polyline>
  </svg>
);

export default function ClaimDetails({ mode = 'view' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = mode === 'edit';

  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  
  // Form input states
  const [narrativeText, setNarrativeText] = useState('');
  const [plateNumberText, setPlateNumberText] = useState('');
  
  // Re-upload state tracking
  const [selectedPhotos, setSelectedPhotos] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedPolice, setSelectedPolice] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Fetch claim directly from Supabase
  useEffect(() => {
    const fetchClaimDetails = async () => {
      setLoading(true);
      setFetchError(null);

      try {
        // Fix 1: Safely check if the ID is a reference string or a UUID to prevent Postgres errors
        const query = supabase.from('claims').select('*');
        if (id.startsWith('CLM-')) {
          query.eq('claim_reference', id);
        } else {
          query.eq('id', id);
        }
        
        const { data, error } = await query.single();

        if (error) throw error;

        if (data) {
          const formattedClaim = {
            rawId: data.id,
            id: data.claim_reference || data.id,
            date: data.created_at
              ? new Date(data.created_at).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
              : 'N/A',
            plateNumber: data.plate_number || data.vehicle_plate || 'N/A',
            status: data.status || 'Submitted',
            adminComment: data.admin_comment || null,
            narrative: data.user_description || '',
            validationComments: Array.isArray(data.validation_comments)
              ? data.validation_comments
              : data.validation_comments ? [data.validation_comments] : [],
            invalidInputs: Array.isArray(data.invalid_inputs)
              ? data.invalid_inputs
              : data.invalid_inputs ? [data.invalid_inputs] : [],
            files: {
              // Fix 2: Removed the fake Unsplash image. Now it strictly uses your DB data or returns an empty array.
              photos: Array.isArray(data.image_urls)
                ? data.image_urls
                : data.image_urls ? [data.image_urls] : [],
              invoiceName: data.invoice_name || (data.invoice_url ? data.invoice_url.split('/').pop() : 'repair_invoice.pdf'),
              invoiceUrl: data.invoice_url || '#',
              policeName: data.police_name || (data.police_report_url ? data.police_report_url.split('/').pop() : 'police_report.pdf'),
              policeUrl: data.police_report_url || '#'
            }
          };

          setClaim(formattedClaim);
          setNarrativeText(formattedClaim.narrative);
          setPlateNumberText(formattedClaim.plateNumber);
          setActivePhotoIdx(0);
        }
      } catch (err) {
        console.error('Error fetching claim details:', err);
        setFetchError('Failed to load claim details from database.');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchClaimDetails();
    }
  }, [id, mode]);

  const handleNextPhoto = () => {
    if (!claim?.files?.photos) return;
    setActivePhotoIdx((prev) => (prev + 1) % claim.files.photos.length);
  };

  const handlePrevPhoto = () => {
    if (!claim?.files?.photos) return;
    setActivePhotoIdx((prev) => (prev - 1 + claim.files.photos.length) % claim.files.photos.length);
  };

  const isFieldInvalid = (fieldName) => {
    if (!claim?.invalidInputs || !Array.isArray(claim.invalidInputs)) return false;
    return claim.invalidInputs.some(item => item.toLowerCase().includes(fieldName.toLowerCase()));
  };

  const handleSubmitChanges = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
  
    try {
      const updatedFields = {
        status: 'Submitted',
        validation_comments: [],
        invalid_inputs: [],
      };
  
      updatedFields.user_description = narrativeText;
  
      updatedFields.plate_number = plateNumberText;
  
      // Handle Photo Re-uploads 
      if (selectedPhotos && selectedPhotos.length > 0) {
        const uploadedPhotoUrls = [];
        for (let i = 0; i < selectedPhotos.length; i++) {
          const file = selectedPhotos[i];
          const filePath = `photos/${claim.rawId}_${Date.now()}_${file.name}`;
          
          const { error: uploadErr } = await supabase.storage
            .from('claim-images')
            .upload(filePath, file);
  
          if (uploadErr) {
            console.warn('Photo upload failed, keeping old photos:', uploadErr);
          } else {
            const { data: publicUrlData } = supabase.storage
              .from('claim-images')
              .getPublicUrl(filePath);
            
            if (publicUrlData?.publicUrl) {
              uploadedPhotoUrls.push(publicUrlData.publicUrl);
            }
          }
        }
  
        if (uploadedPhotoUrls.length > 0) {
          updatedFields.image_urls = uploadedPhotoUrls;
        }
      }
  
      // Handle Invoice Re-upload 
      if (selectedInvoice) {
        const filePath = `invoices/${claim.rawId}_${Date.now()}_${selectedInvoice.name}`;
        const { error: uploadErr } = await supabase.storage
          .from('invoices')
          .upload(filePath, selectedInvoice);
  
        if (!uploadErr) {
          const { data: publicUrlData } = supabase.storage
            .from('invoices')
            .getPublicUrl(filePath);
  
          if (publicUrlData?.publicUrl) {
            updatedFields.invoice_url = publicUrlData.publicUrl;
          }
        }
      }
  
      // Handle Police Report Re-upload 
      if (selectedPolice) {
        const filePath = `police_reports/${claim.rawId}_${Date.now()}_${selectedPolice.name}`;
        const { error: uploadErr } = await supabase.storage
          .from('police-reports')
          .upload(filePath, selectedPolice);
  
        if (!uploadErr) {
          const { data: publicUrlData } = supabase.storage
            .from('police-reports')
            .getPublicUrl(filePath);
  
          if (publicUrlData?.publicUrl) {
            updatedFields.police_report_url = publicUrlData.publicUrl;
          }
        }
      }
  
      // Database Record Update 
      const { error } = await supabase
        .from('claims')
        .update(updatedFields)
        .eq('id', claim.rawId);
  
      if (error) {
        console.error('Supabase update query failed:', error);
        throw error;
      }
  
      setIsSubmitting(false);
      setSuccessMsg('Re-validation initiated! Documents submitted for automated verification.');
  
      setTimeout(() => {
        navigate('/dashboard');
      }, 1800);
    } catch (err) {
      console.error('Error re-submitting claim:', err);
      alert(`Failed to re-submit claim: ${err.message || 'Check console for details.'}`);
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <div className="details-loading">Loading claim details from Supabase...</div>;
  }

  if (fetchError || !claim) {
    return (
      <div className="details-loading">
        <p className="text-red-500">{fetchError || 'Claim not found.'}</p>
        <button onClick={() => navigate('/dashboard')} className="btn-back-dash mt-4">
          <ArrowLeftIcon /> Back to Dashboard
        </button>
      </div>
    );
  }

  const renderAdminStatusConfig = () => {
    const statusLower = (claim.status || '').toLowerCase();
    
    // Will use the admin comment if it exists, otherwise falls back to defaults
    const adminRemarks = claim.adminComment; 

    if (statusLower.includes('accept') || statusLower.includes('approved')) {
      return {
        cardClass: 'card-accepted',
        icon: <CheckCircleIcon />,
        title: 'Claim Accepted & Verified',
        badgeClass: 'status-accepted',
        remarkLabel: 'Admin Remarks: ',
        text: adminRemarks || 'All documents match the reported incident.'
      };
    } else if (statusLower.includes('reject')) {
      return {
        cardClass: 'card-rejected',
        icon: <AlertOctagonIcon />,
        title: 'Claim Rejected',
        badgeClass: 'status-rejected',
        remarkLabel: 'Admin Remarks: ',
        text: adminRemarks || 'We are sorry to inform you that your claim request has been rejected.'
      };
    } else if (statusLower.includes('validat') || statusLower.includes('process')) {
      return {
        cardClass: 'card-audit', 
        icon: <WarningIcon />,
        title: 'Your claim is being processed.',
        badgeClass: 'status-audit',
        remarkLabel: 'Status Update: ',
        text: 'Please wait we are working on your request.'
      };
    } else {
      // Default / Submitted State
      return {
        cardClass: 'card-audit', // You can change this class if you want a different color for "Submitted"
        icon: <CheckCircleIcon />, 
        title: 'Claim submitted successfully.',
        badgeClass: 'status-audit',
        remarkLabel: 'Status Update: ',
        text: 'Your claim is submitted and we will work on it as soon as possible.'
      };
    }
  };

  const statusConfig = renderAdminStatusConfig();

  return (
    <div className="claim-details-page">
      <header className="site-header">
        <div className="navrow">
          <Link to="/" className="brand">
            <span className="brand-mark">C</span>
            <div className="brand-text">
              <span className="brand-name">ClaimValidator</span>
              <span className="brand-sub">MULTIMODAL AI BRAINS</span>
            </div>
          </Link>

          <button onClick={() => navigate('/dashboard')} className="btn-back-dash">
            <ArrowLeftIcon /> Back to Dashboard
          </button>
        </div>
      </header>

      <main className="details-main wrap">
        <div className="details-header-section">
          <div className="ref-badge-group">
            <span className="claim-id-tag">{claim.id}</span>
            <span className={`status-pill ${isEditMode ? 'status-audit' : statusConfig.badgeClass}`}>
              {isEditMode ? 'Action Required' : claim.status}
            </span>
          </div>
          <h1>{isEditMode ? `Fix Claim Inputs` : `Claim Details & Evaluation`}</h1>
          <p className="submission-date">Submitted on: <strong>{claim.date}</strong></p>
        </div>

        {/* Validation / Notes Header Banner */}
        {isEditMode ? (
            <div className="admin-notes-card card-audit">
            <div className="notes-icon">
              <WarningIcon />
            </div>
            <div className="notes-content">
              <h4>Initial AI Validation Feedback</h4>
              <p className="admin-remark-text">
                Our automated validation system detected potential invalid inputs with your submission. Please re-upload or update the highlighted sections below before re-submitting.
              </p>
            </div>
          </div>
        ) : (
          <div className={`admin-notes-card ${statusConfig.cardClass}`}>
            <div className="notes-icon">
              {statusConfig.icon}
            </div>
            <div className="notes-content">
              <h4>{statusConfig.title}</h4>
              <p className="admin-remark-text">
                <strong>{statusConfig.remarkLabel}</strong>
                {statusConfig.text}
              </p>
            </div>
          </div>
        )}


        {successMsg && <div className="success-banner">{successMsg}</div>}

        <form onSubmit={handleSubmitChanges} className="details-form">
          {/* 1. Vehicle Plate Number */}
          <div className={`form-card ${isEditMode && isFieldInvalid('Plate') ? 'card-invalid-highlight' : ''}`}>
            <div className="card-header-row">
              <div className="title-with-badge">
                <h3>01. Vehicle Plate Number</h3>
                {isEditMode && isFieldInvalid('Plate') && <span className="fix-required-badge">⚠️ Action Needed</span>}
              </div>
              <span className="modality-tag">VEHICLE IDENTIFICATION</span>
            </div>
            <p className="card-desc">Official vehicle license plate number associated with this policy.</p>
            <input
              type="text"
              value={plateNumberText}
              onChange={(e) => setPlateNumberText(e.target.value)}
              disabled={!isEditMode}
              className={`plate-input ${!isEditMode ? 'input-disabled' : ''}`}
            />
          </div>

          {/* 2. Driver's Narrative */}
          <div className={`form-card ${isEditMode && isFieldInvalid('Narrative') ? 'card-invalid-highlight' : ''}`}>
            <div className="card-header-row">
              <div className="title-with-badge">
                <h3>02. Driver's Narrative</h3>
                {isEditMode && isFieldInvalid('Narrative') && <span className="fix-required-badge">⚠️ Action Needed</span>}
              </div>
              <span className="modality-tag">NLP TEXT ENGINE</span>
            </div>
            <p className="card-desc">Detailed explanation of accident circumstances (date, time, speed, impact area).</p>
            <textarea
              rows="4"
              value={narrativeText}
              onChange={(e) => setNarrativeText(e.target.value)}
              disabled={!isEditMode}
              className={`narrative-textarea ${!isEditMode ? 'input-disabled' : ''}`}
            />
          </div>

          {/* 3. Damage Photos */}
          <div className={`form-card ${isEditMode && (isFieldInvalid('Vision') || isFieldInvalid('Image')) ? 'card-invalid-highlight' : ''}`}>
            <div className="card-header-row">
              <div className="title-with-badge">
                <h3>03. Damage Photos</h3>
                {isEditMode && (isFieldInvalid('Vision') || isFieldInvalid('Image')) && (
                  <span className="fix-required-badge">⚠️ Action Needed: Invalid Image</span>
                )}
              </div>
              <span className="modality-tag">VISION AI ENGINE</span>
            </div>
            <p className="card-desc">High-resolution vehicle damage photos from multiple angles.</p>

            {claim.files?.photos && claim.files.photos.length > 0 ? (
              <div className="photo-swap-container">
                <div className="photo-viewer">
                  <img 
                    src={claim.files.photos[activePhotoIdx]} 
                    alt={`Damage evidence ${activePhotoIdx + 1}`} 
                    className="active-damage-img"
                  />
                  
                  {claim.files.photos.length > 1 && (
                    <>
                      <button type="button" onClick={handlePrevPhoto} className="swap-btn swap-prev" title="Previous Photo">
                        <ChevronLeftIcon />
                      </button>
                      <button type="button" onClick={handleNextPhoto} className="swap-btn swap-next" title="Next Photo">
                        <ChevronRightIcon />
                      </button>
                      <div className="photo-counter-badge">
                        {activePhotoIdx + 1} / {claim.files.photos.length}
                      </div>
                    </>
                  )}
                </div>

                {claim.files.photos.length > 1 && (
                  <div className="photo-thumbnails-strip">
                    {claim.files.photos.map((imgUrl, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setActivePhotoIdx(idx)}
                        className={`thumb-btn ${idx === activePhotoIdx ? 'active-thumb' : ''}`}
                      >
                        <img src={imgUrl} alt={`Thumb ${idx + 1}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="no-file-placeholder">No damage photos attached.</div>
            )}

            {isEditMode && (
              <div className="reupload-wrapper">
                <label className="btn-reupload">
                  <UploadCloudIcon /> 
                  {selectedPhotos ? ` Selected ${selectedPhotos.length} photo(s)` : ' Replace / Add Damage Photos'}
                  <input 
                    type="file" 
                    multiple 
                    hidden 
                    onChange={(e) => setSelectedPhotos(e.target.files)}
                  />
                </label>
              </div>
            )}
          </div>

          {/* 4. Repair Invoice */}
          <div className={`form-card ${isEditMode && isFieldInvalid('Invoice') ? 'card-invalid-highlight' : ''}`}>
            <div className="card-header-row">
              <div className="title-with-badge">
                <h3>04. Repair Invoice / Estimate</h3>
                {isEditMode && isFieldInvalid('Invoice') && <span className="fix-required-badge">⚠️ Action Needed: Invalid Invoice</span>}
              </div>
              <span className="modality-tag">DOCUMENT OCR</span>
            </div>
            <p className="card-desc">Uploaded itemized repair estimate or final workshop invoice document.</p>
            
            <div className="document-preview-box">
              <div className="doc-info">
                <FileIcon />
                <span className="doc-name">{claim.files?.invoiceName || 'repair_invoice.pdf'}</span>
              </div>
              <a 
                href={claim.files?.invoiceUrl} 
                target="_blank" 
                rel="noreferrer" 
                className="btn-view-doc"
              >
                View File
              </a>
            </div>

            {isEditMode && (
              <div className="reupload-wrapper">
                <label className="btn-reupload">
                  <UploadCloudIcon /> 
                  {selectedInvoice ? ` ${selectedInvoice.name}` : ' Replace Repair Invoice'}
                  <input 
                    type="file" 
                    hidden 
                    onChange={(e) => setSelectedInvoice(e.target.files[0])}
                  />
                </label>
              </div>
            )}
          </div>

          {/* 5. Police Report */}
          <div className={`form-card ${isEditMode && isFieldInvalid('Police') ? 'card-invalid-highlight' : ''}`}>
            <div className="card-header-row">
              <div className="title-with-badge">
                <h3>05. Police Report</h3>
                {isEditMode && isFieldInvalid('Police') && <span className="fix-required-badge">⚠️ Action Needed: Invalid Document</span>}
              </div>
              <span className="modality-tag">DOCUMENT OCR</span>
            </div>
            <p className="card-desc">Uploaded official police report or filed incident document.</p>

            <div className="document-preview-box">
              <div className="doc-info">
                <FileIcon />
                <span className="doc-name">{claim.files?.policeName || 'police_report.pdf'}</span>
              </div>
              <a 
                href={claim.files?.policeUrl} 
                target="_blank" 
                rel="noreferrer" 
                className="btn-view-doc"
              >
                View File
              </a>
            </div>

            {isEditMode && (
              <div className="reupload-wrapper">
                <label className="btn-reupload">
                  <UploadCloudIcon /> 
                  {selectedPolice ? ` ${selectedPolice.name}` : ' Replace Police Report'}
                  <input 
                    type="file" 
                    hidden 
                    onChange={(e) => setSelectedPolice(e.target.files[0])}
                  />
                </label>
              </div>
            )}
          </div>

          {/* Actions Bar */}
          <div className="form-actions-bar">
            {isEditMode ? (
              <button type="submit" disabled={isSubmitting} className="btn-submit-changes">
                {isSubmitting ? 'Submitting for Re-validation...' : 'Re-submit for Validation'}
              </button>
            ) : (
              <button type="button" onClick={() => navigate('/dashboard')} className="btn-secondary-done">
                Return to Dashboard
              </button>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}