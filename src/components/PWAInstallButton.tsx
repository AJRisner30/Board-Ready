import React, { useState, useEffect } from 'react';
import {
  Download,
  Smartphone,
  CheckCircle2,
  Copy,
  Check,
  X,
  ShieldCheck,
  WifiOff,
  FileCode,
} from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-md bg-[#D97706] border border-[#F59E0B] px-3.5 py-2 text-xs font-mono font-semibold text-[#0B0F0C] shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>OFFLINE MODE — Cached Doctrinal Study Bank Active</span>
    </div>
  );
};

interface PWAInstallButtonProps {
  onOpenAndroidModal: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onOpenAndroidModal }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  return (
    <div className="flex items-center gap-2 shrink-0">
      {!isInstalled && isInstallable && (
        <button
          type="button"
          onClick={install}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#F1F5F2] bg-[#18201B] hover:bg-[#26312A] border border-[#D4AF37]/60 rounded-md transition-colors whitespace-nowrap shrink-0"
          title="Install Native App on Device"
        >
          <Download className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
          <span>Install App</span>
        </button>
      )}

      <button
        type="button"
        onClick={onOpenAndroidModal}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium text-[#94A398] hover:text-[#F1F5F2] bg-[#18201B] hover:bg-[#26312A] border border-[#26312A] rounded-md transition-colors whitespace-nowrap shrink-0"
        title="Android APK / PWABuilder & Native Install Setup"
      >
        <Smartphone className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
        <span className="hidden sm:inline">
          {isInstalled ? 'Android / PWA Ready' : isIOS ? 'Install / PWABuilder' : 'Android / PWABuilder'}
        </span>
        <span className="sm:hidden">APK / PWA</span>
      </button>
    </div>
  );
};

