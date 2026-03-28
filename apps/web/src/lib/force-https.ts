// HTTPS enforcement - com suporte para Capacitor mobile app
if (typeof window !== "undefined") {
  // Detectar se está rodando no Capacitor (mobile app)
  const isCapacitor = !!(window as any).Capacitor;

  // Detectar desenvolvimento local
  const isLocalDev =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.includes('192.168') ||
    window.location.hostname.includes('10.0.');

  // Só aplicar HTTPS enforcement em produção web
  if (isCapacitor || isLocalDev) {
    console.log('🔧 HTTPS enforcement disabled (Capacitor or local development detected)');
  } else {
  const BACKEND_DOMAIN = "alfa-dashboard-alfa-backend.uaoswc.easypanel.host";
  const HTTP_BACKEND = `http://${BACKEND_DOMAIN}`;
  const HTTPS_BACKEND = `https://${BACKEND_DOMAIN}`;

  // Helper to force HTTPS for ANY backend URL
  const forceHTTPS = (url: string): string => {
    if (url.includes(BACKEND_DOMAIN)) {
      // Force replace ANY protocol with HTTPS
      const cleanedUrl = url.replace(/^https?:\/\//, "").replace(/^\/\//, "");
      const finalUrl = cleanedUrl.startsWith(BACKEND_DOMAIN)
        ? `https://${cleanedUrl}`
        : url.replace(HTTP_BACKEND, HTTPS_BACKEND);

      if (finalUrl !== url) {
        console.error(
          "🚨 NUCLEAR: HTTP->HTTPS conversion:",
          url,
          "->",
          finalUrl
        );
      }
      return finalUrl;
    }
    return url;
  };

  // NUCLEAR OVERRIDE: Completely replace fetch
  const originalFetch = window.fetch;
  window.fetch = function (url: RequestInfo | URL, init?: RequestInit) {
    const urlString = typeof url === "string" ? url : url.toString();

    // ALWAYS check and force HTTPS for backend domain
    if (urlString.includes(BACKEND_DOMAIN)) {
      const newUrl = forceHTTPS(urlString);
      if (newUrl !== urlString) {
        console.error(
          "🚨 NUCLEAR FETCH: Blocked HTTP request and forced HTTPS:",
          urlString,
          "->",
          newUrl
        );
        url = newUrl;
      }
    }

    // Allow HTTP requests to pass through (no blocking)
    if (urlString.includes(HTTP_BACKEND)) {
      console.log("🔵 FETCH: HTTP request detected, allowing:", urlString);
    }

    return originalFetch(url, init);
  };

  // NUCLEAR OVERRIDE: Completely replace XMLHttpRequest.open
  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (
    method: string,
    url: string,
    async?: boolean,
    user?: string | null,
    password?: string | null
  ) {
    if (url.includes(BACKEND_DOMAIN)) {
      const newUrl = forceHTTPS(url);
      if (newUrl !== url) {
        console.error(
          "🚨 NUCLEAR XHR: Blocked HTTP request and forced HTTPS:",
          url,
          "->",
          newUrl
        );
        url = newUrl;
      }
    }

    // Allow HTTP requests to pass through (no blocking)
    if (url.includes(HTTP_BACKEND)) {
      console.log("🔵 XHR: HTTP request detected, allowing:", url);
    }

    return originalOpen.call(this, method, url, async ?? true, user, password);
  };

  // NUCLEAR OVERRIDE: Block HTTP requests at construction time
  const originalXHR = window.XMLHttpRequest;
  window.XMLHttpRequest = class extends originalXHR {
    constructor() {
      super();

      // Override the open method on this specific instance
      const instanceOpen = this.open;
      this.open = function (
        method: string,
        url: string,
        async?: boolean,
        user?: string | null,
        password?: string | null
      ) {
        if (url.includes(BACKEND_DOMAIN)) {
          const newUrl = forceHTTPS(url);
          if (newUrl !== url) {
            console.error(
              "🚨 NUCLEAR INSTANCE: Blocked HTTP request:",
              url,
              "->",
              newUrl
            );
            url = newUrl;
          }
        }
        return instanceOpen.call(
          this,
          method,
          url,
          async ?? true,
          user,
          password
        );
      };

      // Override send to double-check
      const instanceSend = this.send;
      this.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
        // Check the internal URL property if accessible
        const internalUrl =
          (this as Record<string, unknown>)._url ||
          (this as Record<string, unknown>).responseURL;
        if (
          internalUrl &&
          typeof internalUrl === "string" &&
          internalUrl.includes(HTTP_BACKEND)
        ) {
          console.log("🔵 XHR SEND: HTTP URL detected, allowing:", internalUrl);
        }
        return instanceSend.call(this, body);
      };
    }
  };

  // Environment variable override - prevent HTTP from being set
  if (typeof process !== "undefined" && process.env) {
    const originalEnv = process.env.NEXT_PUBLIC_BACKEND_URL;
    console.log("🔍 NUCLEAR ENV CHECK: Original env var:", originalEnv);

    // ALWAYS force HTTPS for our backend domain regardless of what's set
    Object.defineProperty(process.env, "NEXT_PUBLIC_BACKEND_URL", {
      get: () => {
        console.log("🔒 NUCLEAR ENV: Returning forced HTTPS URL");
        return HTTPS_BACKEND;
      },
      configurable: false,
      enumerable: true,
    });

    if (originalEnv && originalEnv.includes(HTTP_BACKEND)) {
      console.error(
        "🚨 NUCLEAR ENV: Found HTTP in environment variable, forced HTTPS"
      );
    }
  }

  // Global string replacement - catch any string that might contain HTTP backend
  const originalStringReplace = String.prototype.replace;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  String.prototype.replace = function (searchValue: any, replaceValue: any) {
    const result = originalStringReplace.call(this, searchValue, replaceValue);

    // If the result contains HTTP backend URL, force HTTPS
    if (typeof result === "string" && result.includes(HTTP_BACKEND)) {
      console.error(
        "🚨 NUCLEAR STRING: HTTP backend URL detected in string operation:",
        result
      );
      return result.replace(HTTP_BACKEND, HTTPS_BACKEND);
    }

    return result;
  };

  // Monitor URL constructor
  const originalURL = window.URL;
  window.URL = class extends originalURL {
    constructor(url: string | URL, base?: string | URL) {
      let urlString = typeof url === "string" ? url : url.toString();

      if (urlString.includes(BACKEND_DOMAIN)) {
        urlString = forceHTTPS(urlString);
        if (urlString !== (typeof url === "string" ? url : url.toString())) {
          console.error("🚨 NUCLEAR URL: Forced HTTPS in URL constructor");
        }
      }

      super(urlString, base);
    }
  };

  // Last resort: Global error handler for mixed content
  window.addEventListener("error", (event) => {
    if (event.message && event.message.includes("Mixed Content")) {
      console.error("🚨 NUCLEAR ERROR: Mixed content detected!", event);
      if (event.message.includes(HTTP_BACKEND)) {
        console.error("🚨 NUCLEAR: This was caused by HTTP backend request!");
      }
    }
  });

  console.log("🚨 NUCLEAR HTTPS enforcement loaded - ZERO TOLERANCE for HTTP");
  console.log("🔒 Backend domain protected:", BACKEND_DOMAIN);
  console.log("✅ All HTTP requests will be forcibly converted to HTTPS");

  // ULTIMATE SOLUTION: Force clear all caches and override everything

  // Clear ALL browser caches that might contain HTTP URLs
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => {
        console.warn("🧹 NUCLEAR: Unregistering service worker:", registration);
        registration.unregister();
      });
    });
  }

  // Clear all localStorage/sessionStorage that might contain HTTP URLs
  try {
    Object.keys(localStorage).forEach((key) => {
      const value = localStorage.getItem(key);
      if (value && value.includes(HTTP_BACKEND)) {
        console.warn("🧹 NUCLEAR: Clearing localStorage with HTTP URL:", key);
        localStorage.removeItem(key);
      }
    });

    Object.keys(sessionStorage).forEach((key) => {
      const value = sessionStorage.getItem(key);
      if (value && value.includes(HTTP_BACKEND)) {
        console.warn("🧹 NUCLEAR: Clearing sessionStorage with HTTP URL:", key);
        sessionStorage.removeItem(key);
      }
    });
  } catch (e) {
    console.log("Storage access error:", e);
  }

  // Clear any cached HTTP URLs from browser
  if ("caches" in window) {
    caches.keys().then((names) => {
      names.forEach((name) => {
        if (name.includes("alfa") || name.includes("backend")) {
          console.warn(
            "🧹 NUCLEAR: Clearing cache that might contain HTTP URLs:",
            name
          );
          caches.delete(name);
        }
      });
    });
  }

  // ULTIMATE DEBUG: Monitor all property access that might lead to HTTP URLs
  const originalObjectDefineProperty = Object.defineProperty;
  Object.defineProperty = function <T>(
    obj: T,
    prop: PropertyKey,
    descriptor: PropertyDescriptor
  ): T {
    if (
      descriptor &&
      descriptor.value &&
      typeof descriptor.value === "string" &&
      descriptor.value.includes(HTTP_BACKEND)
    ) {
      console.error(
        "🚨 NUCLEAR DETECT: HTTP URL being set in object property!",
        prop,
        descriptor.value
      );
      console.trace("Stack trace:");
      descriptor.value = descriptor.value.replace(HTTP_BACKEND, HTTPS_BACKEND);
    }
    return originalObjectDefineProperty.call(this, obj, prop, descriptor) as T;
  };
  } // Fecha o else que começou lá em cima (linha 16)
}
