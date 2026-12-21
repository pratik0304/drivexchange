import React, { useEffect, useState } from 'react';
import { Pencil, PlusCircle, Trash2, Upload } from 'lucide-react';
import { apiRequest, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  make: '',
  model: '',
  manufactureYear: 2023,
  price: '',
  mileage: '',
  fuelType: 'Petrol',
  transmission: 'Automatic',
  color: '',
  location: '',
  description: '',
  featuresText: '',
  photoUrl: '',
};

export default function SellCarPage() {
  const { user } = useAuth();
  const [myCars, setMyCars] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadedPhotos, setUploadedPhotos] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadMine = () => {
    apiRequest('/api/cars/mine').then(setMyCars).catch(() => {});
  };

  useEffect(() => {
    loadMine();
  }, []);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiRequest('/api/cars/upload-photo', { method: 'POST', body: fd });
      setUploadedPhotos((prev) => [...prev, res.url]);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const photoUrls = [...uploadedPhotos];
      if (form.photoUrl.trim()) photoUrls.push(form.photoUrl.trim());
      const features = form.featuresText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const method = editingId ? 'PUT' : 'POST';
      const url = editingId ? `/api/cars/${editingId}` : '/api/cars';
      await apiRequest(url, {
        method,
        body: JSON.stringify({
          make: form.make,
          model: form.model,
          manufactureYear: Number(form.manufactureYear),
          price: Number(form.price),
          mileage: Number(form.mileage),
          fuelType: form.fuelType,
          transmission: form.transmission,
          color: form.color,
          location: form.location,
          description: form.description,
          features,
          photoUrls,
        }),
      });
      setMessage(
        editingId
          ? 'Car listing updated!'
          : user?.role === 'ADMIN'
          ? 'Car listing published and live on the marketplace!'
          : 'Car listing submitted! Pending admin approval before going live.'
      );
      setEditingId(null);
      setForm(EMPTY_FORM);
      setUploadedPhotos([]);
      loadMine();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (car) => {
    setError('');
    setMessage('');
    setEditingId(car.id);
    setForm({
      make: car.make || '',
      model: car.model || '',
      manufactureYear: car.manufactureYear || 2023,
      price: car.price ?? '',
      mileage: car.mileage ?? '',
      fuelType: car.fuelType || 'Petrol',
      transmission: car.transmission || 'Automatic',
      color: car.color || '',
      location: car.location || '',
      description: car.description || '',
      featuresText: (car.features || []).join(', '),
      photoUrl: '',
    });
    setUploadedPhotos(car.photoUrls || []);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setUploadedPhotos([]);
  };

  const handleDelete = async (id) => {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/cars/${id}`, { method: 'DELETE' });
      if (editingId === id) cancelEdit();
      loadMine();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
              <PlusCircle className="h-5 w-5 text-blue-600" />
              {editingId ? 'Edit Vehicle Listing' : 'List a Vehicle for Sale'}
            </h1>
            {editingId && (
              <button type="button" onClick={cancelEdit} className="text-xs font-semibold text-slate-500 hover:underline">
                Cancel Edit
              </button>
            )}
          </div>

          {message && (
            <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
              {message}
            </div>
          )}
          {error && (
            <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Make *</label>
                <input
                  required
                  value={form.make}
                  onChange={(e) => setForm({ ...form, make: e.target.value })}
                  placeholder="Honda"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Model *</label>
                <input
                  required
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  placeholder="Civic Touring"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Year *</label>
                <input
                  type="number"
                  required
                  value={form.manufactureYear}
                  onChange={(e) => setForm({ ...form, manufactureYear: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Price (₹) *</label>
                <input
                  type="number"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="1850000"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Mileage *</label>
                <input
                  type="number"
                  required
                  value={form.mileage}
                  onChange={(e) => setForm({ ...form, mileage: e.target.value })}
                  placeholder="15000"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Fuel Type</label>
                <select
                  value={form.fuelType}
                  onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option>Petrol</option>
                  <option>Diesel</option>
                  <option>Electric</option>
                  <option>Hybrid</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Transmission</label>
                <select
                  value={form.transmission}
                  onChange={(e) => setForm({ ...form, transmission: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option>Automatic</option>
                  <option>Manual</option>
                  <option>CVT</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Color</label>
                <input
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  placeholder="Pearl White"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Location</label>
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Mumbai, MH"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Features (comma-separated)</label>
              <input
                value={form.featuresText}
                onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                placeholder="Sunroof, Apple CarPlay, Backup Camera"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Photo URL or Upload</label>
              <div className="mt-1 flex gap-2">
                <input
                  value={form.photoUrl}
                  onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                  placeholder="https://..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-4 w-4" />
                  Upload
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              {uploadedPhotos.length > 0 && (
                <p className="mt-1 text-xs text-emerald-600">{uploadedPhotos.length} photo(s) uploaded.</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Condition, service records, ownership details..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              {editingId ? 'Save Changes' : 'Submit Car Listing'}
            </button>
          </form>
        </div>

        {/* Seller Listings Management */}
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">Your Listings ({myCars.length})</h2>
          {myCars.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              You have not listed any vehicles yet.
            </div>
          ) : (
            myCars.map((car) => (
              <div key={car.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">
                      {car.manufactureYear} {car.make} {car.model}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        car.status === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : car.status === 'REJECTED'
                          ? 'bg-red-100 text-red-700'
                          : car.status === 'SOLD'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {car.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatINR(car.price)} · {Number(car.mileage).toLocaleString()} mi
                  </p>
                  {car.rejectionReason && (
                    <p className="mt-1 text-xs text-red-600">Reason: {car.rejectionReason}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {car.status !== 'SOLD' && (
                    <button
                      onClick={() => startEdit(car)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                      title="Edit listing"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(car.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Delete listing"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
