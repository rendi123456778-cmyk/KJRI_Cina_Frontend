import { getLocalTodayDate } from "./catalog.js";

const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function validateDocumentFile(file, t) {
  if (!file) return "";
  const ext = file.name?.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return t("validation.fileType");
  }
  if (file.size > MAX_FILE_BYTES) {
    return t("validation.fileSize");
  }
  return "";
}

export function validateProfileForm(
  form,
  {
    mode = "memberUpdate", // "register" | "adminCreate" | "adminEdit" | "memberUpdate"
    documents = {},
    agreed = true,
    t,
  },
) {
  const fieldErrors = {};
  const today = getLocalTodayDate();

  if (mode === "register" || mode === "adminCreate" || mode === "adminEdit") {
    if (!String(form.name || "").trim()) {
      fieldErrors.name = t("validation.required", { field: t("profiles.fullName") });
    }
    const email = String(form.email || "").trim();
    if (!email) {
      fieldErrors.email = t("validation.required", { field: t("profiles.email") });
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fieldErrors.email = t("validation.emailInvalid");
    }
  }

  if (mode === "register" || mode === "adminCreate") {
    const password = String(form.password || "");
    if (!password) {
      fieldErrors.password = t("validation.required", { field: t("auth.password") });
    } else if (password.length < 8) {
      fieldErrors.password = t("validation.passwordMin");
    }
  }

  if (mode === "register") {
    if (String(form.password_confirmation || "") !== String(form.password || "")) {
      fieldErrors.password_confirmation = t("validation.passwordMismatch");
    }
    if (!String(form.passport_number || "").trim()) {
      fieldErrors.passport_number = t("validation.required", { field: t("profiles.passportNumber") });
    }
    if (!String(form.gender || "").trim()) {
      fieldErrors.gender = t("validation.required", { field: t("profiles.gender") });
    }
    if (!String(form.phone || "").trim()) {
      fieldErrors.phone = t("validation.required", { field: t("profiles.phone") });
    }
    if (!String(form.occupation || "").trim()) {
      fieldErrors.occupation = t("validation.required", { field: t("profiles.occupation") });
    }
    if (!String(form.visa_type_id || "").trim()) {
      fieldErrors.visa_type_id = t("validation.required", { field: t("profiles.visaType") });
    }
    if (!String(form.visa_start_date || "").trim()) {
      fieldErrors.visa_start_date = t("validation.required", { field: t("profiles.visaStart") });
    }
    if (!String(form.visa_end_date || "").trim()) {
      fieldErrors.visa_end_date = t("validation.required", { field: t("profiles.visaEnd") });
    }
    if (!String(form.country || "").trim()) {
      fieldErrors.country = t("validation.required", { field: t("profiles.country") });
    }
    if (!String(form.address || "").trim()) {
      fieldErrors.address = t("validation.required", { field: t("profiles.address") });
    }
    if (!String(form.emergency_contact_name || "").trim()) {
      fieldErrors.emergency_contact_name = t("validation.required", { field: t("profiles.emergencyContactName") });
    }
    if (!String(form.emergency_contact_phone || "").trim()) {
      fieldErrors.emergency_contact_phone = t("validation.required", { field: t("profiles.emergencyContactPhone") });
    }
    if (!String(form.emergency_contact_address || "").trim()) {
      fieldErrors.emergency_contact_address = t("validation.required", { field: t("profiles.emergencyContactAddress") });
    }
    if (!agreed) {
      fieldErrors.agreement = t("auth.agreementRequired");
    }
  }

  if (!String(form.city_id || "").trim()) {
    fieldErrors.city_id = t("validation.required", { field: t("profiles.city") });
  }
  if (!String(form.category_id || "").trim()) {
    fieldErrors.category_id = t("validation.required", { field: t("profiles.category") });
  }

  const nik = String(form.nik || "").trim();
  if (nik && !/^[0-9]{16}$/.test(nik)) {
    fieldErrors.nik = t("validation.nikDigits");
  }

  if (form.birth_date && form.birth_date >= today) {
    fieldErrors.birth_date = t("validation.birthDateBeforeToday");
  }

  if (form.passport_issue_date && form.passport_expiry_date) {
    if (form.passport_expiry_date <= form.passport_issue_date) {
      fieldErrors.passport_expiry_date = t("validation.passportExpiryAfterIssue");
    }
  }

  if (form.visa_start_date && form.visa_end_date) {
    if (form.visa_end_date < form.visa_start_date) {
      fieldErrors.visa_end_date = t("validation.visaEndAfterStart");
    }
  }

  const hasLat = form.home_lat !== "" && form.home_lat != null;
  const hasLng = form.home_lng !== "" && form.home_lng != null;

  if (mode === "register") {
    if (!hasLat) {
      fieldErrors.home_lat = t("validation.required", { field: t("profiles.latitude") });
    }
    if (!hasLng) {
      fieldErrors.home_lng = t("validation.required", { field: t("profiles.longitude") });
    }
  } else if (hasLat !== hasLng) {
    if (!hasLat) fieldErrors.home_lat = t("validation.coordinatesPaired");
    if (!hasLng) fieldErrors.home_lng = t("validation.coordinatesPaired");
  }

  if (hasLat) {
    const lat = Number(form.home_lat);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      fieldErrors.home_lat = t("validation.latRange");
    }
  }
  if (hasLng) {
    const lng = Number(form.home_lng);
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      fieldErrors.home_lng = t("validation.lngRange");
    }
  }

  const passportErr = validateDocumentFile(documents.passport, t);
  if (passportErr) fieldErrors.passport_document = passportErr;

  const visaErr = validateDocumentFile(documents.visa, t);
  if (visaErr) fieldErrors.visa_document = visaErr;

  if (mode === "register") {
    if (!documents.passport && !fieldErrors.passport_document) {
      fieldErrors.passport_document = t("validation.required", { field: t("auth.passportDocument") });
    }
    if (!documents.visa && !fieldErrors.visa_document) {
      fieldErrors.visa_document = t("validation.required", { field: t("auth.visaDocument") });
    }
  }

  return {
    fieldErrors,
    hasErrors: Object.keys(fieldErrors).length > 0,
  };
}
