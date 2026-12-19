const crypto = require("crypto");

let warnedCompatibilityMode = false;
const jwksCache = new Map();

function decodeBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return Buffer.from(padded, "base64");
}

function parseJwtParts(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(decodeBase64Url(parts[0]).toString("utf8"));
    const payload = JSON.parse(decodeBase64Url(parts[1]).toString("utf8"));
    const signature = decodeBase64Url(parts[2]);
    return {
      header,
      payload,
      signature,
      signingInput: `${parts[0]}.${parts[1]}`,
    };
  } catch {
    return null;
  }
}

async function getJwkPublicKey(jwksUrl, kid) {
  const cacheKey = `${jwksUrl}:${kid || "default"}`;
  const cached = jwksCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.keyObject;
  }

  const res = await fetch(jwksUrl);
  if (!res.ok) {
    throw new Error(`Gagal mengambil JWKS (${res.status})`);
  }
  const body = await res.json();
  const keys = Array.isArray(body?.keys) ? body.keys : [];
  const match = (kid ? keys.find((k) => k.kid === kid) : keys[0]) || keys[0];
  if (!match) {
    throw new Error("Kunci publik JWKS tidak ditemukan.");
  }

  const keyObject = crypto.createPublicKey({ key: match, format: "jwk" });
  jwksCache.set(cacheKey, { keyObject, expiresAt: Date.now() + 5 * 60 * 1000 });
  return keyObject;
}

function extractRoleFromClaims(payload) {
  if (!payload || typeof payload !== "object") return null;
  if (payload.public_metadata && typeof payload.public_metadata.role === "string") {
    return payload.public_metadata.role;
  }
  if (payload.publicMetadata && typeof payload.publicMetadata.role === "string") {
    return payload.publicMetadata.role;
  }
  if (payload.metadata && typeof payload.metadata.role === "string") {
    return payload.metadata.role;
  }
  if (typeof payload.role === "string") {
    return payload.role;
  }
  return null;
}

function extractAdminIdentity(payload, fallbackHeader) {
  if (payload && typeof payload === "object") {
    return (
      payload.email ||
      payload.username ||
      payload.name ||
      payload.sub ||
      fallbackHeader ||
      "Admin"
    );
  }
  return fallbackHeader || "Admin";
}

function sanitizeHeaderIdentity(value) {
  if (!value || typeof value !== "string") return "";
  return value.replace(/[\r\n<>]/g, "").trim().slice(0, 120);
}

/**
 * Middleware proteksi endpoint Admin.
 * - Jika REQUIRE_ADMIN_AUTH=true atau CLERK_PEM_PUBLIC_KEY / CLERK_JWKS_URL diset,
 *   token Bearer JWT diverifikasi secara kriptografi (RS256) beserta klaim masa berlaku dan role admin.
 * - Jika konfigurasi kunci backend belum diset (lingkungan lokal tanpa backend/.env),
 *   tetap mengekstrak identitas admin dari token/header untuk audit log sambil mencatat peringatan sekali.
 */
async function adminAuth(req, res, next) {
  const strictMode =
    process.env.REQUIRE_ADMIN_AUTH === "true" ||
    Boolean(process.env.CLERK_PEM_PUBLIC_KEY) ||
    Boolean(process.env.CLERK_JWKS_URL);

  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerAdminName = sanitizeHeaderIdentity(req.headers["x-admin-user"]);
  const parsed = token ? parseJwtParts(token) : null;

  if (!strictMode) {
    if (!warnedCompatibilityMode && process.env.NODE_ENV !== "test") {
      warnedCompatibilityMode = true;
      console.warn(
        "[adminAuth] Berjalan pada mode kompatibilitas lokal karena CLERK_JWKS_URL / CLERK_PEM_PUBLIC_KEY / REQUIRE_ADMIN_AUTH belum diset di environment backend.",
      );
    }

    req.adminUser = {
      id: parsed?.payload?.sub || null,
      identity: extractAdminIdentity(parsed?.payload, headerAdminName || "Admin"),
      role: extractRoleFromClaims(parsed?.payload) || "admin",
      verified: false,
    };
    return next();
  }

  if (!token || !parsed) {
    return res.status(401).json({
      success: false,
      error: "Akses ditolak. Token autentikasi admin tidak tersedia atau tidak valid.",
    });
  }

  try {
    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.payload.exp && parsed.payload.exp < nowSec) {
      return res.status(401).json({
        success: false,
        error: "Sesi autentikasi telah berakhir. Silakan masuk ulang.",
      });
    }
    if (parsed.payload.nbf && parsed.payload.nbf > nowSec + 30) {
      return res.status(401).json({
        success: false,
        error: "Token autentikasi belum berlaku.",
      });
    }

    let verified = false;
    if (process.env.CLERK_PEM_PUBLIC_KEY) {
      const pem = process.env.CLERK_PEM_PUBLIC_KEY.replace(/\\n/g, "\n");
      verified = crypto.verify(
        "RSA-SHA256",
        Buffer.from(parsed.signingInput),
        pem,
        parsed.signature,
      );
    } else if (process.env.CLERK_JWKS_URL) {
      const keyObj = await getJwkPublicKey(process.env.CLERK_JWKS_URL, parsed.header.kid);
      verified = crypto.verify(
        "RSA-SHA256",
        Buffer.from(parsed.signingInput),
        keyObj,
        parsed.signature,
      );
    } else {
      return res.status(500).json({
        success: false,
        error: "Konfigurasi verifikasi JWT backend (CLERK_JWKS_URL atau CLERK_PEM_PUBLIC_KEY) belum diatur.",
      });
    }

    if (!verified) {
      return res.status(401).json({
        success: false,
        error: "Tanda tangan token autentikasi tidak valid.",
      });
    }

    const role = extractRoleFromClaims(parsed.payload);
    if (role !== "admin") {
      return res.status(403).json({
        success: false,
        error: "Akses ditolak. Endpoint ini hanya dapat diakses oleh Admin.",
      });
    }

    req.adminUser = {
      id: parsed.payload.sub || null,
      identity: extractAdminIdentity(parsed.payload, headerAdminName),
      role,
      verified: true,
    };
    return next();
  } catch (err) {
    console.error("[adminAuth] Gagal verifikasi token:", err.message);
    return res.status(401).json({
      success: false,
      error: "Gagal memverifikasi token autentikasi.",
    });
  }
}

module.exports = adminAuth;
module.exports.parseJwtParts = parseJwtParts;
module.exports.extractRoleFromClaims = extractRoleFromClaims;
