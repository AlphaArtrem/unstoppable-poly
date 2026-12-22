import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./AIPrompt.module.css";

type Props = {
  /** Card heading; also the source of the anchor id. */
  title: string;
  /** Assistants the prompt is written for, shown as a hint. */
  agents?: string;
  /** The prompt text (a raw-imported string). */
  children: ReactNode;
};

type CopyState = "idle" | "copied" | "failed";

/** Anchor id from a title: lowercase words joined by dashes. */
export function promptId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** A titled card with a copy-paste AI prompt and a Copy button. */
export default function AIPrompt({ title, agents, children }: Props) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const text = typeof children === "string" ? children.trim() : "";
  const id = promptId(title);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    let next: CopyState = "copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard API is missing (non-secure context) or denied: ask the reader to copy by hand.
      next = "failed";
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 3000);
  }

  return (
    <section className={styles.card} id={id} aria-labelledby={`${id}-title`}>
      <header className={styles.header}>
        <h4 className={styles.title} id={`${id}-title`}>
          <a href={`#${id}`} className={styles.anchor} aria-label={`Link to ${title}`}>
            {title}
          </a>
        </h4>
        <button type="button" className={styles.button} onClick={copy}>
          {state === "copied" ? "Copied" : "Copy prompt"}
        </button>
      </header>
      {agents ? <p className={styles.agents}>Works with: {agents}</p> : null}
      <pre className={styles.prompt}>{text}</pre>
      <p className={styles.status} role="status">
        {state === "copied" ? "Prompt copied to the clipboard." : null}
        {state === "failed" ? "Could not copy automatically. Select the prompt text and copy it." : null}
      </p>
    </section>
  );
}
