"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { apiClient, isUnauthorizedApiError } from "@/lib/api-client";

export default function SessionGuard() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (pathname?.includes("/login")) {
      return;
    }
    let mounted = true;
    (async () => {
      try {
        const res = await apiClient(`/api/session?_cb=${Date.now()}`);
        if (!mounted) return;
        if (!res.ok && !pathname?.includes("/login")) {
          router.replace("/login?session_expired=true");
        }
      } catch (err: any) {
        if (isUnauthorizedApiError(err) && !pathname?.includes("/login")) {
          router.replace("/login?session_expired=true");
        } else if (!isUnauthorizedApiError(err)) {
          console.error("Session check failed:", err);
        }
      }
    })();

    const handleUnauthorized = () => {
      if (!pathname?.includes("/login")) {
        router.replace("/login?session_expired=true");
      }
    };

    window.addEventListener("unauthorized_api_error", handleUnauthorized);

    return () => {
      mounted = false;
      window.removeEventListener("unauthorized_api_error", handleUnauthorized);
    };
  }, [pathname, router]);

  return null;
}
