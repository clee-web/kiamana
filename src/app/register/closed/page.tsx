import Link from "next/link";

export default function RegisterClosed() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-ink-50 px-4">
      <div className="card max-w-md w-full p-8 text-center">
        <h1 className="text-xl font-bold text-slate-900">Registration Closed</h1>
        <p className="text-slate-600 mt-3 text-sm">
          Online membership registration is currently closed. Please contact an authorized
          registration officer for assistance.
        </p>
        <Link href="/login" className="btn-secondary mt-6 inline-flex">Staff Login</Link>
      </div>
    </div>
  );
}
