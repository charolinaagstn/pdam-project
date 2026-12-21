import { useState, useRef } from "react";
import { Upload, FileSpreadsheet, X, Loader2 } from "lucide-react";
import { uploadExcel } from "../services/api";
import MessageBar from "./ui/MessageBar";

const ALLOWED_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
];
const ALLOWED_EXTENSIONS = [".xlsx", ".xls"];
const MAX_SIZE = 2 * 1024 * 1024; // 2MB

function validateFile(file) {
  if (!file) return "Silakan pilih file terlebih dahulu.";

  const dotIdx = file.name.lastIndexOf(".");
  const ext = dotIdx >= 0 ? file.name.substring(dotIdx).toLowerCase() : "";
  if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_TYPES.includes(file.type)) {
    return "Format file tidak valid. Hanya file .xlsx dan .xls yang diperbolehkan.";
  }

  if (file.size > MAX_SIZE) {
    return `Ukuran file terlalu besar (${(file.size / 1024 / 1024).toFixed(1)}MB). Maksimal 2MB.`;
  }

  return null;
}

export default function UploadSection({ onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  function handleFileChange(selectedFile) {
    setMessage(null);
    if (!selectedFile) return;

    const error = validateFile(selectedFile);
    if (error) {
      setMessage({ type: "error", text: error });
      setFile(null);
      return;
    }

    setFile(selectedFile);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    handleFileChange(droppedFile);
  }

  function handleDragOver(e) {
    e.preventDefault();
    setDragOver(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    setDragOver(false);
  }

  async function handleUpload() {
    if (!file) {
      setMessage({ type: "error", text: "Silakan pilih file terlebih dahulu." });
      return;
    }

    const error = validateFile(file);
    if (error) {
      setMessage({ type: "error", text: error });
      return;
    }

    setUploading(true);
    setMessage(null);

    try {
      const result = await uploadExcel(file);
      const parts = [`${result.jumlah ?? 0} data baru ditambahkan`];
      if (result.diperbarui > 0) parts.push(`${result.diperbarui} diperbarui`);
      if (result.duplikat > 0) parts.push(`${result.duplikat} duplikat dilewati`);
      if (result.tidakValid > 0) parts.push(`${result.tidakValid} tidak valid`);
      if (result.perluPemeriksaan > 0) {
        parts.push(`${result.perluPemeriksaan} perlu pemeriksaan (HP/No SL kosong)`);
      }
      setMessage({ type: "success", text: `Data berhasil diupload! (${parts.join(", ")})` });
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.message || "Terjadi kesalahan saat mengupload file.",
      });
    } finally {
      setUploading(false);
    }
  }

  function removeFile() {
    setFile(null);
    setMessage(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <section className="f2-panel mb-5 overflow-hidden" aria-labelledby="upload-section-title">
      <div className="f2-panel-header">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#b8d2ec] bg-[#ebf3fa] text-[#0f5499]">
            <Upload size={14} aria-hidden="true" />
          </span>
          <div>
            <h2 id="upload-section-title" className="text-[14px] font-bold text-[#1b2028]">
              Import File Excel Pelanggan
            </h2>
          </div>
        </div>
        <span className="rounded-[4px] border border-[#dde1e7] bg-[#f7f8fa] px-2 py-0.5 font-mono text-[11px] font-medium text-[#525c6a]">
          .xlsx / .xls · Maks 2MB
        </span>
      </div>

      {/* Compact Horizontal Workbench Body */}
      <div className="p-4 sm:px-5 sm:py-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div
            role="button"
            tabIndex={0}
            aria-label="Pilih atau letakkan file Excel untuk diunggah"
            className={`flex flex-wrap items-center gap-3 rounded-[6px] border border-dashed px-4 py-3.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5499] ${
              dragOver
                ? "border-[#0f5499] bg-[#ebf3fa]"
                : file
                  ? "border-[#107c10] bg-[#edf7ef]/60"
                  : "border-[#8a94a6] bg-[#f7f8fa] hover:border-[#0f5499] hover:bg-[#ebf3fa]/40"
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
          >
            <input
              ref={inputRef}
              aria-label="File Excel pelanggan"
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files[0])}
            />

            {file ? (
              <>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#a7dfb2] bg-white text-[#0e6027]">
                  <FileSpreadsheet size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-[#1b2028]">{file.name}</p>
                  <p className="text-[11.5px] text-[#525c6a] tabular-nums">
                    {(file.size / 1024).toFixed(1)} KB · Siap diunggah
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile();
                  }}
                  className="f2-btn f2-btn-danger-outline f2-btn-sm shrink-0"
                >
                  <X size={13} aria-hidden="true" />
                  Hapus file
                </button>
              </>
            ) : (
              <>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#dde1e7] bg-white text-[#525c6a]">
                  <Upload size={17} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-[#1b2028]">
                    Seret &amp; lepas file Excel di sini, atau{" "}
                    <span className="text-[#0f5499] underline underline-offset-2">
                      pilih dari komputer
                    </span>
                  </p>
                  <p className="text-[11.5px] text-[#525c6a] mt-0.5">
                    Format kolom sesuai template daftar tunggakan unit. Ukuran maksimal 2 MB.
                  </p>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleUpload}
            disabled={!file || uploading}
            className={`f2-btn min-h-[42px] px-5 lg:min-w-[168px] ${
              !file || uploading ? "f2-btn-secondary" : "f2-btn-primary"
            }`}
          >
            {uploading ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                Mengupload...
              </>
            ) : (
              <>
                <Upload size={15} aria-hidden="true" />
                Upload Data
              </>
            )}
          </button>
        </div>

        {message && (
          <MessageBar
            tone={message.type === "success" ? "success" : "danger"}
            className="mt-3"
            onDismiss={() => setMessage(null)}
          >
            {message.text}
          </MessageBar>
        )}
      </div>
    </section>
  );
}
