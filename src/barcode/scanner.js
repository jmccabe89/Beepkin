// Clean On-Device Barcode Scanner Adapter
// Web: navigator.mediaDevices.getUserMedia + BarcodeDetector (where supported)
// Capacitor hook: ready for @capgo/camera-preview on Android

export function isBarcodeDetectorSupported() {
  return typeof window !== 'undefined' && 'BarcodeDetector' in window;
}

export function isCapacitorNative() {
  return typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());
}

export class BarcodeScannerSession {
  constructor({ videoEl, onDetect, onError, onStatus, onTorchSupport }) {
    this.videoEl = videoEl;
    this.onDetect = onDetect;
    this.onError = onError;
    this.onStatus = onStatus;
    this.onTorchSupport = onTorchSupport;
    this.stream = null;
    this.track = null;
    this.torchOn = false;
    this.running = false;
    this.rafId = null;
    this.detector = null;
    this.startedAt = 0;
    this.lastDetectAt = 0;
    this.lastDetectCode = '';
  }

  async start() {
    if (this.running) return;

    // Capacitor Native Hook (Phase 4 wiring)
    if (isCapacitorNative()) {
      this.onStatus?.('Native camera hook ready (use manual entry in web preview).');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.onError?.('Camera API unavailable in this browser. Use manual barcode entry below.');
      return;
    }

    try {
      this.onStatus?.('Requesting on-device camera...');
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      this.track = this.stream.getVideoTracks()[0] || null;
      const caps = this.track?.getCapabilities?.() || {};
      if (caps.focusMode && Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) {
        this.track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
      }
      this.torchOn = false;
      this.onTorchSupport?.(Boolean(caps.torch));

      if (this.videoEl) {
        this.videoEl.srcObject = this.stream;
        await this.videoEl.play();
      }

      if (isBarcodeDetectorSupported()) {
        const desired = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];
        let formats = desired;
        if (typeof window.BarcodeDetector.getSupportedFormats === 'function') {
          try {
            const supported = await window.BarcodeDetector.getSupportedFormats();
            const filtered = desired.filter((f) => supported.includes(f));
            if (filtered.length > 0) formats = filtered;
          } catch {
            // Fall back to desired list
          }
        }
        this.detector = new window.BarcodeDetector({ formats });
        this.startedAt = performance.now();
        this.running = true;
        this.onStatus?.('Align barcode inside reticle (100% on-device).');
        this.scanLoop();
      } else {
        this.running = true;
        this.onStatus?.('Live camera active. Auto-detect unsupported in this browser — type digits below.');
      }
    } catch (err) {
      this.onTorchSupport?.(false);
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Camera permission denied. Type a barcode or pick a Sample item below.'
          : 'Could not start camera. Use manual barcode entry below.';
      this.onError?.(msg);
      this.stop();
    }
  }

  async setTorch(enabled) {
    if (!this.track) return false;
    try {
      const caps = this.track.getCapabilities?.() || {};
      if (!caps.torch) return false;
      this.torchOn = Boolean(enabled);
      await this.track.applyConstraints({ advanced: [{ torch: this.torchOn }] });
      return this.torchOn;
    } catch {
      return false;
    }
  }

  async scanLoop() {
    if (!this.running || !this.detector || !this.videoEl) return;
    try {
      if (this.videoEl.readyState >= 2) {
        const codes = await this.detector.detect(this.videoEl);
        if (codes && codes.length > 0 && codes[0].rawValue) {
          const code = codes[0].rawValue;
          const format = codes[0].format || 'unknown';
          const now = performance.now();
          if (code === this.lastDetectCode && now - this.lastDetectAt < 1200) {
            this.rafId = requestAnimationFrame(() => this.scanLoop());
            return;
          }
          this.lastDetectAt = now;
          this.lastDetectCode = code;
          const detectMs = Math.round(now - (this.startedAt || now));
          this.onStatus?.(`Detected! (${code})`);
          this.stop();
          this.onDetect?.({ code, format, detectMs });
          return;
        }
      }
    } catch {
      // Ignore single-frame detection errors
    }
    this.rafId = requestAnimationFrame(() => this.scanLoop());
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.torchOn) {
      this.setTorch(false).catch(() => {});
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.track = null;
    this.torchOn = false;
    this.onTorchSupport?.(false);
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
  }
}
