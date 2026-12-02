import { useState, useRef } from "react";
import {
  Upload, Link2, X, Star, Trash2, Image,
  CheckCircle, AlertCircle, Plus, Eye
} from "lucide-react";
import { propertiesAPI } from "../../api";
import { buildImageUrl, getErrorMsg } from "../../utils/helpers";
import toast from "react-hot-toast";

export default function ImageManager({ property, onClose, onUpdated }) {
  const [images,    setImages]    = useState(property.images || []);
  const [uploading, setUploading] = useState(false);
  const [urlInput,  setUrlInput]  = useState("");
  const [urlMode,   setUrlMode]   = useState(false);
  const [dragging,  setDragging]  = useState(false);
  const [preview,   setPreview]   = useState(null); // full-screen preview
  const fileRef = useRef();

  const reload = async () => {
    try {
      const { data } = await propertiesAPI.getOne(property.id);
      const imgs = data.data?.images || [];
      setImages(imgs);
      onUpdated?.(data.data);
    } catch { /* ignore */ }
  };

  // ── Upload from local PC (all image types) ───────────────────────────────────
  const handleFiles = async (files) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    // Filter — accept any image/* or common image extensions
    const imageFiles = list.filter(f => {
      if (f.type.startsWith("image/")) return true;
      const ext = f.name.split(".").pop()?.toLowerCase();
      return ["jpg","jpeg","png","gif","webp","bmp","tiff","tif","svg","ico","heic","heif","avif"].includes(ext);
    });

    if (imageFiles.length === 0) {
      toast.error("Please select image files (JPG, PNG, WEBP, GIF, BMP, TIFF, etc.)");
      return;
    }
    if (imageFiles.length < list.length) {
      toast(`${list.length - imageFiles.length} non-image file(s) skipped`, { icon: "⚠️" });
    }

    setUploading(true);
    let uploaded = 0;
    for (const file of imageFiles) {
      if (file.size > 20 * 1024 * 1024) {
        toast.error(`${file.name}: too large (max 20MB)`);
        continue;
      }
      const fd = new FormData();
      fd.append("image", file);
      fd.append("is_primary", images.length === 0 && uploaded === 0 ? "true" : "false");
      try {
        await propertiesAPI.uploadImage(property.id, fd);
        uploaded++;
      } catch (err) {
        toast.error(`${file.name}: ${getErrorMsg(err)}`);
      }
    }
    if (uploaded > 0) toast.success(`✅ ${uploaded} image${uploaded > 1 ? "s" : ""} uploaded`);
    await reload();
    setUploading(false);
  };

  // ── Add by URL ────────────────────────────────────────────────────────────────
  const handleAddUrl = async () => {
    const url = urlInput.trim();
    if (!url) { toast.error("Please enter an image URL"); return; }
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      toast.error("URL must start with http:// or https://");
      return;
    }
    setUploading(true);
    try {
      await propertiesAPI.addImageUrl(property.id, {
        image_url:  url,
        is_primary: images.length === 0,
      });
      toast.success("✅ Image URL added");
      setUrlInput("");
      await reload();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setUploading(false); }
  };

  // ── Set primary ───────────────────────────────────────────────────────────────
  const handleSetPrimary = async (imgId) => {
    try {
      await propertiesAPI.setPrimary(property.id, imgId);
      toast.success("Primary image updated");
      await reload();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  // ── Delete ────────────────────────────────────────────────────────────────────
  const handleDelete = async (imgId) => {
    if (images.length <= 1) { toast.error("Cannot delete the only image"); return; }
    if (!confirm("Remove this image?")) return;
    try {
      await propertiesAPI.deleteImage(property.id, imgId);
      toast.success("Image removed");
      await reload();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  // ── Drag & Drop ───────────────────────────────────────────────────────────────
  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[92vh] flex flex-col">

          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-gray-100 flex-shrink-0">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">📸 Property Images</h3>
              <p className="text-xs text-gray-500 mt-0.5 truncate max-w-sm">{property.title}</p>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">

            {/* Upload mode toggle */}
            <div className="flex gap-2 p-1.5 bg-gray-100 rounded-2xl">
              <button onClick={() => setUrlMode(false)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-semibold transition-all ${
                  !urlMode ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700"
                }`}>
                <Upload size={15} /> Upload from PC
              </button>
              <button onClick={() => setUrlMode(true)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-semibold transition-all ${
                  urlMode ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700"
                }`}>
                <Link2 size={15} /> Add by URL
              </button>
            </div>

            {/* ── Upload from PC ── */}
            {!urlMode && (
              <div
                onDrop={onDrop}
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onClick={() => !uploading && fileRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                  dragging    ? "border-primary-500 bg-primary-50 scale-[1.01]" :
                  uploading   ? "border-gray-200 bg-gray-50 cursor-wait" :
                  "border-gray-300 hover:border-primary-400 hover:bg-primary-50"
                }`}
              >
                {uploading ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
                    <p className="text-sm font-semibold text-gray-500">Uploading...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center">
                      <Upload size={28} className="text-primary-600" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">Click or drag images here</p>
                      <p className="text-xs text-gray-400 mt-1">
                        JPG, PNG, WEBP, GIF, BMP, TIFF, HEIC — Max 20MB each — Multiple files allowed
                      </p>
                    </div>
                  </div>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,.heic,.heif,.avif"
                  multiple
                  className="hidden"
                  onChange={e => handleFiles(e.target.files)}
                />
              </div>
            )}

            {/* ── Add by URL ── */}
            {urlMode && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus-within:ring-2 focus-within:ring-primary-300 focus-within:border-primary-400 transition-all">
                    <Link2 size={16} className="text-gray-400 flex-shrink-0" />
                    <input
                      className="flex-1 bg-transparent text-sm outline-none placeholder-gray-400"
                      placeholder="https://example.com/property-photo.jpg"
                      value={urlInput}
                      onChange={e => setUrlInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && handleAddUrl()}
                    />
                    {urlInput && (
                      <button onClick={() => setUrlInput("")} className="text-gray-400 hover:text-gray-600">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button onClick={handleAddUrl} disabled={uploading || !urlInput.trim()}
                    className="flex items-center gap-2 px-5 py-3 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 disabled:opacity-40 transition-colors flex-shrink-0">
                    {uploading
                      ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      : <Plus size={18} />}
                    Add
                  </button>
                </div>

                {/* URL preview */}
                {urlInput && urlInput.startsWith("http") && (
                  <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                    <p className="text-xs text-gray-400 px-3 py-1.5 border-b border-gray-100">Preview</p>
                    <img src={urlInput} alt="Preview"
                      className="w-full max-h-48 object-contain p-2"
                      onError={e => { e.target.style.display = "none"; }} />
                  </div>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700 flex items-start gap-2">
                  <AlertCircle size={13} className="flex-shrink-0 mt-0.5" />
                  <span>Paste any direct image URL. Works with Google Photos, Unsplash, Imgur, Cloudinary, or any direct .jpg/.png link.</span>
                </div>
              </div>
            )}

            {/* ── Current Images ── */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold text-gray-800 flex items-center gap-2">
                  <Image size={16} className="text-primary-600" />
                  Uploaded Images
                  <span className="bg-primary-100 text-primary-700 text-xs font-bold px-2 py-0.5 rounded-full">
                    {images.length}
                  </span>
                </h4>
                {images.length === 0 && <span className="text-xs text-gray-400">No images yet</span>}
              </div>

              {images.length === 0 ? (
                <div className="py-10 text-center bg-gray-50 rounded-2xl text-gray-400">
                  <Image size={36} className="mx-auto mb-2 opacity-20" />
                  <p className="text-sm font-medium">No images yet</p>
                  <p className="text-xs mt-1">Upload from PC or add a URL above</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {images.map(img => (
                    <div key={img.id}
                      className={`relative rounded-2xl overflow-hidden border-2 group transition-all ${
                        img.is_primary ? "border-primary-500 shadow-lg" : "border-gray-200 hover:border-gray-300"
                      }`}>
                      {/* Image */}
                      <div className="aspect-video bg-gray-100 relative">
                        <img
                          src={buildImageUrl(img.image_url)}
                          alt="Property"
                          className="w-full h-full object-cover"
                          onError={e => {
                            // Try direct URL as fallback
                            if (!e.target.dataset.tried) {
                              e.target.dataset.tried = "1";
                              e.target.src = img.image_url; // try raw URL
                            } else {
                              e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=300&q=70";
                            }
                          }}
                        />

                        {/* Primary badge */}
                        {img.is_primary && (
                          <div className="absolute top-1.5 left-1.5 bg-primary-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Star size={9} className="fill-white" /> Primary
                          </div>
                        )}

                        {/* Hover overlay */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                          <button
                            onClick={() => setPreview(img.image_url)}
                            className="w-8 h-8 bg-white rounded-xl flex items-center justify-center hover:bg-gray-100 transition-colors"
                            title="View full size"
                          >
                            <Eye size={14} className="text-gray-700" />
                          </button>
                          {!img.is_primary && (
                            <button
                              onClick={() => handleSetPrimary(img.id)}
                              className="w-8 h-8 bg-primary-600 rounded-xl flex items-center justify-center hover:bg-primary-700 transition-colors"
                              title="Set as primary"
                            >
                              <Star size={14} className="text-white" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(img.id)}
                            className="w-8 h-8 bg-red-600 rounded-xl flex items-center justify-center hover:bg-red-700 transition-colors"
                            title="Remove image"
                          >
                            <Trash2 size={14} className="text-white" />
                          </button>
                        </div>
                      </div>

                      {/* Primary bar */}
                      {img.is_primary && <div className="h-1 bg-primary-500" />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-100 flex items-center justify-between bg-gray-50 rounded-b-2xl flex-shrink-0">
            <p className="text-xs text-gray-400 flex items-center gap-1">
              {images.length > 0
                ? <><CheckCircle size={12} className="text-green-500" /> {images.length} image{images.length !== 1 ? "s" : ""} — hover to manage</>
                : "Upload images to show users"}
            </p>
            <button onClick={onClose}
              className="px-5 py-2 bg-gray-900 text-white text-sm font-bold rounded-xl hover:bg-gray-800 transition-colors">
              Done
            </button>
          </div>
        </div>
      </div>

      {/* Full-screen image preview */}
      {preview && (
        <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4"
          onClick={() => setPreview(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white hover:bg-white/30"
            onClick={() => setPreview(null)}>
            <X size={20} />
          </button>
          <img src={buildImageUrl(preview)} alt="Full preview"
            className="max-w-full max-h-full object-contain rounded-xl"
            onClick={e => e.stopPropagation()}
            onError={e => { e.target.src = preview; }} />
        </div>
      )}
    </>
  );
}
