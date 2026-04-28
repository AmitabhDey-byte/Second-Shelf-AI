import Link from "next/link";

type SiteHeaderProps = {
  current?: "home" | "dashboard" | "marketplace" | "impact";
};

function navClass(isActive: boolean) {
  return isActive ? "navLink navLinkActive" : "navLink";
}

export function SiteHeader({ current }: SiteHeaderProps) {
  return (
    <header className="topNav">
      <Link className="logoLink" href="/">
        <span className="logoMark">S2</span>
        <span className="logoText">Second Shelf AI</span>
      </Link>

      <nav className="navLinks">
        <Link className={navClass(current === "home")} href="/">
          Home
        </Link>
        <Link className={navClass(current === "dashboard")} href="/dashboard">
          Dashboard
        </Link>
        <Link className={navClass(current === "marketplace")} href="/marketplace">
          Marketplace
        </Link>
        <Link className={navClass(current === "impact")} href="/impact">
          Impact
        </Link>
      </nav>

      <div className="navActions">
        <Link className="secondaryButton" href="/marketplace">
          Explore supply
        </Link>
        <Link className="primaryButton" href="/dashboard">
          Launch workspace
        </Link>
      </div>
    </header>
  );
}
