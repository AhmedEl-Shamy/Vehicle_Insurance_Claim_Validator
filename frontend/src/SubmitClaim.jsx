import React, { useState } from 'react';
import { supabase } from './supabaseClient';
import { Link } from 'react-router-dom';
import './SubmitClaim.css';

// SVG Icons
const PlateIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="6" width="20" height="12" rx="2"></rect>
    <path d="M6 10h4M6 14h2M14 10h4M16 14h2"></path>
  </svg>
);

const TextIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="16" y1="13" x2="8" y2="13"></line>
    <line x1="16" y1="17" x2="8" y2="17"></line>
  </svg>
);

const PhotoIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
    <circle cx="8.5" cy="8.5" r="1.5"></circle>
    <polyline points="21 15 16 10 5 21"></polyline>
  </svg>
);

const InvoiceIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="12" y1="18" x2="12" y2="12"></line>
    <line x1="9" y1="15" x2="15" y2="15"></line>
  </svg>
);

const PoliceIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
  </svg>
);

const CheckCircleIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3FBFAC" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
    <polyline points="22 4 12 14.01 9 11.01"></polyline>
  </svg>
);

const BackArrowIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12"></line>
    <polyline points="12 19 5 12 12 5"></polyline>
  </svg>
);

export default function SubmitClaim() {
  const [plateNumber, setPlateNumber] = useState('');
  const [narrative, setNarrative] = useState('');
  // const [photos, setPhotos] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [invoice, setInvoice] = useState(null);
  const [policeReport, setPoliceReport] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [claimReference, setClaimReference] = useState('');

  // const handlePhotoChange = (e) => {
  //   if (e.target.files && e.target.files.length > 0) {
  //     setPhotos(e.target.files);
  //   }
  // };

  // Append newly selected files to the existing array
  const handlePhotoChange = (e) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      setPhotos((prevPhotos) => [...prevPhotos, ...selectedFiles]);
    }
  };

  // Helper function to remove an individual photo before submission
  const removePhoto = (indexToRemove) => {
    setPhotos((prevPhotos) => prevPhotos.filter((_, index) => index !== indexToRemove));
  };

  const handleInvoiceChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setInvoice(e.target.files[0]);
    }
  };

  const handlePoliceChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setPoliceReport(e.target.files[0]);
    }
  };

  const getFilesLabel = (files, defaultText) => {
    if (!files) return defaultText;
    if (files instanceof FileList) {
      return Array.from(files).map((f) => f.name).join(', ');
    }
    if (files instanceof File) {
      return files.name;
    }
    return defaultText;
  };

  const handleReset = () => {
    setPlateNumber('');
    setNarrative('');
    setPhotos(null);
    setInvoice(null);
    setPoliceReport(null);
    setIsSubmitted(false);
    setClaimReference('');
  };

  // Upload a file to a Supabase bucket and return its public URL
  const uploadFileToBucket = async (bucket, file) => {
    if (!file) return null;
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // 1. Fetch logged-in user from Supabase Auth
      const { data: { user } } = await supabase.auth.getUser();

      const generatedRef = `CLM-${Math.floor(100000 + Math.random() * 900000)}`;

      // 2. Upload files to Supabase Storage Buckets
      const invoiceUrl = await uploadFileToBucket('invoices', invoice);
      const policeUrl = await uploadFileToBucket('police-reports', policeReport);

      const imageUrls = [];
      if (photos) {
        for (let file of photos) {
          const url = await uploadFileToBucket('claim-images', file);
          if (url) imageUrls.push(url);
        }
      }

      // 3. Insert claim record including the plate_number column
      const { error: dbError } = await supabase
        .from('claims')
        .insert([
          {
            claim_reference: generatedRef,
            user_email: user?.email || 'guest@example.com',
            user_description: narrative,
            plate_number: plateNumber.trim().toUpperCase(),
            invoice_url: invoiceUrl,
            police_report_url: policeUrl,
            image_urls: imageUrls,
            status: 'Submitted',
          },
        ]);

      if (dbError) throw dbError;

      setClaimReference(generatedRef);
      setIsSubmitted(true);

    } catch (error) {
      console.error('Supabase submission error:', error);
      alert(`An error occurred during submission: ${error.message || 'Please check your connection'}. Please try again.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="submit-claim-page">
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
            <Link to="/dashboard" className="nav-badge-link">
              My Dashboard
            </Link>
            <Link to="/" className="back-home-link">
              <BackArrowIcon /> Home
            </Link>
          </div>
        </div>
      </header>

      <main className="claim-main">
        <div className="wrap">
          <div className="claim-header">
            <div className="header-top-bar">
              <span className="header-badge">CROSS-MODAL VALIDATION ENGINE</span>
              <span className="status-live">● System Ready</span>
            </div>
            <h1>Submit Claim Evidence</h1>
            <p>
              Upload all 5 modalities below. Our parallel AI engines cross-examine textual, visual, and document evidence concurrently to detect anomalies.
            </p>
          </div>

          {isSubmitted ? (
            <div className="form-card success-card">
              <div className="success-container">
                <div className="success-icon-wrapper">
                  <CheckCircleIcon />
                </div>

                <div className="success-status-tag">
                  CLAIM SUBMITTED SUCCESSFULLY
                </div>

                <h2 className="success-title">
                  Claim Reference: <span className="gold-accent">{claimReference}</span>
                </h2>

                <p className="success-description">
                  Your evidence has been securely queued. Our parallel AI pipelines are currently cross-examining the data to validate consistency across all sources.
                </p>

                <div className="success-details-card">
                  <div className="detail-row">
                    <span className="detail-label">Vehicle Plate</span>
                    <strong className="detail-value gold-accent">{plateNumber.toUpperCase()}</strong>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Submission Date</span>
                    <strong className="detail-value">
                      {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </strong>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Processing Status</span>
                    <span className="status-active-pill">● 4 Pipelines Active</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Uploaded Sources</span>
                    <span className="detail-value">
                      {[plateNumber && 'Plate Number', photos && 'Photos', narrative && 'Narrative', invoice && 'Invoice', policeReport && 'Police Report'].filter(Boolean).join(', ')}
                    </span>
                  </div>
                </div>

                <div className="success-actions">
                  <Link to="/dashboard" className="action-btn outline-btn">
                    Go to Dashboard
                  </Link>
                  <button onClick={handleReset} className="action-btn solid-teal-btn">
                    Submit Another Claim
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form id="claim-form" onSubmit={handleSubmit}>
              <div className="modalities-grid">
                
                {/* MODALITY 01: VEHICLE PLATE NUMBER */}
                <div className="modality-card card-gold card-full-width">
                  <div className="card-head">
                    <div className="card-title-group">
                      <span className="card-num gold-num">01</span>
                      <h3>Vehicle Plate Number</h3>
                    </div>
                    <span className="engine-tag gold-tag">VEHICLE IDENTIFICATION</span>
                  </div>
                  <p className="card-hint">Enter official vehicle license plate number for registry matching.</p>
                  <div className="input-box-wrapper plate-input-wrapper">
                    <input
                      type="text"
                      id="plate-number"
                      placeholder="e.g., ABC 1234 or أ ب ج 1234"
                      required
                      value={plateNumber}
                      onChange={(e) => setPlateNumber(e.target.value)}
                      className="plate-input"
                    />
                  </div>
                </div>

                {/* MODALITY 02: NARRATIVE */}
                <div className="modality-card card-gold">
                  <div className="card-head">
                    <div className="card-title-group">
                      <span className="card-num gold-num">02</span>
                      <h3>Driver's Narrative</h3>
                    </div>
                    <span className="engine-tag gold-tag">NLP TEXT ENGINE</span>
                  </div>
                  <p className="card-hint">Detail the accident circumstances (date, time, exact speed, impact zone).</p>
                  <div className="input-box-wrapper">
                    <textarea
                      id="narrative-text"
                      placeholder="e.g., On October 12th at 3 PM, I was rear-ended while stopped at a red light on 5th Avenue..."
                      required
                      value={narrative}
                      onChange={(e) => setNarrative(e.target.value)}
                    ></textarea>
                  </div>
                </div>

                {/* MODALITY 03: DAMAGE PHOTOS */}
                <div className="modality-card card-teal">
                  <div className="card-head">
                    <div className="card-title-group">
                      <span className="card-num teal-num">03</span>
                      <h3>Damage Photos</h3>
                    </div>
                    <span className="engine-tag teal-tag">VISION AI ENGINE</span>
                  </div>
                  <p className="card-hint">Upload high-resolution vehicle damage photos from multiple angles.</p>
                  
                  <div className={`dropzone-box ${photos.length > 0 ? 'has-file' : ''}`}>
                    <input
                      type="file"
                      id="damage-photos"
                      accept="image/png, image/jpeg, image/webp"
                      multiple
                      required={photos.length === 0}
                      onChange={handlePhotoChange}
                    />
                    <div className="dropzone-icon teal-icon">
                      <PhotoIcon />
                    </div>
                    <p className={`dropzone-text ${photos.length > 0 ? 'active' : ''}`}>
                      {getFilesLabel(photos, 'Click or drag photos here')}
                    </p>
                    <p className="dropzone-sub">JPG, PNG, WEBP allowed</p>
                  </div>

                  {/* List/Thumbnails of selected photos */}
                  {photos.length > 0 && (
                    <div className="selected-photos-preview" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
                      {photos.map((file, index) => (
                        <div 
                          key={index} 
                          className="photo-chip" 
                          style={{ 
                            position: 'relative', 
                            background: '#2a2a2a', 
                            padding: '6px 12px', 
                            borderRadius: '6px', 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '8px',
                            border: '1px solid #3a3a3a'
                          }}
                        >
                          <span style={{ fontSize: '13px', color: '#fff' }}>{file.name}</span>
                          <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            style={{ 
                              background: 'transparent', 
                              border: 'none', 
                              color: '#ff4d4d', 
                              cursor: 'pointer', 
                              fontWeight: 'bold',
                              fontSize: '14px',
                              padding: '0 2px'
                            }}
                            title="Remove photo"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* MODALITY 04: REPAIR INVOICE */}
                <div className="modality-card card-slate">
                  <div className="card-head">
                    <div className="card-title-group">
                      <span className="card-num slate-num">04</span>
                      <h3>Repair Invoice</h3>
                    </div>
                    <span className="engine-tag slate-tag">DOCUMENT OCR</span>
                  </div>
                  <p className="card-hint">Upload itemized repair estimate or final workshop invoice document.</p>
                  
                  <div className={`dropzone-box ${invoice ? 'has-file' : ''}`}>
                    <input
                      type="file"
                      id="invoice-file"
                      accept=".pdf, .doc, .docx, application/pdf, application/msword"
                      required
                      onChange={handleInvoiceChange}
                    />
                    <div className="dropzone-icon slate-icon">
                      <InvoiceIcon />
                    </div>
                    <p className={`dropzone-text ${invoice ? 'active' : ''}`}>
                      {getFilesLabel(invoice, 'Upload invoice document')}
                    </p>
                    <p className="dropzone-sub">PDF, DOC, DOCX formats</p>
                  </div>
                </div>

                {/* MODALITY 05: POLICE REPORT */}
                <div className="modality-card card-slate">
                  <div className="card-head">
                    <div className="card-title-group">
                      <span className="card-num slate-num">05</span>
                      <h3>Police Report</h3>
                    </div>
                    <span className="engine-tag slate-tag">DOCUMENT OCR</span>
                  </div>
                  <p className="card-hint">Upload official police report or filed incident document.</p>
                  
                  <div className={`dropzone-box ${policeReport ? 'has-file' : ''}`}>
                    <input
                      type="file"
                      id="police-file"
                      accept=".pdf, .doc, .docx, application/pdf, application/msword"
                      required
                      onChange={handlePoliceChange}
                    />
                    <div className="dropzone-icon slate-icon">
                      <PoliceIcon />
                    </div>
                    <p className={`dropzone-text ${policeReport ? 'active' : ''}`}>
                      {getFilesLabel(policeReport, 'Upload official report file')}
                    </p>
                    <p className="dropzone-sub">PDF, DOC, DOCX formats</p>
                  </div>
                </div>

              </div>

              {/* FOOTER EXECUTION PANEL */}
              <div className="execution-panel">
                <button 
                  type="submit" 
                  id="submit-btn" 
                  className={`btn-submit-console ${isSubmitting ? 'submitting' : ''}`} 
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="btn-loading-state">
                      <span className="spinner"></span>
                      Uploading Evidence & Executing AI Engine...
                    </span>
                  ) : (
                    'Run Claim Validation Engine'
                  )}
                </button>
              </div>
            </form>
          )}

        </div>
      </main>
    </div>
  );
}