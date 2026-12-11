import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { jobAPI } from '../services/api';
import { Card, Button, Form, Table, Modal, Spinner, Badge, Row, Col } from 'react-bootstrap';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import DashboardLayout from '../components/Layout/DashboardLayout';
import VerifiedBadge from '../components/Common/VerifiedBadge';
import ClickableAvatar from '../components/Common/ClickableAvatar';
import toast from 'react-hot-toast';

const KENYAN_COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado", 
  "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", 
  "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", 
  "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", 
  "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"
];

const EmployerDashboard = () => {
  const { user, token } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  
  const initialFormState = {
    title: '',
    description: '',
    country: 'Kenya',
    city: 'Nairobi',
    salary: '',
    salaryCurrency: 'KES',
    contractDuration: 12,
    category: 'General',
    accommodation: 'none',
    food: 'none',
    requirements: [],
    benefits: []
  };

  const [formData, setFormData] = useState(initialFormState);
  const [reqInput, setReqInput] = useState('');
  const [benefitInput, setBenefitInput] = useState('');

  const fetchMyJobs = useCallback(async () => {
    try { 
      const res = await jobAPI.getMyJobs(token); 
      setJobs(res.data || []); 
    } catch (err) { 
      setJobs([]); 
    } finally { 
      setLoading(false); 
    }
  }, [token]);

  useEffect(() => { 
    if (user && user.role === 'employer') fetchMyJobs(); 
    else setLoading(false); 
  }, [user, fetchMyJobs]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.salary || Number(formData.salary) < 1) {
      return toast.error("Please enter a valid salary");
    }
    if (formData.description.length < 20) {
      return toast.error("Description must be at least 20 characters");
    }

    try {
      const submitData = {
        ...formData,
        salary: Number(formData.salary),
        contractDuration: Number(formData.contractDuration)
      };
      
      if (editingJob) {
        await jobAPI.update(editingJob._id, submitData);
        toast.success("Job updated");
      } else {
        await jobAPI.create(submitData);
        toast.success("Job posted successfully! It will appear publicly once verified by Admin.");
      }
      
      setShowModal(false);
      resetForm();
      fetchMyJobs();
    } catch (err) {
      console.error("Save error:", err);
      toast.error(err.response?.data?.message || "Failed to save job");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this job?')) {
      try { 
        await jobAPI.delete(id, token); 
        toast.success('Job deleted'); 
        fetchMyJobs(); 
      } catch (err) { 
        toast.error('Failed to delete'); 
      }
    }
  };

  const addRequirement = () => { 
    if (reqInput.trim()) {
      setFormData({ ...formData, requirements: [...formData.requirements, reqInput.trim()] }); 
      setReqInput(''); 
    }
  };
  const removeRequirement = (index) => setFormData({ ...formData, requirements: formData.requirements.filter((_, i) => i !== index) });
  
  const addBenefit = () => { 
    if (benefitInput.trim()) {
      setFormData({ ...formData, benefits: [...formData.benefits, benefitInput.trim()] }); 
      setBenefitInput(''); 
    }
  };
  const removeBenefit = (index) => setFormData({ ...formData, benefits: formData.benefits.filter((_, i) => i !== index) });
  
  const resetForm = () => {
    setFormData(initialFormState);
    setEditingJob(null);
  };

  if (!user || user.role !== 'employer') return <div className="text-center py-5"><Badge bg="warning">Only employers can access this page.</Badge></div>;
  if (loading) return <div className="text-center py-5"><Spinner animation="border" style={{ color: '#0095f6' }} /></div>;

  return (
    <DashboardLayout title="Employer Dashboard">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div className="d-flex align-items-center gap-3">
          <ClickableAvatar userId={user._id} src={user.profilePicture} name={user.name} size={50} />
          <h1 style={{ display: "flex", alignItems: "center" }}>Manage Jobs {isVerified && <VerifiedBadge size={24} />}</h1>
        </div>
        <Button style={{ background: '#0095f6', border: 'none' }} onClick={() => { resetForm(); setShowModal(true); }}>
          <FaPlus /> Post New Job
        </Button>
      </div>

      {!isVerified && (
          <div style={{ background: '#fff3cd', color: '#856404', padding: '12px 20px', borderRadius: 8, marginBottom: 16, border: '1px solid #ffeeba', fontWeight: 500 }}>
            ⏳ Your employer account is pending verification. Admin (Customer Care) will review it shortly.
          </div>
      )}
      {jobs.length === 0 ? (
        <Card className="text-center py-5">
          <Card.Body>
            <p>No jobs yet.</p>
            <Button style={{ background: '#0095f6', border: 'none' }} onClick={() => { resetForm(); setShowModal(true); }}>Post Your First Job</Button>
          </Card.Body>
        </Card>
      ) : (
        <Table striped bordered hover responsive className="shadow-sm">
          <thead className="bg-dark text-white">
            <tr><th>Title</th><th>County</th><th>Salary</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {jobs.map(job => (
              <tr key={job._id}>
                <td>{job.title}</td>
                <td>{job.city}</td>
                <td>{job.salary} {job.salaryCurrency}</td>
                <td>
                  <Badge bg={job.isVerified ? 'success' : 'warning'}>
                    {job.isVerified ? 'Verified & Public' : 'Pending Admin Review'}
                  </Badge>
                </td>
                <td>
                  <Button size="sm" variant="outline-primary" className="me-2" onClick={() => { setEditingJob(job); setFormData(job); setShowModal(true); }}><FaEdit /></Button>
                  <Button size="sm" variant="outline-danger" onClick={() => handleDelete(job._id)}><FaTrash /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton><Modal.Title>{editingJob ? 'Edit Job' : 'Post New Job'}</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Job Title *</Form.Label>
                  <Form.Control value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="e.g. Shop Attendant" required />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Country</Form.Label>
                  <Form.Control value={formData.country} readOnly style={{ backgroundColor: '#f0f2f5' }} />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Job Description * (Min 20 chars)</Form.Label>
              <Form.Control as="textarea" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required placeholder="Describe the duties, working hours, and expectations..." />
            </Form.Group>

            <Row>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Salary (KES) *</Form.Label>
                  <Form.Control type="number" min="1" value={formData.salary} onChange={e => setFormData({...formData, salary: e.target.value})} placeholder="e.g. 25000" required />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Job Category / Type *</Form.Label>
                  <Form.Control value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} placeholder="e.g. Driver, Tech, Shop" required />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Contract Duration (Months) *</Form.Label>
                  <Form.Control type="number" min="1" value={formData.contractDuration} onChange={e => setFormData({...formData, contractDuration: e.target.value})} required />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>County *</Form.Label>
                  <Form.Select value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} required>
                    {KENYAN_COUNTIES.map(county => (
                      <option key={county} value={county}>{county}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Requirements</Form.Label>
                  <div className="d-flex">
                    <Form.Control value={reqInput} onChange={e => setReqInput(e.target.value)} placeholder="Add a requirement" />
                    <Button type="button" variant="secondary" className="ms-2" onClick={addRequirement}>Add</Button>
                  </div>
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    {formData.requirements.map((r, i) => (
                      <Badge key={i} bg="secondary" style={{ cursor: 'pointer' }} onClick={() => removeRequirement(i)}>{r} ✕</Badge>
                    ))}
                  </div>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Benefits</Form.Label>
                  <div className="d-flex">
                    <Form.Control value={benefitInput} onChange={e => setBenefitInput(e.target.value)} placeholder="Add a benefit" />
                    <Button type="button" variant="secondary" className="ms-2" onClick={addBenefit}>Add</Button>
                  </div>
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    {formData.benefits.map((b, i) => (
                      <Badge key={i} bg="success" style={{ cursor: 'pointer' }} onClick={() => removeBenefit(i)}>{b} ✕</Badge>
                    ))}
                  </div>
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Accommodation</Form.Label>
                  <Form.Select value={formData.accommodation} onChange={e => setFormData({...formData, accommodation: e.target.value})}>
                    <option value="provided">Provided</option>
                    <option value="allowance">Allowance</option>
                    <option value="none">Not Provided</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Food</Form.Label>
                  <Form.Select value={formData.food} onChange={e => setFormData({...formData, food: e.target.value})}>
                    <option value="provided">Provided</option>
                    <option value="allowance">Allowance</option>
                    <option value="none">Not Provided</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button type="submit" style={{ background: '#0095f6', border: 'none' }}>
                {editingJob ? 'Update Job' : 'Submit for Verification'}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </DashboardLayout>
  );
};

export default EmployerDashboard;
