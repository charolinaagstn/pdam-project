import { useState, useRef } from "react";
import { Upload, FileSpreadsheet, X, Loader2 } from "lucide-react";
import { uploadExcel } from "../services/api";
import MessageBar from "./ui/MessageBar";

const ALLOWED_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
];
const ALLOWED_EXTENSIONS = [".xlsx", ".xls"];
const MAX_SIZE = 2 * 1024 * 1024;

function validateFile(file) {
  if (!file) return "Silakan pilih file terlebih dahulu.";

  const dotIdx = file.name.lastIndexOf(".");
  const ext = dotIdx >= 0 ? file.name.substring(dotIdx).toLowerCase() : "";
  if (!ALLOWED_EXTENSIONS.includes(ext) && !ALLOWED_TYPES.includes(file.type)) {
    return "Format file tidak didukung. Gunakan file .xlsx atau .xls.";
  }

  if (file.size > MAX_SIZE) {
    return `Ukuran file terlalu besar (${(file.size / 1024 / 1024).toFixed(1)} MB). Maksimal 2 MB.`;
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
    handleFileChange(e.dataTransfer.files[0]);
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
        parts.push(`${result.perluPemeriksaan} perlu pemeriksaan (HP, No SL, bulan, atau total kosong)`);
      }
      setMessage({ type: "success", text: `Berhasil diunggah (${parts.join(", ")}).` });
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.message || "Gagal mengunggah file. Silakan coba lagi.",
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
    <section data-anim="card" className="pm-card p-5 sm:p-6" aria-labelledby="upload-section-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef2ff] text-[#4f46e5]">
            <Upload size={17} strokeWidth={1.85} aria-hidden="true" />
          </span>
          <div>
            <h2 id="upload-section-title" className="text-[15px] font-semibold text-[#111827]">
              Unggah File Excel
            </h2>
            <p className="text-[12.5px] text-[#64748b]">Format .xlsx atau .xls, maksimal 2 MB.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div
          role="button"
          tabIndex={0}
          aria-label="Pilih atau letakkan file Excel untuk diunggah"
          className={`flex flex-wrap items-center gap-3.5 rounded-2xl border-2 border-dashed px-5 py-4 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#4f46e5]/30 ${
            dragOver
              ? "border-[#4f46e5] bg-[#eef2ff]/70"
              : file
                ? "border-[#10b981] bg-[#ecfdf5]/60"
                : "border-[#d3d8e6] bg-[#f9fafc] hover:border-[#a5b4fc] hover:bg-[#eef2ff]/30"
          }`}
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragOver(false);
          }}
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
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#a7f3d0] text-[#047857]">
                <FileSpreadsheet size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-[#111827]">{file.name}</p>
                <p className="text-[12px] text-[#64748b] tabular-nums">
                  {(file.size / 1024).toFixed(1)} KB · Siap diunggah
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile();
                }}
                className="pm-btn pm-btn-danger-outline pm-btn-sm shrink-0"
              >
                <X size={13} aria-hidden="true" />
                Hapus
              </button>
            </>
          ) : (
            <>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#e6e9f2] text-[#64748b] shadow-xs">
                <Upload size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium text-[#111827]">
                  Seret file ke sini, atau{" "}
                  <span className="font-semibold text-[#4f46e5]">pilih dari komputer</span>
                </p>
                <p className="text-[12px] text-[#64748b] mt-0.5">
                  Pastikan kolom sesuai format daftar tunggakan unit.
                </p>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || uploading}
          className={`pm-btn min-h-[46px] px-6 lg:min-w-[164px] ${
            !file || uploading ? "pm-btn-secondary" : "pm-btn-primary"
          }`}
        >
          {uploading ? (
            <>
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              Mengunggah...
            </>
          ) : (
            <>
              <Upload size={15} aria-hidden="true" />
              Unggah Data
            </>
          )}
        </button>
      </div>

      {message && (
        <MessageBar
          tone={message.type === "success" ? "success" : "danger"}
          className="mt-4"
          onDismiss={() => setMessage(null)}
        >
          {message.text}
        </MessageBar>
      )}
    </section>
  );
}
