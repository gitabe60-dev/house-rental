/**
 * CameraCapture — capture a photo with the device camera OR upload from file.
 * Props:
 *   label    string   — e.g. "Front Side — photo & name"
 *   hint     string   — helper below label
 *   required bool
 *   value    File|null
 *   preview  string|null — dataURL or objectURL
 *   onChange (file, previewUrl) => void
 *   onClear  () => void
 */
import { useState, useRef, useCallback } from "react";
import Webcam from "react-webcam";
import {
  Camera, Upload, CheckCircle, X,
  FlipHorizontal, AlertCircle, ZoomIn,
  RefreshCw, Sun, Maximize2
} from "lucide-react";

export default function CameraCapture({ label="ID Photo", hint="", required=false, value=null, preview=null, onChange, onClear }) {
  // "idle" | "camera" | "done"
  const [mode,       setMode]       = useState("idle");
  const [camError,   setCamError]   = useState("");
  const [facing,     setFacing]     = useState("environment"); // back camera default
  const [capturing,  setCapturing]  = useState(false);
  const [flash,      setFlash]      = useState(false);        // white flash on capture
  const [fullImg,    setFullImg]    = useState(null);

  const webcamRef = useRef(null);
  const fileRef   = useRef(null);

  // ── Camera ───────────────────────────────────────────────────────────────
  const openCamera = () => { setCamError(""); setMode("camera"); };
  const flipCamera = () => setFacing(f => f === "environment" ? "user" : "environment");

  const capturePhoto = useCallback(() => {
    if (!webcamRef.current || capturing) return;
    setCapturing(true);
    // Flash effect
    setFlash(true);
    setTimeout(() => setFlash(false), 180);

    setTimeout(() => {
      const dataUrl = webcamRef.current?.getScreenshot({ width:1280, height:720 });
      if (!dataUrl) {
        setCamError("Could not capture. Try again.");
        setCapturing(false);
        return;
      }
      fetch(dataUrl)
        .then(r => r.blob())
        .then(blob => {
          const file = new File([blob], `id-${Date.now()}.jpg`, { type:"image/jpeg" });
          onChange(file, dataUrl);
          setMode("done");
        })
        .catch(() => setCamError("Capture failed. Try uploading a file instead."))
        .finally(() => setCapturing(false));
    }, 150);
  }, [capturing, onChange]);

  // ── File upload ───────────────────────────────────────────────────────────
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setCamError("File too large — max 10 MB"); return; }
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["jpg","jpeg","png","webp","pdf"].includes(ext)) {
      setCamError("Allowed formats: JPG, PNG, WEBP, PDF");
      return;
    }
    setCamError("");
    const url = file.type.startsWith("image/") ? URL.createObjectURL(file) : "pdf";
    onChange(file, url);
    setMode("done");
    // reset input so same file can be re-selected if user replaces
    e.target.value = "";
  };

  const handleClear = () => {
    setMode("idle");
    setCamError("");
    if (fileRef.current) fileRef.current.value = "";
    onClear?.();
  };

  const videoConstraints = { width:1280, height:720, facingMode: facing };

  // ════════════════════════════════════════════════════════
  return (
    <div className="space-y-2.5">

      {/* Label */}
      <div className="flex items-center gap-1.5">
        <span className="text-sm font-bold text-gray-700">{label}</span>
        {required && <span className="text-red-500">*</span>}
        {hint && <span className="text-xs text-gray-400 ml-1">— {hint}</span>}
      </div>

      {/* ══ IDLE ══ */}
      {mode === "idle" && (
        <div className="rounded-2xl border-2 border-dashed border-gray-300 overflow-hidden bg-gray-50">

          {/* Tips strip */}
          <div className="bg-amber-50 border-b border-amber-100 px-4 py-2.5 flex items-center gap-2">
            <Sun size={13} className="text-amber-500 flex-shrink-0" />
            <p className="text-xs text-amber-700 font-medium">
              Use good lighting · Place ID on a flat surface · Keep text clearly readable
            </p>
          </div>

          {/* Two action buttons */}
          <div className="grid grid-cols-2 divide-x divide-dashed divide-gray-300">

            {/* Camera */}
            <button type="button" onClick={openCamera}
              className="flex flex-col items-center justify-center gap-3 py-7 px-5 hover:bg-blue-50 transition-colors group">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 group-hover:bg-blue-200 flex items-center justify-center transition-colors shadow-sm">
                <Camera size={28} className="text-blue-600" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-gray-800">📸 Use Camera</p>
                <p className="text-xs text-gray-400 mt-0.5">Instant capture from your device</p>
                <div className="mt-2 flex flex-col gap-1 text-left">
                  {["Open camera","Align ID in frame","Tap shutter button"].map(t => (
                    <span key={t} className="text-[10px] text-blue-600 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />{t}
                    </span>
                  ))}
                </div>
              </div>
            </button>

            {/* Upload */}
            <button type="button" onClick={() => fileRef.current?.click()}
              className="flex flex-col items-center justify-center gap-3 py-7 px-5 hover:bg-green-50 transition-colors group">
              <div className="w-14 h-14 rounded-2xl bg-green-100 group-hover:bg-green-200 flex items-center justify-center transition-colors shadow-sm">
                <Upload size={28} className="text-green-600" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-gray-800">📂 Upload File</p>
                <p className="text-xs text-gray-400 mt-0.5">From your phone or computer</p>
                <div className="mt-2 flex flex-col gap-1 text-left">
                  {["Choose a photo file","JPG, PNG, WEBP, PDF","Max size: 10 MB"].map(t => (
                    <span key={t} className="text-[10px] text-green-600 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0" />{t}
                    </span>
                  ))}
                </div>
              </div>
            </button>
          </div>

          <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleFile} />
        </div>
      )}

      {/* ══ CAMERA MODE ══ */}
      {mode === "camera" && (
        <div className="rounded-2xl overflow-hidden border-2 border-blue-500 bg-black relative select-none">

          {/* Webcam */}
          <Webcam
            ref={webcamRef}
            audio={false}
            screenshotFormat="image/jpeg"
            screenshotQuality={0.93}
            videoConstraints={videoConstraints}
            onUserMediaError={() => {
              setCamError("Camera not accessible. Please allow camera permission in your browser, or use 'Upload File' instead.");
              setMode("idle");
            }}
            className="w-full max-h-72 object-cover"
          />

          {/* White flash overlay */}
          {flash && <div className="absolute inset-0 bg-white/60 pointer-events-none z-20" />}

          {/* ID frame overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
            {/* Dark surround */}
            <div className="absolute inset-0 bg-black/40" style={{
              WebkitMask: "radial-gradient(ellipse 78% 62% at 50% 46%, transparent 100%, black 100%)",
              mask: "radial-gradient(ellipse 78% 62% at 50% 46%, transparent 100%, black 100%)"
            }} />
            {/* White border rectangle */}
            <div className="relative border-4 border-white rounded-2xl"
              style={{ width:"78%", height:"62%", boxShadow:"0 0 0 2px rgba(255,255,255,0.3)" }}>
              {/* Corner accents */}
              {["top-0 left-0 border-t-4 border-l-4",
                "top-0 right-0 border-t-4 border-r-4",
                "bottom-0 left-0 border-b-4 border-l-4",
                "bottom-0 right-0 border-b-4 border-r-4"].map((cls, i) => (
                <div key={i} className={`absolute w-6 h-6 border-blue-400 ${cls} -m-1`} />
              ))}
            </div>
            <p className="absolute text-white text-xs font-bold tracking-wide mt-2"
              style={{ top:"calc(46% + 31% + 2px)" }}>
              Align your ID inside the frame
            </p>
          </div>

          {/* Top controls */}
          <div className="absolute top-2.5 left-0 right-0 flex items-center justify-between px-3 z-30">
            {/* Instructions */}
            <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1.5">
              <Maximize2 size={11} className="text-white/80" />
              <span className="text-white text-[11px] font-semibold">Fill the frame · Keep steady</span>
            </div>
            {/* Controls */}
            <div className="flex gap-2">
              <button type="button" onClick={flipCamera}
                className="w-9 h-9 bg-black/60 backdrop-blur-sm hover:bg-black/80 rounded-full flex items-center justify-center text-white transition-colors"
                title="Flip camera">
                <FlipHorizontal size={16} />
              </button>
              <button type="button" onClick={() => setMode("idle")}
                className="w-9 h-9 bg-black/60 backdrop-blur-sm hover:bg-red-600/90 rounded-full flex items-center justify-center text-white transition-colors"
                title="Cancel">
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Bottom controls */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-4 pt-6 pb-4 z-30">
            <div className="flex items-center justify-between">
              {/* Upload fallback */}
              <button type="button"
                onClick={() => { setMode("idle"); setTimeout(() => fileRef.current?.click(), 100); }}
                className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition-colors">
                <Upload size={13} /> Upload
              </button>

              {/* Shutter */}
              <button type="button" onClick={capturePhoto} disabled={capturing}
                className={`relative flex items-center justify-center transition-all active:scale-95 ${
                  capturing ? "scale-95 opacity-70" : "hover:scale-105"
                }`}
                title="Take photo">
                {/* Outer ring */}
                <div className="w-18 h-18 rounded-full border-4 border-white/80 flex items-center justify-center"
                  style={{ width:72, height:72 }}>
                  {/* Inner button */}
                  <div className={`rounded-full transition-all ${
                    capturing ? "w-14 h-14 bg-white/60" : "w-14 h-14 bg-white hover:bg-primary-50"
                  } flex items-center justify-center`}
                    style={{ width:56, height:56 }}>
                    {capturing
                      ? <span className="w-6 h-6 border-2 border-primary-500/40 border-t-primary-600 rounded-full animate-spin" />
                      : <Camera size={22} className="text-primary-700" />}
                  </div>
                </div>
              </button>

              {/* Flip */}
              <button type="button" onClick={flipCamera}
                className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition-colors">
                <FlipHorizontal size={13} /> Flip
              </button>
            </div>

            {/* Capture hint */}
            <p className="text-white/60 text-[11px] text-center mt-2.5 font-medium">
              Tap the shutter button when ID is clearly visible
            </p>
          </div>
        </div>
      )}

      {/* ══ DONE ══ */}
      {mode === "done" && preview && (
        <div className="rounded-2xl overflow-hidden border-2 border-green-400 bg-white shadow-sm">

          {/* Success header */}
          <div className="flex items-center gap-2.5 bg-green-50 border-b border-green-200 px-4 py-2.5">
            <CheckCircle size={16} className="text-green-600 flex-shrink-0" />
            <span className="text-sm font-bold text-green-800 flex-1 min-w-0 truncate">
              {value?.name?.length > 32 ? value.name.slice(0,32)+"…" : (value?.name || "Captured")}
            </span>
            <span className="text-xs bg-green-200 text-green-800 font-bold px-2 py-0.5 rounded-full flex-shrink-0">✓ Saved</span>
          </div>

          {/* Preview image */}
          {preview === "pdf" ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2 bg-gray-50">
              <div className="text-5xl">📄</div>
              <p className="text-sm font-bold text-gray-700">PDF Document uploaded</p>
              <p className="text-xs text-gray-400">{value?.name}</p>
            </div>
          ) : (
            <div className="relative group cursor-zoom-in bg-gray-100"
              onClick={() => setFullImg(preview)}>
              <img src={preview} alt={label}
                className="w-full max-h-52 object-contain p-2"
                onError={e => { e.target.style.display="none"; }} />
              {/* Hover zoom hint */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 text-white px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold">
                  <ZoomIn size={13} /> Tap to zoom
                </div>
              </div>
            </div>
          )}

          {/* Quality check prompt */}
          {preview !== "pdf" && (
            <div className="bg-blue-50 border-t border-blue-100 px-4 py-2.5">
              <p className="text-xs font-bold text-blue-800 mb-1.5 flex items-center gap-1.5">
                <CheckCircle size={11} className="text-blue-500" /> Quick check before continuing:
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  ["👁️", "Text readable?"],
                  ["🖼️", "No glare/shadow?"],
                  ["📐", "Fully in frame?"],
                ].map(([icon, q]) => (
                  <div key={q} className="bg-white rounded-lg px-2 py-1.5 text-center border border-blue-100">
                    <span className="text-sm">{icon}</span>
                    <p className="text-[10px] text-blue-700 font-semibold mt-0.5">{q}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-2 px-4 py-3 bg-white border-t border-gray-100">
            <button type="button" onClick={openCamera}
              className="flex items-center gap-1.5 text-xs text-blue-600 font-bold hover:bg-blue-50 px-3 py-2 rounded-xl transition-colors border border-blue-200">
              <Camera size={12} /> Retake
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 text-xs text-green-600 font-bold hover:bg-green-50 px-3 py-2 rounded-xl transition-colors border border-green-200">
              <Upload size={12} /> Replace
            </button>
            <button type="button" onClick={handleClear}
              className="flex items-center gap-1.5 text-xs text-red-500 font-bold hover:bg-red-50 px-3 py-2 rounded-xl transition-colors border border-red-200 ml-auto">
              <X size={12} /> Remove
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleFile} />
        </div>
      )}

      {/* Error */}
      {camError && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-xs text-red-700">
          <AlertCircle size={13} className="flex-shrink-0 mt-0.5 text-red-500" />
          <span>{camError}</span>
        </div>
      )}

      {/* Full-screen zoom overlay */}
      {fullImg && (
        <div className="fixed inset-0 bg-black/95 z-[70] flex items-center justify-center p-4"
          onClick={() => setFullImg(null)}>
          <button className="absolute top-4 right-4 w-11 h-11 bg-white/20 hover:bg-white/30 rounded-2xl flex items-center justify-center text-white z-10 transition-colors">
            <X size={20} />
          </button>
          <div className="text-center" onClick={e => e.stopPropagation()}>
            <img src={fullImg} alt="Full view"
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl" />
            <p className="text-white/50 text-xs mt-3">Tap outside or × to close</p>
          </div>
        </div>
      )}
    </div>
  );
}
