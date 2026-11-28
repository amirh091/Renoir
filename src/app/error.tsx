"use client";
import { APP_NAME } from "@/lib/brand";
import { RotateCcw } from "lucide-react";
import { BrandMark } from "@/components/ui";
export default function WorkspaceError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="recovery-screen">
      <section className="panel recovery-panel">
        <BrandMark size={42} />
        <span className="eyebrow">{APP_NAME} WORKSPACE</span>
        <h1>Reconnectons votre espace.</h1>
        <p>
          Le chargement n’a pas abouti. Vérifiez votre connexion, puis
          réessayez. Vos données déjà enregistrées sont conservées.
        </p>
        <button className="primary-btn" onClick={reset}>
          <RotateCcw size={15} />
          Réessayer
        </button>
      </section>
    </main>
  );
}
