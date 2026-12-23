"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import styles from "./sheet.module.css";
import { usePhone } from "./usePhone";

type Props = { open: boolean; title: string; onClose: () => void; children: ReactNode };

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]';

/**
 * Bottom sheet in the touch layout; layout-neutral (`display: contents`) on desktop, where the children stay
 * in the page. The children are mounted once either way, so a half-filled ticket survives closing the sheet.
 */
export function Sheet({ open, title, onClose, children }: Props) {
  const phone = usePhone();
  const modal = open && phone;
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!modal) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // The panel, not the first field: focusing an input would raise the on-screen keyboard at once.
    panelRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      // A <dialog> on top (order confirmation) handles its own Escape.
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [modal]);

  /** Keeps Tab inside the open sheet. */
  function trapTab(e: KeyboardEvent<HTMLDivElement>) {
    if (!modal || e.key !== "Tab" || document.querySelector("dialog[open]")) return;
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((el) => el.offsetParent !== null);
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) return;
    const at = document.activeElement;
    if (e.shiftKey && (at === first || at === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <div className={styles.host} data-open={open} onClick={(e) => { if (modal && e.target === e.currentTarget) onClose(); }}>
      <div
        ref={panelRef}
        className={styles.panel}
        role={modal ? "dialog" : undefined}
        aria-modal={modal || undefined}
        aria-label={modal ? title : undefined}
        tabIndex={modal ? -1 : undefined}
        onKeyDown={trapTab}
      >
        <div className={styles.head}>
          <strong className={styles.title}>{title}</strong>
          <button type="button" className={`btn ${styles.close}`} aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}
