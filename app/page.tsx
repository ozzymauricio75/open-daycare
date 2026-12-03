import { Suspense } from "react";

import { HomeShell } from "@/app/_components/home-shell";
import CurrentUserWrapper from "@/app/_components/current-user-wrapper";

export default function HomePage() {
  return (
    <Suspense fallback={<HomeShell />}>
      <CurrentUserWrapper />
    </Suspense>
  );
}
