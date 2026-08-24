import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tag, IndianRupee, FileText, MapPin, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Layout } from '@/components/Navbar';
import { ImageUploader, type UploadedImage } from '@/components/ImageUploader';
import { CATEGORIES, CONDITIONS, STORAGE_BUCKET } from '@/lib/constants';

export function SellPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    // Validation
    if (!title.trim()) {
      showToast('Please enter an item name.', 'warning');
      return;
    }
    if (!price || parseFloat(price) <= 0) {
      showToast('Please enter a valid price.', 'warning');
      return;
    }
    if (!category) {
      showToast('Please select a category.', 'warning');
      return;
    }
    if (!condition) {
      showToast('Please select a condition.', 'warning');
      return;
    }
    if (!description.trim()) {
      showToast('Please add a description.', 'warning');
      return;
    }
    if (images.length === 0) {
      showToast('Please upload at least one photo.', 'warning');
      return;
    }

    setLoading(true);

    try {
      // Create listing
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .insert({
          seller_id: user?.id,
          title: title.trim(),
          description: description.trim(),
          price: parseFloat(price),
          category,
          condition,
          location: location.trim(),
          status: 'active',
        })
        .select()
        .single();

      if (listingError || !listing) {
        showToast('Failed to create listing. Please try again.', 'error');
        setLoading(false);
        return;
      }

      // Upload images
      const imageRecords = [];
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const fileExt = img.file.name.split('.').pop() || 'jpg';
        const fileName = `${listing.id}/${Date.now()}_${i}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(fileName, img.file);

        if (uploadError) {
          showToast('Some images failed to upload.', 'warning');
          continue;
        }

        const { data: urlData } = supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(fileName);

        imageRecords.push({
          listing_id: listing.id,
          image_url: urlData.publicUrl,
          display_order: i,
        });
      }

      if (imageRecords.length > 0) {
        await supabase.from('listing_images').insert(imageRecords);
      }

      showToast('Your item has been listed successfully!', 'success');
      navigate(`/listings/${listing.id}`, { replace: true });
    } catch {
      showToast('Something went wrong. Please try again.', 'error');
    }

    setLoading(false);
  }

  return (
    <Layout>
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-2xl font-extrabold text-gray-900 dark:text-white">
          Sell an Item
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Upload photos and add details about what you're selling
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {/* Photos */}
          <div className="card p-6">
            <h2 className="mb-1 text-lg font-bold text-gray-900 dark:text-white">Photos</h2>
            <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
              Add up to 5 photos. The first photo will be the cover image.
            </p>
            <ImageUploader
              images={images}
              onChange={setImages}
              onError={(msg) => showToast(msg, 'error')}
            />
          </div>

          {/* Item info */}
          <div className="card p-6">
            <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">Item Information</h2>

            <div className="space-y-5">
              <div>
                <label className="label" htmlFor="title">Item Name</label>
                <div className="relative">
                  <Tag className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Engineering Mathematics Book"
                    className="input pl-12"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="price">Price (₹)</label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                    <input
                      id="price"
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="350"
                      min="0"
                      step="1"
                      className="input pl-12"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label" htmlFor="category">Category</label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="input"
                    required
                  >
                    <option value="">Select category</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="condition">Condition</label>
                  <select
                    id="condition"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="input"
                    required
                  >
                    <option value="">Select condition</option>
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>{cond}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label" htmlFor="location">Location / Campus (optional)</label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                    <input
                      id="location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. VIT Vellore Campus"
                      className="input pl-12"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="description">Description</label>
                <div className="relative">
                  <FileText className="pointer-events-none absolute left-4 top-4 h-5 w-5 text-gray-400" />
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the item's condition, age, usage, defects, included accessories, etc."
                    rows={5}
                    className="input pl-12 pt-3 resize-none"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              <Send className="h-4 w-4" />
              {loading ? 'Creating listing...' : 'Create Listing'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
