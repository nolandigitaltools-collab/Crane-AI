import Link from "next/link";

const artifactUrl = "https://github.com/nolandigitaltools-collab/Crane-AI/actions/runs/52075106252";

export default function DownloadPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:py-24">
      <div className="rounded-3xl border border-line bg-card p-7 shadow-sm sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[.2em] text-accent">CRESTED CRANE AI · ANDROID</p>
        <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">Take Crane AI with you.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">
          Get the Android test app and access Crested Crane AI from your phone.
        </p>
        <a href={artifactUrl} target="_blank" rel="noreferrer" className="btn mt-8 inline-flex bg-accent px-6 py-3 text-white hover:opacity-90">
          Download Android APK <span aria-hidden="true">↗</span>
        </a>
        <div className="mt-8 rounded-2xl border border-line bg-background p-5">
          <h2 className="font-semibold">How to install</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted">
            <li>Open the download page and find the <strong>crested-crane-ai-debug-apk</strong> artifact.</li>
            <li>Download the ZIP file, then open it in your phone's Files app and extract it.</li>
            <li>Tap <strong>app-debug.apk</strong> and follow Android's installation prompts.</li>
          </ol>
        </div>
        <p className="mt-5 text-sm text-muted">
          This is a debug/testing build, not a Play Store release. The current app needs an internet connection to load the live service. Android may ask you to allow installation from your browser or file manager.
        </p>
        <Link href="/" className="mt-8 inline-flex text-sm font-semibold text-accent hover:underline">← Back to home</Link>
      </div>
    </section>
  );
}
