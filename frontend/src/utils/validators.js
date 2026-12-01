// ============================================================
// Central Validation Library — House Rental Management System
// ============================================================
// All form validation rules live here so every form uses
// the same logic consistently.

// ── Name ─────────────────────────────────────────────────────
export const validateFullName = (v) => {
  if (!v || !v.trim()) return "Full name is required";
  if (v.trim().length < 2) return "Name must be at least 2 characters";
  if (v.trim().length > 150) return "Name must be less than 150 characters";
  if (!/^[a-zA-Z\u1200-\u137F\s'-]+$/.test(v.trim()))
    return "Name can only contain letters, spaces, hyphens and apostrophes (no numbers or symbols)";
  return null;
};

// ── Email ─────────────────────────────────────────────────────
export const validateEmail = (v) => {
  if (!v || !v.trim()) return "Email address is required";
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!re.test(v.trim())) return "Enter a valid email address (e.g. name@example.com)";
  return null;
};

// ── Password ──────────────────────────────────────────────────
// Must have: min 6 chars, at least 1 letter, at least 1 number
export const validatePassword = (v) => {
  if (!v) return "Password is required";
  if (v.length < 6) return "Password must be at least 6 characters";
  if (v.length > 128) return "Password is too long (max 128 characters)";
  if (!/[a-zA-Z]/.test(v)) return "Password must contain at least one letter";
  if (!/[0-9]/.test(v)) return "Password must contain at least one number";
  return null;
};

export const validateConfirmPassword = (password, confirm) => {
  if (!confirm) return "Please confirm your password";
  if (password !== confirm) return "Passwords do not match";
  return null;
};

// ── Ethiopian Phone ───────────────────────────────────────────
// Formats accepted:
//   +2519XXXXXXXX  (international)
//   09XXXXXXXX     (local)
//   9XXXXXXXX      (without leading 0)
// Ethiopian mobile prefixes: 91, 92, 93, 94, 95, 96, 97
export const validateEthiopianPhone = (v, required = false) => {
  if (!v || !v.trim()) return required ? "Phone number is required" : null;
  const cleaned = v.replace(/[\s\-()]/g, "");
  // Normalize to digits only
  const digits  = cleaned.replace(/^\+251/, "0").replace(/^251/, "0");
  if (!/^0\d{9}$/.test(digits) && !/^\d{9}$/.test(digits))
    return "Enter a valid Ethiopian phone number (e.g. +251912345678 or 0912345678)";
  // Check prefix
  const prefix = digits.startsWith("0") ? digits.slice(1, 3) : digits.slice(0, 2);
  const validPrefixes = ["91","92","93","94","95","96","97","11","12","13","14","15","46","47","57","58"];
  if (!validPrefixes.some(p => prefix.startsWith(p[0]) && prefix[1] === p[1]))
    return "Phone number prefix is not a valid Ethiopian mobile number";
  return null;
};

// ── Price (ETB) ───────────────────────────────────────────────
export const validatePrice = (v, label = "Price") => {
  if (v === "" || v === null || v === undefined) return `${label} is required`;
  const num = parseFloat(v);
  if (isNaN(num)) return `${label} must be a valid number`;
  if (num < 0)   return `${label} cannot be negative`;
  if (num === 0) return `${label} must be greater than 0`;
  if (num > 10000000) return `${label} seems too high (max 10,000,000 ETB)`;
  return null;
};

// ── Room Number ───────────────────────────────────────────────
export const validateRoomNumber = (v) => {
  if (!v || !v.trim()) return "Room number is required";
  if (v.trim().length > 10) return "Room number must be less than 10 characters";
  if (!/^[a-zA-Z0-9\-/]+$/.test(v.trim()))
    return "Room number can only contain letters, numbers, hyphens and slashes (e.g. 101, A-1, G/3)";
  return null;
};

// ── City/Region Name ──────────────────────────────────────────
export const validateCityName = (v, label = "City name") => {
  if (!v || !v.trim()) return `${label} is required`;
  if (v.trim().length < 2) return `${label} must be at least 2 characters`;
  if (v.trim().length > 100) return `${label} must be less than 100 characters`;
  if (!/^[a-zA-Z\u1200-\u137F\s'-]+$/.test(v.trim()))
    return `${label} can only contain letters and spaces`;
  return null;
};

// ── Address ───────────────────────────────────────────────────
export const validateAddress = (v) => {
  if (!v || !v.trim()) return "Address is required";
  if (v.trim().length < 5) return "Address must be at least 5 characters";
  if (v.trim().length > 300) return "Address is too long (max 300 characters)";
  return null;
};

// ── Title (property/room) ─────────────────────────────────────
export const validateTitle = (v, label = "Title") => {
  if (!v || !v.trim()) return `${label} is required`;
  if (v.trim().length < 3) return `${label} must be at least 3 characters`;
  if (v.trim().length > 200) return `${label} must be less than 200 characters`;
  return null;
};

// ── Date Validation ───────────────────────────────────────────
export const validateCheckInDate = (v) => {
  if (!v) return "Check-in date is required";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "Invalid date format";
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0,0,0,0);
  if (d < tomorrow) return "Check-in date must be from tomorrow onwards";
  return null;
};

export const validateCheckOutDate = (checkIn, checkOut) => {
  if (!checkOut) return "Check-out date is required";
  if (!checkIn)  return null;
  const inDate  = new Date(checkIn);
  const outDate = new Date(checkOut);
  if (isNaN(outDate.getTime())) return "Invalid date format";
  const diffDays = (outDate - inDate) / (1000 * 60 * 60 * 24);
  if (diffDays < 1)  return "Check-out must be after check-in date";
  if (diffDays < 30) return `Minimum rental period is 1 month (${diffDays} days selected, need at least 30)`;
  return null;
};

// ── Transaction ID ────────────────────────────────────────────
export const validateTransactionId = (v) => {
  if (!v || !v.trim()) return "Transaction ID / Reference number is required";
  if (v.trim().length < 4) return "Transaction ID seems too short (min 4 characters)";
  if (v.trim().length > 100) return "Transaction ID is too long";
  if (!/^[a-zA-Z0-9\-_/]+$/.test(v.trim()))
    return "Transaction ID can only contain letters, numbers, hyphens and underscores";
  return null;
};

// ── Generic Required ──────────────────────────────────────────
export const validateRequired = (v, label) => {
  if (!v || (typeof v === "string" && !v.trim()))
    return `${label} is required`;
  return null;
};

export const validatePositiveNumber = (v, label, min = 0) => {
  if (v === "" || v === null || v === undefined) return `${label} is required`;
  const num = parseFloat(v);
  if (isNaN(num)) return `${label} must be a number`;
  if (num < min)  return `${label} must be at least ${min}`;
  return null;
};

// ── Run multiple validators and return first error ────────────
export const validate = (...validators) => {
  for (const result of validators) {
    if (result) return result;
  }
  return null;
};

// ── Validate entire form object ───────────────────────────────
// Returns { field: errorMessage } object
export const validateForm = (rules) => {
  const errors = {};
  for (const [field, error] of Object.entries(rules)) {
    if (error) errors[field] = error;
  }
  return errors;
};

// ── Check if form has any errors ─────────────────────────────
export const hasErrors = (errors) => Object.keys(errors).length > 0;
