/**
 * CameraCapture — capture a photo with the device camera OR upload from file.
 *
 * Props:
 *   label        string   — e.g. "Front Side"
 *   hint         string   — helper text below label
 *   required     bool
 *   value        File|null — controlled value (the captured/uploaded File)
 *   preview      string|null — data-URL or object-URL of current image
 *   onChange     (file, previewUrl) => void
 *   onClear      () => void
 */
import { useState, useRef, useCallback } from "react";
import Webcam from "react-webcam";
import {
  Camera, Upload, RefreshCw, CheckCircle, X,
  FlipHorizontal, AlertCircle, ZoomIn
} from "lucide-react";

export default function CameraCapture({
  label = "ID Photo",
  hint  = "",
  required = false,
  value = null,
  preview = null,
  onChange,
  onClear,
}) {
  // "idle" | "camera" | "done"
  const [mode,         setMode]         = useState("idle");
  const [camError,     setCamError]     = useState("");
  const [facingMode,   setFacingMode]   = useState("environment"); // back camera default
  const [fullImg,      setFullImg]      = useState(null);
  const [capturing,    setCapturing]    = useState(false);

  const webcamRef = useRef(null);
  const fileRef   = useRef(null);

  // ── Open camera ─────────────────────────────────────────────────────────────
  const openCamera = () => {
    setCamError("");
    setMode("camera");
  };

  // ── Flip between front/back camera ─────────────────────────────────────────
  const flipCamera = () => {
    setFacingMode(f => f === "environment" ? "user" : "environment");
  };

  // ── Capture photo from webcam ───────────────────────────────────────────────
  const capturePhoto = useCallback(() => {
    if (!webcamRef.current) return;
    setCapturing(true);
    setTimeout(() => {
      const dataUrl = webcamRef.current?.getScreenshot({ width: 1280, height: 720 });
      if (!dataUrl) {
        setCamError("Could not capture. Try again.");
        setCapturing(false);
        return;
      }
      // Convert dataURL → File
      fetch(dataUrl)
        .then(r => r.blob())
        .then(blob => {
          const file = new File([blob], `id-capture-${Date.now()}.jpg`, { type: "image/jpeg" });
          onChange(file, dataUrl);
          setMode("done");
          setCapturing(false);
        });
    }, 120); // slight delay so shutter flash looks intentional
  }, [onChange]);

  // ── Handle file upload ──────────────────────────────────────────────────────
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setCamError("File too large — max 10 MB");
      return;
    }
    const allowed = ["jpg","jpeg","png","webp","pdf"];
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!allowed.includes(ext)) {
      setCamError("Allowed: JPG, PNG, WEBP, PDF");
      return;
    }
    setCamError("");
    const url = file.type.startsWith("image/") ? URL.createObjectURL(file) : "pdf";
    onChange(file, url);
    setMode("done");
  };

  // ── Clear ───────────────────────────────────────────────────────────────────
  const handleClear = () => {
    setMode("idle");
    setCamError("");
    if (fileRef.current) fileRef.current.value = "";
    onClear?.();
  };

  const videoConstraints = {
    width: 1280, height: 720,
    facingMode,
  };

  return (
    <div className="space-y-2">
      {/* ── Label ── */}
      <div className="flex items-center gap-1.5">
        <span className="text-sm font-bold text-gray-700">{label}</span>
        {required && <span className="text-red-500 text-sm">*</span>}
        {hint && <span className="text-xs text-gray-400 ml-1">— {hint}</span>}
      </div>

      {/* ══ IDLE: choose camera or upload ══ */}
      {mode === "idle" && (
        <div className="border-2 border-dashed border-gray-300 rounded-2xl overflow-hidden bg-gray-50">
          <div className="grid grid-cols-2 divide-x divide-dashed divide-gray-300">
            {/* Camera side */}
            <button type="button" onClick={openCamera}
              className="flex flex-col items-center justify-center gap-3 py-7 px-4 hover:bg-primary-50 hover:border-primary-300 transition-colors group">
              <div className="w-14 h-14 rounded-2xl bg-primary-100 group-hover:bg-primary-200 flex items-center justify-center transition-colors">
                <Camera size={26} className="text-primary-600" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-gray-800">Use Camera</p>
                <p className="text-xs text-gray-400 mt-0.5">Take photo with your device</p>
              </div>
            </button>

            {/* Upload side */}
            <button type="button" onClick={() => fileRef.current?.click()}
              className="flex flex-col items-center justify-center gap-3 py-7 px-4 hover:bg-blue-50 transition-colors group">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 group-hover:bg-blue-200 flex items-center justify-center transition-colors">
                <Upload size={26} className="text-blue-600" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-gray-800">Upload File</p>
                <p className="text-xs text-gray-400 mt-0.5">JPG, PNG, WEBP, PDF</p>
              </div>
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*,.pdf"
            className="hidden" onChange={handleFile} />
        </div>
      )}

      {/* ══ CAMERA MODE ══ */}
      {mode === "camera" && (
        <div className="rounded-2xl overflow-hidden border-2 border-primary-400 bg-black relative">
          {/* Webcam feed */}
          <Webcam
            ref={webcamRef}
            audio={false}
            screenshotFormat="image/jpeg"
            screenshotQuality={0.92}
            videoConstraints={videoConstraints}
            onUserMediaError={() => {
              setCamError("Camera not accessible. Please allow camera permission or use file upload.");
              setMode("idle");
            }}
            className="w-full max-h-64 object-cover"
          />

          {/* ID outline guide overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="border-4 border-white/70 rounded-xl w-[80%] h-[65%] shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
            <span className="absolute bottom-[18%] text-white/80 text-xs font-semibold tracking-wide">
              Align ID within the frame
            </span>
          </div>

          {/* Top bar: flip + close */}
          <div className="absolute top-2 right-2 flex gap-2">
            <button type="button" onClick={flipCamera}
              className="w-9 h-9 bg-black/50 hover:bg-black/70 rounded-xl flex items-center justify-center text-white transition-colors"
              title="Flip camera">
              <FlipHorizontal size={16} />
            </button>
            <button type="button" onClick={() => setMode("idle")}
              className="w-9 h-9 bg-black/50 hover:bg-red-600/80 rounded-xl flex items-center justify-center text-white transition-colors"
              title="Cancel">
              <X size={16} />
            </button>
          </div>

          {/* Capture button */}
          <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-4">
            {/* Upload fallback */}
            <button type="button" onClick={() => { setMode("idle"); fileRef.current?.click(); }}
              className="flex items-center gap-1 bg-black/50 text-white text-xs font-semibold px-3 py-2 rounded-xl hover:bg-black/70 transition-colors">
              <Upload size={13} /> File
            </button>

            {/* Shutter */}
            <button type="button" onClick={capturePhoto} disabled={capturing}
              className={`w-16 h-16 rounded-full border-4 border-white flex items-center justify-center shadow-xl transition-all ${
                capturing ? "bg-white/40 scale-95" : "bg-white hover:bg-primary-100 active:scale-95"
              }`}>
              {capturing
                ? <span className="w-6 h-6 border-2 border-primary-600/40 border-t-primary-600 rounded-full animate-spin" />
                : <div className="w-11 h-11 bg-primary-600 rounded-full" />
              }
            </button>

            {/* Flip */}
            <button type="button" onClick={flipCamera}
              className="flex items-center gap-1 bg-black/50 text-white text-xs font-semibold px-3 py-2 rounded-xl hover:bg-black/70 transition-colors">
              <FlipHorizontal size={13} /> Flip
            </button>
          </div>
        </div>
      )}

      {/* ══ DONE: show captured/uploaded preview ══ */}
      {mode === "done" && preview && (
        <div className="rounded-2xl overflow-hidden border-2 border-green-400 bg-green-50 relative group">
          {preview === "pdf" ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <div className="text-5xl">📄</div>
              <p className="text-sm font-bold text-green-700">
                <CheckCircle size={14} className="inline mr-1" />
                {value?.name}
              </p>
            </div>
          ) : (
            <>
              <img src={preview} alt={label}
                className="w-full max-h-48 object-contain bg-white cursor-zoom-in"
                onClick={() => setFullImg(preview)} />
              {/* zoom hint */}
              <button type="button" onClick={() => setFullImg(preview)}
                className="absolute top-2 right-10 bg-black/50 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                <ZoomIn size={13} />
              </button>
            </>
          )}

          {/* Success bar */}
          <div className="flex items-center justify-between px-3 py-2 bg-green-100 border-t border-green-200">
            <span className="text-xs font-bold text-green-700 flex items-center gap-1.5">
              <CheckCircle size={13} />
              {value?.name?.length > 28 ? value.name.slice(0,28)+"…" : value?.name || "Captured"}
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={openCamera}
                className="text-xs text-primary-600 font-semibold hover:underline flex items-center gap-1">
                <Camera size={11} /> Retake
              </button>
              <button type="button" onClick={() => fileRef.current?.click()}
                className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1">
                <Upload size={11} /> Replace
              </button>
              <button type="button" onClick={handleClear}
                className="text-xs text-red-500 font-semibold hover:underline flex items-center gap-1">
                <X size={11} /> Remove
              </button>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*,.pdf"
            className="hidden" onChange={handleFile} />
        </div>
      )}

      {/* Error */}
      {camError && (
        <p className="text-xs text-red-600 flex items-center gap-1.5">
          <AlertCircle size={12} className="flex-shrink-0" /> {camError}
        </p>
      )}

      {/* Full-screen zoom */}
      {fullImg && (
        <div className="fixed inset-0 bg-black/90 z-[70] flex items-center justify-center p-4"
          onClick={() => setFullImg(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white hover:bg-white/30 z-10">
            <X size={20} />
          </button>
          <img src={fullImg} alt="Full view"
            className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl"
            onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
