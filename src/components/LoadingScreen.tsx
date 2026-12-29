"use client";

export function LoadingScreen({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <div
      id="campus-loading-screen"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0e171a] text-[#f4f1e9] transition-opacity duration-500"
      role="status"
      aria-live="polite"
    >
      <div className="relative flex h-16 w-16 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-2xl border border-[#c77a46]/35" />
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-[#16272c] font-mono text-sm font-semibold tracking-wider text-[#f4f1e9]">
          B3D
        </div>
      </div>
      <h1 className="mt-5 text-lg font-semibold tracking-tight">
        BUTEX 3D Digital Campus
      </h1>
      <p className="mt-1 font-mono text-[11px] tracking-wide text-[#f4f1e9]/60">
        Initializing Tejgaon geographic viewport &amp; Three.js layer…
      </p>
    </div>
  );
}
