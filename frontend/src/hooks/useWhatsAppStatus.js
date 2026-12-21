import { useCallback, useEffect, useRef, useState } from "react";
import { getWhatsAppStatus, reconnectWhatsApp } from "../services/api";

export function useWhatsAppStatus() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [reconnecting, setReconnecting] = useState(false);
  const activeRef = useRef(false);
  const statusRef = useRef(null);
  const requestRef = useRef(null);
  const timerRef = useRef(null);
  const reconnectingRef = useRef(false);

  const refreshStatus = useCallback(async () => {
    if (requestRef.current) return requestRef.current;

    const request = (async () => {
      try {
        const result = await getWhatsAppStatus();
        if (activeRef.current) {
          statusRef.current = result;
          setStatus(result);
          setError(null);
        }
        return result;
      } catch (err) {
        if (activeRef.current) {
          setError(err.message || "Gagal mengambil status koneksi WhatsApp.");
        }
        return null;
      }
    })();

    requestRef.current = request;
    try {
      return await request;
    } finally {
      if (requestRef.current === request) requestRef.current = null;
    }
  }, []);

  useEffect(() => {
    activeRef.current = true;
    let cancelled = false;

    const poll = async () => {
      await refreshStatus();
      if (!cancelled) {
        const interval = statusRef.current?.status === "ready" ? 5000 : 2500;
        timerRef.current = setTimeout(poll, interval);
      }
    };

    timerRef.current = setTimeout(poll, 0);
    return () => {
      cancelled = true;
      activeRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [refreshStatus]);

  const reconnect = useCallback(async () => {
    if (reconnectingRef.current) return null;

    reconnectingRef.current = true;
    if (activeRef.current) {
      setReconnecting(true);
      setError(null);
    }

    try {
      const result = await reconnectWhatsApp();
      if (activeRef.current) {
        statusRef.current = result;
        setStatus(result);
        setError(null);
      }
      return result;
    } catch (err) {
      if (activeRef.current) {
        setError(err.message || "Gagal menghubungkan ulang WhatsApp.");
      }
      return null;
    } finally {
      reconnectingRef.current = false;
      if (activeRef.current) setReconnecting(false);
    }
  }, []);

  return { status, error, reconnecting, refreshStatus, reconnect };
}
