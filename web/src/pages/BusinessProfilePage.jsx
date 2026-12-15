import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Upload } from 'lucide-react';
import api from '../services/api';

export default function BusinessProfilePage() {
  const [logoUrl, setLogoUrl] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      business_name: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      country: 'India',
      postal_code: '',
      website: '',
      gstin: '',
      pan: '',
      default_currency: 'INR',
      bank_details: {
        account_holder_name: '',
        bank_name: '',
        account_number: '',
        ifsc_code: '',
        upi_id: '',
        payment_instructions: '',
      },
    },
  });

  useEffect(() => {
    api.get('/business').then((res) => {
      if (res.data) {
        reset(res.data);
        setLogoUrl(res.data.logo_url || '');
      }
    }).catch(() => {});
  }, [reset]);

  const onSubmit = async (data) => {
    setStatusMsg('');
    setErrorMsg('');
    try {
      const payload = { ...data, email: data.email || null };
      const res = await api.put('/business', payload);
      reset(res.data);
      setStatusMsg('Business profile saved.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to save profile.');
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    setStatusMsg('');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.post('/business/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLogoUrl(res.data.logo_url);
      setStatusMsg('Logo uploaded.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Logo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink">Business Profile</h1>
        <p className="text-sm text-muted">Configure your studio details, tax IDs, and bank info for PDF invoices.</p>
      </div>

      {statusMsg && <div className="p-3 text-xs border border-line bg-surface rounded text-ink">{statusMsg}</div>}
      {errorMsg && <div className="p-3 text-xs border border-red-200 bg-red-50 rounded text-red-700">{errorMsg}</div>}

      <div className="bg-surface border border-line rounded-lg p-6 flex items-center gap-6">
        <div className="w-20 h-20 border border-line rounded flex items-center justify-center bg-canvas overflow-hidden">
          {logoUrl ? (
            <img src={logoUrl} alt="Business logo" className="w-full h-full object-contain" />
          ) : (
            <span className="text-xs text-muted">No logo</span>
          )}
        </div>
        <div>
          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-line rounded cursor-pointer hover:bg-canvas transition">
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Uploading...' : 'Upload Logo (PNG/JPG/WEBP, max 2MB)'}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleLogoUpload} />
          </label>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-surface border border-line rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="business_name" className="block text-xs font-medium mb-1">Business Name *</label>
            <input id="business_name" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('business_name', { required: 'Business name is required' })} />
            {errors.business_name && <p className="text-xs text-red-600 mt-1">{errors.business_name.message}</p>}
          </div>
          <div>
            <label htmlFor="email" className="block text-xs font-medium mb-1">Email</label>
            <input id="email" type="email" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('email')} />
          </div>
          <div>
            <label htmlFor="phone" className="block text-xs font-medium mb-1">Phone</label>
            <input id="phone" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('phone')} />
          </div>
          <div>
            <label htmlFor="website" className="block text-xs font-medium mb-1">Website</label>
            <input id="website" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('website')} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="address" className="block text-xs font-medium mb-1">Address</label>
            <input id="address" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('address')} />
          </div>
          <div>
            <label htmlFor="city" className="block text-xs font-medium mb-1">City</label>
            <input id="city" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('city')} />
          </div>
          <div>
            <label htmlFor="state" className="block text-xs font-medium mb-1">State</label>
            <input id="state" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('state')} />
          </div>
          <div>
            <label htmlFor="gstin" className="block text-xs font-medium mb-1">GSTIN</label>
            <input id="gstin" className="w-full px-3 py-2 text-sm border border-line rounded" {...register('gstin')} />
          </div>
        </div>

        <div className="pt-4 border-t border-line">
          <h2 className="text-sm font-semibold mb-3">Bank & Payment Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Account Holder</label>
              <input className="w-full px-3 py-2 text-sm border border-line rounded" {...register('bank_details.account_holder_name')} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Bank Name</label>
              <input className="w-full px-3 py-2 text-sm border border-line rounded" {...register('bank_details.bank_name')} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Account Number</label>
              <input className="w-full px-3 py-2 text-sm border border-line rounded" {...register('bank_details.account_number')} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">UPI ID</label>
              <input className="w-full px-3 py-2 text-sm border border-line rounded" {...register('bank_details.upi_id')} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Payment Instructions</label>
              <input className="w-full px-3 py-2 text-sm border border-line rounded" {...register('bank_details.payment_instructions')} />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2.5 text-sm font-medium bg-ink text-surface rounded hover:bg-neutral-800 transition disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
