import { Suspense } from "react";

import { RegisterClient } from "./_register-client";

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#FBF4EC] text-ink flex items-center justify-center p-40">
        <div className="animate-pulse">Cargando…</div>
      </div>
    }>
      <RegisterClient />
    </Suspense>
  );
}
