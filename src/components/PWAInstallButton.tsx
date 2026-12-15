import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface PWAInstallButtonProps {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
}

export function PWAInstallButton({
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
}: PWAInstallButtonProps) {
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void onInstall();
        }}
        className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-slate-900 text-white dark:bg-[#f4f2ee] dark:text-[#080b14] hover:opacity-90 text-sm font-medium transition-opacity cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span>Install App on Device</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl border border-slate-900/12 dark:border-white/14 text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 text-sm font-medium transition-colors cursor-pointer"
        >
          <Smartphone className="w-4 h-4" />
          <span>Install on iPhone / iPad</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Install on iOS"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0f1422] border border-slate-900/10 dark:border-white/12 p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Add to Home Screen
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Launch from your home screen anytime—even with zero signal.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[44px] rounded-xl bg-slate-900 text-white dark:bg-[#f4f2ee] dark:text-[#080b14] text-sm font-medium cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
