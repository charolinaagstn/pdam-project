import { useState, useRef } from "react";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, X } from "lucide-react";
import { uploadExcel } from "../services/api";

const ALLOWED_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
];
const ALLOWED_EXTENSIONS = [".xlsx", ".xls"];
const MAX_SIZE = 2 * 1024 * 1024; // 2MB

function validateFile(file) {
  if (!file) return "Silakan pilih file terlebih dahulu.";

  const ext = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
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
  const [message, setMessage] = useState(null); // { type: "success" | "error", text: string }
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
      const text = `Data berhasil diupload! (${parts.join(", ")})`;
      setMessage({ type: "success", text });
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
    <div
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm mb-6 opacity-0 animate-[masuk-pudar_0.5s_ease_forwards]"
      style={{ animationDelay: "0.1s" }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 border-b border-slate-200 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
            <Upload size={16} className="text-blue-600" />
          </div>
          <h2 className="font-judul text-[14.5px] font-bold text-slate-900">Upload Data Pelanggan</h2>
        </div>
        <span className="text-[11px] text-slate-400 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
          .xlsx / .xls • Maks 2MB
        </span>
      </div>

      {/* Body */}
      <div className="p-6">
        {/* Drop zone */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Pilih atau letakkan file Excel untuk diunggah"
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer ${
            dragOver
              ? "border-blue-400 bg-blue-50/50"
              : file
              ? "border-green-300 bg-green-50/30"
              : "border-slate-200 bg-slate-50/50 hover:border-blue-300 hover:bg-blue-50/30"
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
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <FileSpreadsheet size={24} className="text-green-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{file.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile();
                }}
                className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg transition-colors"
              >
                <X size={12} />
                Hapus file
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                <Upload size={24} className="text-slate-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-600">
                  Drag & drop file Excel di sini
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  atau <span className="text-blue-500 font-medium">klik untuk memilih file</span>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Message */}
        {message && (
          <div
            className={`flex items-start gap-2.5 mt-4 p-3.5 rounded-xl text-sm ${
              message.type === "success"
                ? "bg-green-50 border border-green-200 text-green-700"
                : "bg-red-50 border border-red-200 text-red-700"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
            ) : (
              <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Upload button */}
        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || uploading}
          className={`mt-4 w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
            !file || uploading
              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
              : "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md hover:shadow-lg hover:from-blue-700 hover:to-blue-600 active:scale-[0.98]"
          }`}
        >
          {uploading ? (
            <>
              <div className="w-4 h-4 rounded-full border-2 border-slate-300 border-t-slate-500 animate-spin" />
              Mengupload...
            </>
          ) : (
            <>
              <Upload size={16} />
              Upload Data
            </>
          )}
        </button>
      </div>
    </div>
  );
}
