const FIELD_LABEL_KEYS = {
  name: "profiles.fullName",
  email: "profiles.email",
  password: "auth.password",
  password_confirmation: "auth.passwordConfirmation",
  city_id: "profiles.city",
  category_id: "profiles.category",
  visa_type_id: "profiles.visaType",
  gender: "profiles.gender",
  occupation: "profiles.occupation",
  nik: "profiles.nik",
  birth_place: "profiles.birthPlace",
  birth_date: "profiles.birthDate",
  passport_number: "profiles.passportNumber",
  passport_issue_date: "profiles.passportIssueDate",
  passport_expiry_date: "profiles.passportExpiryDate",
  country: "profiles.country",
  address: "profiles.address",
  phone: "profiles.phone",
  institution: "profiles.institution",
  emergency_contact_name: "profiles.emergencyContactName",
  emergency_contact_phone: "profiles.emergencyContactPhone",
  emergency_contact_address: "profiles.emergencyContactAddress",
  visa_start_date: "profiles.visaStart",
  visa_end_date: "profiles.visaEnd",
  home_lat: "profiles.latitude",
  home_lng: "profiles.longitude",
  passport_document: "profiles.passportDocument",
  visa_document: "profiles.visaDocument",
  tags: "profiles.actions",
};

export function translateFieldMessage(field, rawMessage, t) {
  const message = String(rawMessage || "").trim();
  const lower = message.toLowerCase();
  const fieldLabel = FIELD_LABEL_KEYS[field] ? t(FIELD_LABEL_KEYS[field]) : field;

  if (lower.includes("data ini sudah terdaftar") || lower.includes("already registered")) {
    return t("validation.duplicateData");
  }
  if (field === "email" && lower.includes("already been taken")) {
    return t("validation.emailTaken");
  }
  if (field === "email" && (lower.includes("valid email") || lower.includes("must be an email"))) {
    return t("validation.emailInvalid");
  }
  if (field === "password" && lower.includes("at least 8")) {
    return t("validation.passwordMin");
  }
  if (field === "password" && lower.includes("confirmation")) {
    return t("validation.passwordMismatch");
  }
  if (field === "nik" && (lower.includes("format is invalid") || lower.includes("regex"))) {
    return t("validation.nikDigits");
  }
  if (field === "birth_date" && lower.includes("before today")) {
    return t("validation.birthDateBeforeToday");
  }
  if (field === "passport_expiry_date" && lower.includes("after")) {
    return t("validation.passportExpiryAfterIssue");
  }
  if (field === "visa_end_date" && lower.includes("after or equal")) {
    return t("validation.visaEndAfterStart");
  }
  if ((field === "home_lat" || field === "home_lng") && lower.includes("required when")) {
    return t("validation.coordinatesPaired");
  }
  if (field === "home_lat" && lower.includes("between")) {
    return t("validation.latRange");
  }
  if (field === "home_lng" && lower.includes("between")) {
    return t("validation.lngRange");
  }
  if ((field === "passport_document" || field === "visa_document") && lower.includes("file of type")) {
    return t("validation.fileType");
  }
  if ((field === "passport_document" || field === "visa_document") && lower.includes("5120")) {
    return t("validation.fileSize");
  }
  if (field.startsWith("tags") && lower.includes("array")) {
    return t("validation.tagsArray");
  }
  if (lower.includes("is required")) {
    return t("validation.required", { field: fieldLabel });
  }
  if (lower.includes("is invalid")) {
    return t("validation.invalidSelection", { field: fieldLabel });
  }
  return message;
}

export function extractFieldErrors(error, t) {
  const rawErrors = error?.response?.data?.errors;
  if (!rawErrors || typeof rawErrors !== "object") return {};

  const mapped = {};
  Object.entries(rawErrors).forEach(([key, messages]) => {
    const normalizedKey = key.startsWith("tags.") ? "tags" : key;
    const firstMsg = Array.isArray(messages) ? messages[0] : messages;
    if (firstMsg && !mapped[normalizedKey]) {
      mapped[normalizedKey] = translateFieldMessage(normalizedKey, firstMsg, t);
    }
  });
  return mapped;
}

export function translateBackendMessage(rawMessage, status, t, fallbackKey = "feedback.serverError") {
  const text = String(rawMessage || "").trim();
  const lower = text.toLowerCase();

  if (status === 429 || lower.includes("too many attempts")) {
    return t("validation.tooManyAttempts");
  }
  if (status === 403 || lower.includes("akses hanya")) {
    return t("feedback.forbidden");
  }
  if (status === 401) {
    if (lower.includes("email atau password salah")) {
      return t("validation.invalidCredentials");
    }
    return t("auth.sessionExpired");
  }
  if (status === 404) {
    if (lower.includes("berkas") || lower.includes("document")) {
      return t("validation.documentNotFound");
    }
    if (lower.includes("profil belum diisi")) {
      return t("validation.profileNotFound");
    }
  }

  return text || t(fallbackKey);
}

export function getRequestErrorSummary(error, t, fallbackKey = "feedback.serverError") {
  if (!error?.response) {
    return t("feedback.serverError");
  }

  const status = error.response.status;
  const fieldErrors = extractFieldErrors(error, t);
  const fieldMessages = Object.values(fieldErrors);
  if (fieldMessages.length > 0) {
    return fieldMessages.join(" ");
  }

  return translateBackendMessage(error.response?.data?.message, status, t, fallbackKey);
}

export async function extractBlobErrorMessage(error, t, fallbackKey = "profiles.downloadError") {
  if (!error?.response) {
    return t("feedback.serverError");
  }
  const status = error.response.status;
  const data = error.response.data;

  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      return translateBackendMessage(parsed?.message, status, t, fallbackKey);
    } catch {
      return translateBackendMessage("", status, t, fallbackKey);
    }
  }

  return translateBackendMessage(data?.message, status, t, fallbackKey);
}
