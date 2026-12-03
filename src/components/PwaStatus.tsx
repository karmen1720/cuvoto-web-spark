import { useEffect, useState } from "react";
import { Download, Wifi, WifiOff, X } from "lucide-react";

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));

const PwaStatus = () => {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem("cuvoto-pwa-dismissed") === "1");
  const [installed, setInstalled] = useState(isStandalone);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const dismissInstall = () => {
    localStorage.setItem("cuvoto-pwa-dismissed", "1");
    setDismissed(true);
  };

  return (
    <>
      {!online && (
        <div className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-2 bg-cuvoto-orange px-4 py-2 text-xs font-semibold text-cuvoto-navy shadow-lg">
          <WifiOff className="h-4 w-4" />
          Offline mode — local device controls remain available.
        </div>
      )}
      {online && !installed && installPrompt && !dismissed && (
        <div className="fixed bottom-20 left-4 right-4 z-[90] flex items-center gap-3 rounded-2xl border border-primary/30 bg-cuvoto-dark-card p-3 shadow-2xl sm:left-auto sm:right-6 sm:w-[360px]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Download className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">Install CUVOTO</p>
            <p className="text-xs text-muted-foreground">Open it quickly from your home screen, even offline.</p>
          </div>
          <button onClick={install} className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">Install</button>
          <button onClick={dismissInstall} aria-label="Dismiss install prompt" className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {online && !installed && !installPrompt && !dismissed && (
        <div className="sr-only" aria-live="polite"><Wifi /> CUVOTO is ready to install from your browser menu.</div>
      )}
    </>
  );
};

export default PwaStatus;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}
