"use client";
import { APP_NAME, BRAND_ICON } from "@/lib/brand";
import Image from "next/image";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function BrandMark({ size = 38 }: { size?: number }) {
  return (
    <Image
      unoptimized
      src={BRAND_ICON}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className="brand-mark"
      draggable={false}
    />
  );
}
export function Orb({ size = 44 }: { size?: number }) {
  return (
    <Image
      unoptimized
      src="/images/aether-orb.svg"
      alt=""
      width={size}
      height={size}
      className="orb-art"
      draggable={false}
    />
  );
}
export function Dot({ color = "mint" }: { color?: string }) {
  return <span className={`color-dot ${color}`} aria-hidden="true" />;
}
export function Modal({
  title,
  subtitle,
  children,
  onClose,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const id = useId();
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      const first = ref.current?.querySelector<HTMLElement>(
        "[data-autofocus], input:not([type=checkbox]), textarea, select",
      );
      (first ?? ref.current)?.focus();
    }, 50);
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
      }
      if (e.key === "Tab") {
        const els = ref.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href], select, textarea, [tabindex="0"]',
        );
        if (!els?.length) return;
        const first = els[0],
          last = els[els.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", handler);
      prev?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        ref={ref}
        className={`modal ${className}`}
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow modal-eyebrow">{APP_NAME} WORKSPACE</span>
            <h2 id={id}>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="icon-btn close-btn"
            aria-label="Fermer"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export type Mutate = (
  body: Record<string, unknown>,
  success?: string,
  undo?: Record<string, unknown>,
) => Promise<boolean>;