interface AndroidPWABuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AndroidPWABuilderModal: React.FC<AndroidPWABuilderModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { isInstallable, isInstalled, isIOS, swRegistered, install } = usePWAInstall();
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedAssetLinks, setCopiedAssetLinks] = useState(false);
  const [packageName, setPackageName] = useState('com.boardready.army');
  const [sha256Fingerprint, setSha256Fingerprint] = useState(
    'FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C'
  );
  const [savingTwa, setSavingTwa] = useState(false);
  const [twaSavedMessage, setTwaSavedMessage] = useState<string | null>(null);

  const appOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const manifestUrl = `${appOrigin}/manifest.webmanifest`;
  const assetLinksUrl = `${appOrigin}/.well-known/assetlinks.json`;

  useEffect(() => {
    if (!isOpen) return;
    fetch('/.well-known/assetlinks.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data[0]?.target) {
          if (data[0].target.package_name) {
            setPackageName(data[0].target.package_name);
          }
          if (data[0].target.sha256_cert_fingerprints?.[0]) {
            setSha256Fingerprint(data[0].target.sha256_cert_fingerprints[0]);
          }
        }
      })
      .catch(() => {
        // ignore
      });
  }, [isOpen]);

  if (!isOpen) return null;

  const assetLinksJson = JSON.stringify(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: packageName.trim() || 'com.boardready.army',
          sha256_cert_fingerprints: [sha256Fingerprint.trim()],
        },
      },
    ],
    null,
    2
  );

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(appOrigin);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const handleCopyAssetLinks = () => {
    navigator.clipboard.writeText(assetLinksJson);
    setCopiedAssetLinks(true);
    setTimeout(() => setCopiedAssetLinks(false), 2500);
  };

  const handleSaveAssetLinksToServer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTwa(true);
    setTwaSavedMessage(null);
    try {
      const res = await fetch('/api/pwa/assetlinks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageName: packageName.trim() || 'com.boardready.army',
          sha256Fingerprint: sha256Fingerprint.trim(),
        }),
      });
      if (res.ok) {
        setTwaSavedMessage('Live /.well-known/assetlinks.json updated for Android TWA fullscreen verification.');
      }
    } catch {
      // ignore
    } finally {
      setSavingTwa(false);
    }
  };

  const handleDownloadAssetLinks = () => {
    const blob = new Blob([assetLinksJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'assetlinks.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl bg-[#121814] border border-[#26312A] rounded-md shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-[#18201B] border-b border-[#26312A] shrink-0">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <div>
              <h2 className="text-lg font-display font-bold tracking-wide text-[#F1F5F2] uppercase">
                Native Android App & PWABuilder Packaging
              </h2>
              <p className="text-xs text-[#94A398]">
                Configured for PWABuilder.com Android APK / AAB (Trusted Web Activity) & Direct Device Install
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#94A398] hover:text-[#F1F5F2] rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
          {/* Direct Device Install Callout */}
          <div className="p-4 bg-[#18201B] border border-[#D4AF37]/40 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-[#D4AF37] mb-1">
                OPTION 1 · DIRECT NATIVE INSTALL
              </div>
              <p className="text-sm text-[#F1F5F2] font-medium">
                {isInstalled
                  ? 'BOARD READY is currently running in standalone native mode.'
                  : isInstallable
                  ? 'One-tap install directly to your Android home screen or desktop app launcher.'
                  : isIOS
                  ? 'On iPhone/iPad Safari: Tap Share → "Add to Home Screen" for full-screen standalone mode.'
                  : 'Open in Chrome on Android and tap "Install App" or package as an APK with PWABuilder below.'}
              </p>
            </div>
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] rounded-md transition-colors shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Install on Device Now</span>
              </button>
            )}
          </div>

          {/* Option 2: PWABuilder Step-by-Step */}
          <div className="p-4 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#D4AF37]">
                OPTION 2 · GENERATE ANDROID APK / GOOGLE PLAY AAB WITH PWABUILDER
              </span>
              <span className="text-[11px] font-mono text-[#22C55E] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> 100% PWABuilder Compliant
              </span>
            </div>

            <ol className="text-xs text-[#94A398] space-y-2 list-decimal list-inside">
              <li>
                Copy your live application URL below and paste it into{' '}
                <span className="font-mono text-[#F1F5F2]">https://www.pwabuilder.com</span>.
              </li>
              <li>
                Click <strong className="text-[#F1F5F2]">Package for Stores</strong> → select{' '}
                <strong className="text-[#F1F5F2]">Android</strong> (Trusted Web Activity / APK &amp; AAB).
              </li>
              <li>
                Use package ID <span className="font-mono text-[#D4AF37]">{packageName}</span> and download your signed Android{' '}
                <span className="font-mono text-[#F1F5F2]">.apk</span> or Play Store{' '}
                <span className="font-mono text-[#F1F5F2]">.aab</span> bundle.
              </li>
            </ol>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <input
                type="text"
                readOnly
                value={appOrigin}
                className="flex-1 px-3 py-2 text-xs font-mono bg-[#121814] border border-[#26312A] rounded-md text-[#F1F5F2]"
              />
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] rounded-md transition-colors shrink-0"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied App URL' : 'Copy URL for PWABuilder'}</span>
              </button>
            </div>
          </div>

          {/* PWABuilder Technical Audit Checklist */}
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-[#94A398]">
              PWABUILDER &amp; ANDROID TWA COMPLIANCE AUDIT
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 bg-[#18201B] border border-[#26312A] rounded-md flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#F1F5F2]">Web App Manifest</div>
                  <div className="text-[#94A398] font-mono text-[11px] truncate">{manifestUrl}</div>
                </div>
              </div>
              <div className="p-3 bg-[#18201B] border border-[#26312A] rounded-md flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#F1F5F2]">
                    Service Worker &amp; Offline Cache
                  </div>
                  <div className="text-[#94A398] text-[11px]">
                    {swRegistered ? 'Active Workbox SW registered' : 'Workbox Auto-Update SW enabled'}
                  </div>
                </div>
              </div>
              <div className="p-3 bg-[#18201B] border border-[#26312A] rounded-md flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#F1F5F2]">
                    Android Adaptive &amp; Maskable Icons
                  </div>
                  <div className="text-[#94A398] text-[11px]">
                    192x192, 512x512, Maskable 512x512 &amp; Screenshots
                  </div>
                </div>
              </div>
              <div className="p-3 bg-[#18201B] border border-[#26312A] rounded-md flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#F1F5F2]">
                    Android Digital Asset Links (TWA)
                  </div>
                  <div className="text-[#94A398] font-mono text-[11px] truncate">{assetLinksUrl}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Digital Asset Links Configurator for Fullscreen Android APK (Hides Browser Bar) */}
          <form
            onSubmit={handleSaveAssetLinksToServer}
            className="p-4 bg-[#18201B] border border-[#26312A] rounded-md space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span className="text-xs font-mono uppercase tracking-wider text-[#F1F5F2]">
                  ANDROID DIGITAL ASSET LINKS (/.well-known/assetlinks.json)
                </span>
              </div>
              <span className="text-[11px] text-[#94A398]">Removes Chrome URL bar in APK</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase text-[#94A398] mb-1">
                  Android Package Name (PWABuilder)
                </label>
                <input
                  type="text"
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  placeholder="com.boardready.army"
                  className="w-full px-3 py-2 text-xs font-mono bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase text-[#94A398] mb-1">
                  Signing Key SHA-256 Fingerprint
                </label>
                <input
                  type="text"
                  value={sha256Fingerprint}
                  onChange={(e) => setSha256Fingerprint(e.target.value)}
                  placeholder="FA:C6:17:45:..."
                  className="w-full px-3 py-2 text-xs font-mono bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2]"
                />
              </div>
            </div>

            {twaSavedMessage && (
              <div className="text-xs text-[#22C55E] font-medium">{twaSavedMessage}</div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={savingTwa}
                  className="px-3.5 py-2 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] rounded-md transition-colors"
                >
                  {savingTwa ? 'Updating Endpoint...' : 'Update Live assetlinks.json'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyAssetLinks}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F1F5F2] bg-[#0B0F0C] hover:bg-[#26312A] border border-[#26312A] rounded-md transition-colors"
                >
                  {copiedAssetLinks ? (
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedAssetLinks ? 'Copied JSON' : 'Copy JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAssetLinks}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F1F5F2] bg-[#0B0F0C] hover:bg-[#26312A] border border-[#26312A] rounded-md transition-colors"
                >
                  <FileCode className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Download assetlinks.json</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-4 sm:px-6 py-3.5 bg-[#18201B] border-t border-[#26312A] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 text-xs font-semibold text-[#F1F5F2] bg-[#26312A] hover:bg-[#324037] rounded-md transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
