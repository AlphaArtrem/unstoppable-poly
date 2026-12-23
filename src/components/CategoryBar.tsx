"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";
import { browseHref, parseBrowseState } from "./browse/helpers";
import styles from "./category-bar.module.css";

/**
 * The website's top strip: Trending / New / Ending soon, then the topic categories. Lives under the
 * header on every page and links into Browse (`/?tag=`), so a category is one click from anywhere.
 */
export function CategoryBar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const state = parseBrowseState(params);
  const onBrowse = pathname === "/" && state.q === null;
  const activeCat = onBrowse ? (state.cat ?? state.tag) : null;
  const sortItems = [
    { label: "Trending", href: "/", on: onBrowse && !activeCat && state.sort === "trending" },
    { label: "New", href: "/?sort=new", on: onBrowse && !activeCat && state.sort === "new" },
    { label: "Ending soon", href: "/?sort=ending", on: onBrowse && !activeCat && state.sort === "ending" },
  ];
  return (
    <nav className={styles.bar} data-browse={pathname === "/"} aria-label="Categories">
      <ul>
        {sortItems.map((i) => (
          <li key={i.label}>
            <Link href={i.href} aria-current={i.on ? "page" : undefined}>{i.label}</Link>
          </li>
        ))}
        <li className={styles.sep} aria-hidden="true" />
        {CATEGORIES.map((c) => (
          <li key={c.slug}>
            <Link
              href={browseHref({ ...state, q: null, tag: c.slug, cat: null, sort: state.sort === "ending" || state.sort === "new" ? state.sort : "trending" })}
              aria-current={activeCat === c.slug ? "page" : undefined}
            >
              {c.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
