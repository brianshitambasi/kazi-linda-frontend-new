import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card, Table, Badge, Button, Form, Spinner, Row, Col } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { 
  FaCheck, FaTimes, FaEye, FaBriefcase, FaUsers, 
  FaUserCheck, FaClock, FaEnvelope, FaLeaf, FaWindowClose
} from 'react-icons/fa';
import ClickableAvatar from '../components/Common/ClickableAvatar';
import toast from 'react-hot-toast';

const colors = {
  primary: '#0095f6',
  secondary: '#4cb5f9',
  accent: '#81C784',
  warning: '#FFC107',
  danger: '#F44336',
  dark: '#00376b',
  light: '#e6f4fa',
  gradient: 'linear-gradient(135deg, #00376b 0%, #0095f6 50%, #4cb5f9 100%)',
  text: '#00376b',
  border: '#dbdbdb'
};

const KL_BRAND = colors.primary;

const EmployerApplications = () => {
  const { user, token } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchApplications = useCallback(async () => {
    try {
      const res = await fetch('https://kazi-linda.onrender.com/api/employers/applications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setApplications(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const updateStatus = async (appId, status) => {
    setProcessing(true);
    try {
      await fetch(`https://kazi-linda.onrender.com/api/employers/applications/${appId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status, feedback })
      });
      toast.success(`Application ${status}`);
      fetchApplications();
      setShowModal(false);
      setFeedback('');
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'accepted': return <Badge bg="success" className="px-3 py-2 rounded-pill">✅ Accepted</Badge>;
      case 'rejected': return <Badge bg="danger" className="px-3 py-2 rounded-pill">❌ Rejected</Badge>;
      case 'reviewing': return <Badge bg="info" className="px-3 py-2 rounded-pill">👁️ Reviewing</Badge>;
      default: return <Badge bg="warning" className="px-3 py-2 rounded-pill text-dark">⏳ Pending</Badge>;
    }
  };

  const pendingCount = applications.filter(a => a.status === 'pending' || a.status === 'reviewing').length;
  const acceptedCount = applications.filter(a => a.status === 'accepted').length;
  const rejectedCount = applications.filter(a => a.status === 'rejected').length;

  if (loading) return <div style={styles.loadingWrap}><div style={styles.loadingLogo}>KL</div><Spinner animation="border" style={{ color: KL_BRAND, marginTop: 16 }} /></div>;

  return (
    <div style={styles.page}>
      <div style={styles.body}>
        {/* LEFT SIDEBAR */}
        <aside style={styles.leftSidebar}>
          <Link to={`/profile/${user?._id}`} style={styles.sidebarProfileLink}>
            <ClickableAvatar userId={user?._id} src={user?.profilePicture} size={36} />
            <span>{user?.name}</span>
          </Link>
          <div style={styles.sidebarDivider} />
          <div style={styles.sidebarSectionTitle}>Applications Summary</div>
          <div style={styles.statsSummary}>
            <div><span style={styles.statValue}>{applications.length}</span><span>Total</span></div>
            <div><span style={{ ...styles.statValue, color: colors.warning }}>{pendingCount}</span><span>Pending</span></div>
            <div><span style={{ ...styles.statValue, color: colors.primary }}>{acceptedCount}</span><span>Accepted</span></div>
            <div><span style={{ ...styles.statValue, color: colors.danger }}>{rejectedCount}</span><span>Rejected</span></div>
          </div>
          <div style={styles.sidebarDivider} />
          <div style={styles.sidebarFooter}><FaLeaf /> Review applications carefully<br />© {new Date().getFullYear()} KaziLinda</div>
        </aside>

        {/* MAIN FEED */}
        <main style={styles.feedCol}>
          <div style={styles.headerCard}>
            <div style={styles.headerIcon}><FaUsers size={32} color={KL_BRAND} /></div>
            <div><h1 style={styles.headerTitle}>Job Applications</h1><p style={styles.headerDesc}>Review and manage applications from workers</p></div>
          </div>

          <div style={styles.statsRow}>
            <div style={styles.statCardSmall}><div style={styles.statNumberSmall}>{applications.length}</div><div>Total</div></div>
            <div style={styles.statCardSmall}><div style={{ ...styles.statNumberSmall, color: colors.warning }}>{pendingCount}</div><div>Pending</div></div>
            <div style={styles.statCardSmall}><div style={{ ...styles.statNumberSmall, color: colors.primary }}>{acceptedCount}</div><div>Accepted</div></div>
            <div style={styles.statCardSmall}><div style={{ ...styles.statNumberSmall, color: colors.danger }}>{rejectedCount}</div><div>Rejected</div></div>
          </div>

          <div style={styles.tableCard}>
            {applications.length === 0 ? (
              <div style={styles.emptyState}>
                <FaUsers size={48} color={KL_BRAND} />
                <p>No applications received yet</p>
                <p style={styles.emptySubtext}>When workers apply to your jobs, they'll appear here</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th>Worker</th>
                      <th>Job Title</th>
                      <th>Skills</th>
                      <th>Applied On</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map(app => (
                      <tr key={app._id}>
                        <td>
                          <div style={styles.workerCell}>
                            <ClickableAvatar userId={app.workerId?._id} src={app.workerId?.profilePicture} size={36} asLink={false} />
                            <div>
                              <strong>{app.workerId?.name}</strong><br />
                              <small>{app.workerId?.email}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div>
                            <strong>{app.jobId?.title}</strong><br />
                            <small>{app.jobId?.country}</small>
                          </div>
                        </td>
                        <td>
                          <div style={styles.skillsContainer}>
                            {app.workerId?.skills?.slice(0, 3).map((s, i) => (
                              <Badge key={i} bg="light" text="dark" className="me-1 rounded-pill">{s}</Badge>
                            ))}
                          </div>
                        </td>
                        <td>{new Date(app.appliedAt).toLocaleDateString()}</td>
                        <td>{getStatusBadge(app.status)}</td>
                        <td>
                          <Button size="sm" style={{ background: colors.light, color: colors.primary, border: 'none' }} onClick={() => { setSelectedApp(app); setShowModal(true); }}>
                            <FaEye /> Review
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>

        {/* RIGHT SIDEBAR */}
        <aside style={styles.rightSidebar}>
          <div style={styles.rightCard}>
            <div style={styles.rightCardHeader}><FaUserCheck color={KL_BRAND} /><span>Review Tips</span></div>
            <ul style={styles.tipsList}>
              <li>✓ Check worker's skills match job requirements</li>
              <li>✓ Review their experience carefully</li>
              <li>✓ Provide constructive feedback</li>
              <li>✓ Respond within 5-7 business days</li>
            </ul>
          </div>
          <div style={styles.rightCard}>
            <div style={styles.rightCardHeader}><FaClock color={KL_BRAND} /><span>Response Time</span></div>
            <p style={{ fontSize: 13 }}>Employers who respond quickly have a 40% higher chance of finding quality workers.</p>
          </div>
        </aside>
      </div>

      {/* 🔥 100% CUSTOM MODAL OVERLAY (NO BOOTSTRAP BUGS) 🔥 */}
      {showModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <h4 style={{ margin: 0, fontWeight: 700, color: colors.text }}>Review Application</h4>
              <button onClick={() => setShowModal(false)} style={styles.closeBtn}><FaWindowClose size={24} color="#65676b" /></button>
            </div>
            
            <div style={styles.modalBody}>
              {selectedApp && (
                <>
                  <div style={styles.userInfoCard}>
                    <ClickableAvatar userId={selectedApp.workerId?._id} src={selectedApp.workerId?.profilePicture} size={64} asLink={false} />
                    <div>
                      <h5 style={{ margin: 0, fontWeight: 700 }}>{selectedApp.workerId?.name}</h5>
                      <p style={{ margin: 0, color: '#65676b' }}><FaEnvelope size={12} className="me-1" /> {selectedApp.workerId?.email}</p>
                    </div>
                  </div>

                  <div style={styles.section}>
                    <div style={styles.sectionTitle}>Job Applied For</div>
                    <div style={{ fontSize: 18, fontWeight: 600, color: colors.primary }}>{selectedApp.jobId?.title} - {selectedApp.jobId?.country}</div>
                  </div>

                  <div style={styles.section}>
                    <div style={styles.sectionTitle}>Skills</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {selectedApp.workerId?.skills?.length > 0 ? selectedApp.workerId.skills.map((s, i) => (
                        <span key={i} style={styles.skillTag}>{s}</span>
                      )) : <span style={{ color: '#65676b' }}>No skills listed</span>}
                    </div>
                  </div>

                  <div style={styles.section}>
                    <div style={styles.sectionTitle}>Experience</div>
                    <p style={{ margin: 0, color: '#262626' }}>{selectedApp.workerId?.experience || 'Not provided'}</p>
                  </div>

                  <div style={styles.section}>
                    <div style={styles.sectionTitle}>Feedback (Optional)</div>
                    <Form.Control 
                      as="textarea" 
                      rows={3} 
                      value={feedback} 
                      onChange={(e) => setFeedback(e.target.value)} 
                      placeholder="Add feedback for the applicant..." 
                      style={{ borderRadius: 8, border: `1px solid ${colors.border}` }} 
                    />
                  </div>
                </>
              )}
            </div>

            <div style={styles.modalFooter}>
              <button 
                onClick={() => updateStatus(selectedApp._id, 'rejected')} 
                disabled={processing} 
                style={{ ...styles.actionBtn, background: '#efefef', color: '#e41e3f' }}
              >
                <FaTimes /> Reject
              </button>
              <button 
                onClick={() => updateStatus(selectedApp._id, 'accepted')} 
                disabled={processing} 
                style={{ ...styles.actionBtn, background: colors.primary, color: '#fff' }}
              >
                <FaCheck /> Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  page: { background: '#fafafa', minHeight: '100vh' },
  loadingWrap: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#fafafa' },
  loadingLogo: { width: 60, height: 60, borderRadius: '50%', background: colors.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 900, fontSize: 24 },
  
  body: { display: 'flex', maxWidth: 1400, margin: '0 auto', padding: '24px 16px', gap: '24px' },
  
  leftSidebar: { width: 260, flexShrink: 0, position: 'sticky', top: 80, height: 'fit-content' },
  sidebarProfileLink: { display: 'flex', alignItems: 'center', gap: 12, padding: '8px 8px', borderRadius: 8, textDecoration: 'none', color: colors.text },
  sidebarDivider: { borderTop: `1px solid ${colors.border}`, margin: '16px 0' }, 
  sidebarSectionTitle: { fontSize: 15, fontWeight: 700, color: '#65676b', padding: '8px 8px' },
  statsSummary: { display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12, padding: '8px', textAlign: 'center' },
  statValue: { fontSize: 24, fontWeight: 700, color: colors.primary, display: 'block' },
  sidebarFooter: { fontSize: 11, color: '#65676b', padding: 8, textAlign: 'center' },
  
  feedCol: { flex: 1, maxWidth: 900, margin: '0 auto', minWidth: 0 },
  headerCard: { background: '#fff', borderRadius: 12, padding: '20px', display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16, border: `1px solid ${colors.border}` },
  headerIcon: { width: 56, height: 56, borderRadius: '50%', background: colors.light, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 22, fontWeight: 700, color: colors.text, margin: 0 }, 
  headerDesc: { fontSize: 13, color: '#65676b', margin: 0 },
  
  statsRow: { display: 'flex', gap: 12, marginBottom: 16 },
  statCardSmall: { background: '#fff', borderRadius: 10, padding: '12px', textAlign: 'center', flex: 1, border: `1px solid ${colors.border}` },
  statNumberSmall: { fontSize: 20, fontWeight: 700, color: colors.primary },
  
  tableCard: { background: '#fff', borderRadius: 12, overflow: 'hidden', padding: '16px', border: `1px solid ${colors.border}` },
  table: { width: '100%', borderCollapse: 'collapse' },
  workerCell: { display: 'flex', alignItems: 'center', gap: 10 },
  skillsContainer: { display: 'flex', flexWrap: 'wrap', gap: 4 },
  emptyState: { textAlign: 'center', padding: '60px 20px', color: '#65676b' }, 
  emptySubtext: { fontSize: 13, marginTop: 8 },
  
  rightSidebar: { width: 300, flexShrink: 0, position: 'sticky', top: 80, height: 'fit-content' },
  rightCard: { background: '#fff', borderRadius: 12, padding: '16px', marginBottom: 16, border: `1px solid ${colors.border}` },
  rightCardHeader: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600, marginBottom: 12, paddingBottom: 8, borderBottom: `1px solid ${colors.border}` },
  tipsList: { listStyle: 'none', padding: 0, margin: 0, fontSize: 13, lineHeight: 2, color: '#65676b' },

  // 🔥 CUSTOM MODAL STYLES
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: 20
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '100%',
    maxWidth: 600,
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 4px 24px rgba(0,0,0,0.2)'
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 24px',
    borderBottom: `1px solid ${colors.border}`
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalBody: {
    padding: '24px',
    overflowY: 'auto'
  },
  userInfoCard: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    marginBottom: 24,
    padding: 16,
    background: '#fafafa',
    borderRadius: 12,
    border: `1px solid ${colors.border}`
  },
  section: {
    marginBottom: 20
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 700,
    color: '#65676b',
    textTransform: 'uppercase',
    marginBottom: 8
  },
  skillTag: {
    background: colors.light,
    color: colors.text,
    padding: '6px 12px',
    borderRadius: 20,
    fontSize: 13,
    fontWeight: 500,
    border: `1px solid ${colors.border}`
  },
  modalFooter: {
    display: 'flex',
    gap: 12,
    padding: '16px 24px',
    borderTop: `1px solid ${colors.border}`,
    background: '#fff'
  },
  actionBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: '12px',
    border: 'none',
    borderRadius: 8,
    fontSize: 16,
    fontWeight: 600,
    cursor: 'pointer'
  }
};

export default EmployerApplications;
