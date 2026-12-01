import { useState } from "react";
import { useMutation } from "@tanstack/react-query";

import { uploadFile } from "../features/files/api/file.api.js";

/**
 * Shared image-upload control for any logoUrl/imageUrl-style field (tenant
 * logo, product image). `value` is whatever the field currently holds —
 * either an already-resolved, directly-browsable URL (the common case: the
 * backend resolves a stored fileId back to its public blob URL before this
 * form ever sees it, see FileStorageService.resolveUrl) or a legacy raw URL
 * from before this feature existed. Either way it's safe to use directly as
 * the initial preview.
 *
 * Seeded from `value` at mount only (matches this codebase's existing
 * seed-on-mount convention — e.g. TenantEditForm's seedContact — callers key
 * this component by record id so it remounts, not re-syncs, when the
 * underlying record changes), then switches to the freshly uploaded file's
 * own URL once one is picked. onChange is called with the new fileId, which
 * the caller stores in place of the old value — the backend accepts either
 * shape on write and resolves either shape on read, so nothing else needs to
 * change at the call site.
 */
export function ImageUploadField({ label, value, onChange, disabled = false }) {
  const [previewUrl, setPreviewUrl] = useState(value || "");
  const mutation = useMutation({
    mutationFn: uploadFile,
    onSuccess: (result) => {
      setPreviewUrl(result.url);
      onChange(result.fileId);
    },
  });

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file after a failed/changed upload
    if (!file) return;
    mutation.mutate(file);
  }

  return (
    <div className="image-upload-field">
      {label && <span className="fe-field__label">{label}</span>}
      {previewUrl && (
        <img className="image-upload-field__preview" src={previewUrl} alt={label ? `${label} preview` : "Preview"} />
      )}
      <input
        className="image-upload-field__input"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        disabled={disabled || mutation.isPending}
        onChange={handleFileChange}
      />
      {mutation.isPending && <small className="image-upload-field__status">Uploading…</small>}
      {mutation.isError && (
        <small className="fe-field-error">
          {mutation.error?.response?.data?.message || "Upload failed. Please try again."}
        </small>
      )}
    </div>
  );
}
