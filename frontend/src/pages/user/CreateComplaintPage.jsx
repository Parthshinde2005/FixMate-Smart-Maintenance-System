import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UploadCloud, X, Send, ArrowLeft, Info } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import FormInput from '../../components/common/FormInput';
import { complaintService } from '../../services/complaintService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  extractErrorMessage,
} from '../../constants/options';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export default function CreateComplaintPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: COMPLAINT_CATEGORIES[0],
    priority: 'Medium',
    location: user?.unit || '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Please upload a JPG, PNG, or WEBP image file.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error('Image size must be under 5 MB.');
      return;
    }

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function removeImage() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl('');
  }

  function validate() {
    const errs = {};
    if (form.title.trim().length < 5) {
      errs.title = 'Title must be at least 5 characters.';
    }
    if (form.description.trim().length < 10) {
      errs.description = 'Please describe the issue in at least 10 characters.';
    }
    if (form.location.trim().length < 2) {
      errs.location = 'Location is required (e.g., Block A - Room 204).';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('description', form.description.trim());
      fd.append('category', form.category);
      fd.append('priority', form.priority);
      fd.append('location', form.location.trim());
      if (imageFile) {
        fd.append('image', imageFile);
      }

      const res = await complaintService.create(fd);
      toast.success(res.message || 'Complaint submitted!');
      const newId = res?.data?.complaint?._id;
      navigate(newId ? `/complaints/${newId}` : '/complaints', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit complaint.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardLayout
      title="Create Complaint"
      subtitle="Report a new maintenance or facility issue"
    >
      <div style={{ marginBottom: 16 }}>
        <Link to="/complaints" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Back to My Complaints
        </Link>
      </div>

      <div className="card" style={{ maxWidth: 820 }}>
        <div className="card-header">
          <div>
            <h3>Complaint Details</h3>
            <p>A unique ticket ID (e.g. FM-2026-0001) will be generated automatically.</p>
          </div>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit} noValidate>
            <FormInput
              label="Complaint Title"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Ceiling fan regulator sparking in bedroom"
              required
              error={errors.title}
              maxLength={120}
            />

            <div className="form-row">
              <FormInput
                label="Category"
                name="category"
                type="select"
                value={form.category}
                onChange={handleChange}
                options={COMPLAINT_CATEGORIES}
                required
              />
              <FormInput
                label="Priority"
                name="priority"
                type="select"
                value={form.priority}
                onChange={handleChange}
                options={COMPLAINT_PRIORITIES}
                required
              />
            </div>

            <FormInput
              label="Location"
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g. Block A - Room 204 / 2nd Floor Washroom"
              required
              error={errors.location}
            />

            <FormInput
              label="Detailed Description"
              name="description"
              type="textarea"
              rows={5}
              value={form.description}
              onChange={handleChange}
              placeholder="Describe what happened, when it started, and any safety concern..."
              required
              error={errors.description}
              hint={`${form.description.length} / 2000 characters`}
            />

            <div className="form-group">
              <label className="form-label">Attach Photo (Optional)</label>
              {!previewUrl ? (
                <label className="upload-dropzone" htmlFor="complaintImageInput">
                  <UploadCloud size={28} color="var(--color-primary-light)" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    Click to upload an image
                  </div>
                  <div className="form-hint" style={{ marginTop: 4 }}>
                    JPG, PNG, or WEBP · Max 5 MB
                  </div>
                  <input
                    id="complaintImageInput"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                </label>
              ) : (
                <div className="upload-preview">
                  <img src={previewUrl} alt="Preview" />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="btn btn-danger btn-sm"
                    style={{ position: 'absolute', top: 8, right: 8, padding: '4px 8px' }}
                    aria-label="Remove selected image"
                  >
                    <X size={14} /> Remove
                  </button>
                </div>
              )}
              <div className="alert-banner info" style={{ marginTop: 10, marginBottom: 0 }}>
                <Info size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  Image uploads use Cloudinary when configured on the backend. You can always
                  submit a complaint without an image.
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 22 }}>
              <Link to="/complaints" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                {submitting ? <span className="spinner" /> : <Send size={15} />}
                <span>{submitting ? 'Submitting...' : 'Submit Complaint'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
