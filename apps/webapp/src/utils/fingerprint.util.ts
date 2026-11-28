import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { useEffect, useState } from "react";

export const useDeviceFingerprint = () => {
  const [visitorId, setVisitorId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const getFingerprint = async () => {
      try {
        const cachedVisitorId = localStorage.getItem("visitorId");

        if (cachedVisitorId) {
          setVisitorId(cachedVisitorId);
          setLoading(false);
          return;
        }

        const fp = await FingerprintJS.load();
        const result = await fp.get();

        setVisitorId(result.visitorId);
        localStorage.setItem("visitorId", result.visitorId);
      } catch (error) {
        console.error("Error getting device fingerprint:", error);
      } finally {
        setLoading(false);
      }
    };

    getFingerprint();
  }, []);

  return { visitorId, loading };
};
