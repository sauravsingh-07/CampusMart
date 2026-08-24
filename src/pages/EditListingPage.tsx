import { useState, useEffect, type FormEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Tag, IndianRupee, FileText, MapPin, Save, ArrowLeft, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Layout } from '@/components/Navbar';
import { ImageUploader, type UploadedImage } from '@/components/ImageUploader';
import { CATEGORIES, CONDITIONS, STORAGE_BUCKET } from '@/lib/constants';
import type { Listing } from '@/lib/types';

export function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [existingImages, setExistingImages] = useState<{ id: string; image_url: string }[]>([]);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);

  useEffect(() => {
    async function fetchListing() {
      if (!id) return;
      const { data, error } = await supabase
        .from('listings')
        .select(
          `
          *,
          images:listing_images ( id, image_url, display_order )
        `
        )
        .eq('id', id)
        .maybeSingle();

      if (error || !data) {
        showToast('Listing not found.', 'error');
        navigate('/my-listings');
        return;
      }

      const l = data as unknown as Listing;
      if (l.seller_id !== user?.id) {
        showToast('You can only edit your own listings.', 'error');
        navigate('/my-listings');
        return;
      }

      setListing(l);
      setTitle(l.title);
      setPrice(String(l.price));
      setCategory(l.category);
      setCondition(l.condition);
      setDescription(l.description);
      setLocation(l.location);
      setExistingImages(l.images?.sort((a, b) => a.display_order - b.display_order) || []);
      setLoading(false);
    }

    fetchListing();
  }, [id, user, navigate, showToast]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!listing || !id) return;

    if (!title.trim() || !price || parseFloat(price) <= 0 || !category || !condition || !description.trim()) {
      showToast('Please fill in all required fields.', 'warning');
      return;
    }

    setSaving(true);

    // Update listing
    const { error } = await supabase
      .from('listings')
      .update({
        title: title.trim(),
        price: parseFloat(price),
        category,
        condition,
        description: description.trim(),
        location: location.trim(),
      })
      .eq('id', id);

    if (error) {
      showToast('Failed to update listing.', 'error');
      setSaving(false);
      return;
    }

    // Remove deleted images
    if (removedImageIds.length > 0) {
      for (const imgId of removedImageIds) {
        const img = existingImages.find((i) => i.id === imgId);
        if (img) {
          const path = img.image_url.split('/listing-images/')[1];
          if (path) {
            await supabase.storage.from(STORAGE_BUCKET).remove([path]);
          }
        }
      }
      await supabase.from('listing_images').delete().in('id', removedImageIds);
    }

    // Upload new images
    if (images.length > 0) {
      const startOrder = existingImages.length - removedImageIds.length;
      const newRecords = [];
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const fileExt = img.file.name.split('.').pop() || 'jpg';
        const fileName = `${id}/${Date.now()}_${i}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(fileName, img.file);

        if (uploadError) continue;

        const { data: urlData } = supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(fileName);

        newRecords.push({
          listing_id: id,
          image_url: urlData.publicUrl,
          display_order: startOrder + i,
        });
      }

      if (newRecords.length > 0) {
        await supabase.from('listing_images').insert(newRecords);
      }
    }

    showToast('Listing updated successfully!', 'success');
    navigate(`/listings/${id}`, { replace: true });
  }

  function removeExistingImage(imageId: string) {
    setExistingImages((prev) => prev.filter((img) => img.id !== imageId));
    setRemovedImageIds((prev) => [...prev, imageId]);
  }

  if (loading) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="skeleton h-8 w-1/2 rounded-lg" />
          <div className="skeleton h-96 w-full rounded-2xl" />
        </div>
      </Layout>
    );
  }

  const totalImages = existingImages.length + images.length;

  return (
    <Layout>
      <div className="mx-auto max-w-3xl">
        <Link
          to={`/listings/${id}`}
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to listing
        </Link>
        <h1 className="font-display text-2xl font-extrabold text-gray-900 dark:text-white">
          Edit Listing
        </h1>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {/* Current images */}
          {existingImages.length > 0 && (
            <div className="card p-6">
              <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">Current Photos</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {existingImages.map((img) => (
                  <div
                    key={img.id}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700"
                  >
                    <img src={img.image_url} alt="Listing photo" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(img.id)}
                      className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New photos */}
          {totalImages < 5 && (
            <div className="card p-6">
              <h2 className="mb-1 text-lg font-bold text-gray-900 dark:text-white">Add More Photos</h2>
              <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
                {5 - totalImages} of 5 remaining
              </p>
              <ImageUploader
                images={images}
                onChange={setImages}
                onError={(msg) => showToast(msg, 'error')}
              />
            </div>
          )}

          {/* Item info */}
          <div className="card p-6">
            <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">Item Information</h2>
            <div className="space-y-5">
              <div>
                <label className="label">Item Name</label>
                <div className="relative">
                  <Tag className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="input pl-12"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label">Price (₹)</label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      min="0"
                      className="input pl-12"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="label">Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="input" required>
                    <option value="">Select category</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label">Condition</label>
                  <select value={condition} onChange={(e) => setCondition(e.target.value)} className="input" required>
                    <option value="">Select condition</option>
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>{cond}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Location / Campus</label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="input pl-12"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="label">Description</label>
                <div className="relative">
                  <FileText className="pointer-events-none absolute left-4 top-4 h-5 w-5 text-gray-400" />
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={5}
                    className="input pl-12 pt-3 resize-none"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => navigate(`/listings/${id}`)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
