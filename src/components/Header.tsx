import Link from "next/link";
import { APP_NAME } from "@/lib/brand";
import { BrandMark } from "./BrandMark";
import { AlertsNavLink } from "./alerts/AlertsNavLink";
import { AutomationNavLink } from "./automation/AutomationNavLink";
import { HeaderAccount } from "./HeaderAccount";
import { NavIcon } from "./NavIcon";
import { NavLink } from "./NavLink";
import { ConnectWallet } from "./wallet/ConnectWallet";
import { SearchBar } from "./SearchBar";
import { HelpButton } from "./shortcuts/HelpButton";
import { SearchHint } from "./shortcuts/SearchHint";
import styles from "./header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        <BrandMark size={26} />
        <span>{APP_NAME}</span>
      </Link>
      <nav className={styles.nav} aria-label="Primary">
        <NavLink href="/" icon={<NavIcon name="markets" />} alsoActiveUnder={["/market"]}>Markets</NavLink>
        <NavLink href="/portfolio" icon={<NavIcon name="portfolio" />}>Portfolio</NavLink>
        <NavLink href="/leaderboard" icon={<NavIcon name="leaderboard" />} alsoActiveUnder={["/profile"]}>Leaderboard</NavLink>
        <AlertsNavLink />
        <AutomationNavLink />
      </nav>
      <div className={styles.search} data-slot="search">
        <svg className={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <div className={styles.searchBox}>
          <SearchBar />
        </div>
        <SearchHint />
      </div>
      <div className={styles.right}>
        <HelpButton />
        <HeaderAccount />
        <ConnectWallet />
      </div>
    </header>
  );
}
