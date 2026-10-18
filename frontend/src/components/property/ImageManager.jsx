import { useState, useRef } from "react";
import {
  Upload, Link2, X, Star, Trash2, Image,
  CheckCircle, AlertCircle, Plus
} from "lucide-react";
import { propertiesAPI } from "../../api";
import { buildImageUrl, getErrorMsg } from "../../utils/helpers";
import toast from "react-hot-toast";

export default function ImageManager({ property, onClose, onUpdated }) {
  const [images, setImages]       = useState(property.images || []);
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput]   = useState("");
  const [urlMode, setUrlMode]     = useState(false); // toggle between file / URL
  const [dragging, setDragging]   = useState(false);
  const fileRef = useRef();

  const reload = async () => {
    try {
      const { data } = await propertiesAPI.getOne(property.id);
      const imgs = data.data?.images || [];
      setImages(imgs);
      onUpdated?.(data.data);
    } catch { /* ignore */ }
  };

  // ── Upload file from local PC ─────────────────────────────────────────────
  const handleFiles = async (files) => {
    const list = Array.from(files).filter(f => f.type.startsWith("image/"));
    if (list.length === 0) { toast.error("Please select image files only (PNG, JPG, WEBP)"); return; }

    setUploading(true);
    let success = 0;
    for (const file of list) {
      if (file.size > 10 * 1024 * 1024) { toast.error(`${file.name}: too large (max 10MB)`); continue; }
      const fd = new FormData();
      fd.append("image", file);
      fd.append("is_primary", images.length === 0 && success === 0 ? "true" : "false");
      try {
        await propertiesAPI.uploadImage(property.id, fd);
        success++;
      } catch (err) { toast.error(`${file.name}: ${getErrorMsg(err)}`); }
    }
    if (success > 0) { toast.success(`${success} image${success > 1 ? "s" : ""} uploaded`); }
    await reload();
    setUploading(false);
  };

  // ── Add image by URL ──────────────────────────────────────────────────────
  const handleAddUrl = async () => {
    const url = urlInput.trim();
    if (!url) { toast.error("Please enter an image URL"); return; }
    if (!url.startsWith("http")) { toast.error("URL must start with http:// or https://"); return; }

    setUploading(true);
    try {
      await propertiesAPI.addImageUrl(property.id, {
        image_url:  url,
        is_primary: images.length === 0,
      });
      toast.success("Image URL added");
      setUrlInput("");
      await reload();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setUploading(false); }
  };

  // ── Set primary ───────────────────────────────────────────────────────────
  const handleSetPrimary = async (imgId) => {
    try {
      await propertiesAPI.setPrimary(property.id, imgId);
      toast.success("Primary image updated");
      await reload();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  // ── Delete image ──────────────────────────────────────────────────────────
  const handleDelete = async (imgId) => {
    if (images.length <= 1) { toast.error("Cannot delete the only image"); return; }
    try {
      await propertiesAPI.deleteImage(property.id, imgId);
      toast.success("Image removed");
      await reload();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  // ── Drag & Drop ───────────────────────────────────────────────────────────
  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div>
            <h3 className="font-bold text-gray-900 text-lg">Manage Images</h3>
            <p className="text-xs text-gray-500 mt-0.5 truncate max-w-xs">{property.title}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">

          {/* Upload Mode Toggle */}
          <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
            <button onClick={() => setUrlMode(false)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
                !urlMode ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700"
              }`}>
              <Upload size={15} /> Upload from PC
            </button>
            <button onClick={() => setUrlMode(true)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${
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
                dragging
                  ? "border-primary-500 bg-primary-50"
                  : uploading
                    ? "border-gray-200 bg-gray-50 cursor-wait"
                    : "border-gray-300 hover:border-primary-400 hover:bg-primary-50"
              }`}
            >
              {uploading ? (
                <div className="flex flex-col items-center gap-2 text-gray-500">
                  <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
                  <p className="text-sm font-medium">Uploading...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center">
                    <Upload size={26} className="text-primary-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">Click or drag images here</p>
                    <p className="text-xs text-gray-400 mt-1">PNG, JPG, WEBP — Max 10MB each — Multiple files allowed</p>
                  </div>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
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
                <div className="flex-1 flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus-within:ring-2 focus-within:ring-primary-300 focus-within:border-primary-400">
                  <Link2 size={16} className="text-gray-400 flex-shrink-0" />
                  <input
                    className="flex-1 bg-transparent text-sm outline-none placeholder-gray-400"
                    placeholder="https://example.com/house-photo.jpg"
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
                <button
                  onClick={handleAddUrl}
                  disabled={uploading || !urlInput.trim()}
                  className="flex items-center gap-2 px-5 py-3 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 disabled:opacity-40 transition-colors flex-shrink-0"
                >
                  {uploading ? (
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Plus size={18} />
                  )}
                  Add
                </button>
              </div>

              {/* URL preview */}
              {urlInput && urlInput.startsWith("http") && (
                <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                  <p className="text-xs text-gray-400 px-3 py-1.5 border-b border-gray-100">Preview</p>
                  <img
                    src={urlInput}
                    alt="Preview"
                    className="w-full max-h-48 object-contain"
                    onError={e => { e.target.style.display = "none"; }}
                  />
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700 flex items-start gap-2">
                <AlertCircle size={13} className="flex-shrink-0 mt-0.5" />
                <span>
                  Paste any direct image URL from the internet.
                  Supported: <strong>Google Photos, Unsplash, Imgur, Cloudinary</strong>, or any direct .jpg/.png link.
                </span>
              </div>
            </div>
          )}

          {/* ── Current Images Grid ── */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                <Image size={16} className="text-primary-600" />
                Current Images
                <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-0.5 rounded-full">
                  {images.length}
                </span>
              </h4>
              {images.length === 0 && (
                <span className="text-xs text-gray-400">No images yet</span>
              )}
            </div>

            {images.length === 0 ? (
              <div className="py-8 text-center bg-gray-50 rounded-2xl text-gray-400">
                <Image size={36} className="mx-auto mb-2 opacity-20" />
                <p className="text-sm">No images added yet</p>
                <p className="text-xs mt-1">Upload from PC or add a URL above</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {images.map(img => (
                  <div key={img.id}
                    className={`relative rounded-2xl overflow-hidden border-2 group transition-all ${
                      img.is_primary
                        ? "border-primary-500 shadow-lg shadow-primary-100"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {/* Image */}
                    <div className="aspect-video bg-gray-100">
                      <img
                        src={buildImageUrl(img.image_url)}
                        alt={img.caption || "Property image"}
                        className="w-full h-full object-cover"
                        onError={e => {
                          e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=300&q=60";
                        }}
                      />
                    </div>

                    {/* Primary Badge */}
                    {img.is_primary && (
                      <div className="absolute top-2 left-2 bg-primary-600 text-white text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Star size={10} className="fill-white" /> Primary
                      </div>
                    )}

                    {/* Action Overlay */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-end justify-center pb-2 opacity-0 group-hover:opacity-100">
                      <div className="flex gap-1.5">
                        {!img.is_primary && (
                          <button
                            onClick={() => handleSetPrimary(img.id)}
                            className="flex items-center gap-1 bg-primary-600 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg hover:bg-primary-700 transition-colors"
                            title="Set as primary"
                          >
                            <Star size={11} /> Primary
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(img.id)}
                          className="flex items-center gap-1 bg-red-600 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg hover:bg-red-700 transition-colors"
                          title="Delete image"
                        >
                          <Trash2 size={11} /> Remove
                        </button>
                      </div>
                    </div>

                    {/* Primary indicator bar */}
                    {img.is_primary && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary-500" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 flex items-center justify-between bg-gray-50 rounded-b-2xl">
          <p className="text-xs text-gray-500">
            {images.length > 0 && (
              <span className="flex items-center gap-1">
                <CheckCircle size={12} className="text-green-500" />
                {images.length} image{images.length !== 1 ? "s" : ""} — hover to set primary or remove
              </span>
            )}
          </p>
          <button onClick={onClose}
            className="px-5 py-2 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 transition-colors">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
