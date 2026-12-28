import { useId, useSyncExternalStore, type RefObject } from "react";
import { plannerHref, type PlannerRoute } from "../runtime/routes";
import "../styles/topic-directory.css";

const icons = {
  books: "M3 4h4v16H3zM7 4h4v16H7zM13 5l4-1 4 15-4 1zM3 8h8",
  growth: "M3 4v16h18M6 15l5-5 4 3 6-8m-6 0h6v6",
  retirement: "M3 20h18M4 10h16M3 7l9-4 9 4M6 10v7m6-7v7m6-7v7",
  salary: "M3 6h18v14H3zM3 6l13-4 1 4m4 5h-6v4h6",
  loan: "M2 10l10-8 10 8M5 8v13h14V8M10 21v-7h4v7",
  monthly: "M3 5h18v16H3zM3 10h18M7 3v4m10-4v4M7 15h3",
  tools: "M5 2h14v20H5zM8 6h8M9 11h.1m5 0h.1M9 16h.1m5 0h.1",
  markets:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  exchange: "M3 7h17l-4-4M21 17H4l4 4",
  learn: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  guides: "M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4",
  cases: "M3 6h7l2 2h9v12H3zM8 16v-2m4 2v-5m4 5v-3",
  blog: "M3 4h18v16H3zM7 8h10M7 12h4m-4 4h4m3-4h3v4h-3z",
};
type Link = {
  label: string;
  route: PlannerRoute;
  hash?: string;
  className?: string;
};
type Item = { icon: keyof typeof icons } & (
  | Link
  | { label: string; children: Link[] }
);
const sections: { title: string; items: Item[] }[] = [
  {
    title: "Workspace",
    items: [
      { label: "Investment Planner", route: "growth", icon: "growth" },
      {
        label: "Retirement",
        icon: "retirement",
        children: [
          { label: "FIRE", route: "freedom" },
          { label: "Bucket strategy", route: "bucket-plan" },
          {
            label: "Savings lifespan",
            route: "survival",
            className: "survival-choice",
          },
        ],
      },
      { label: "Salary planning", route: "salary-budget", icon: "salary" },
      {
        label: "Loan repayment",
        icon: "loan",
        children: [
          { label: "Loan payoff planner", route: "loan-payoff" },
          {
            label: "Home loan EMI",
            route: "home-loan-emi-calculator",
          },
        ],
      },
      { label: "Goal Planning", route: "custom-plan", icon: "monthly" },
    ],
  },
  {
    title: "Tools",
    items: [
      { label: "All calculators", route: "all-calculators", icon: "tools" },
      {
        label: "Global Markets",
        route: "markets",
        icon: "markets",
        className: "markets-choice",
      },
      {
        label: "Convert currency",
        route: "currency-converter",
        icon: "exchange",
        className: "currency-choice",
      },
    ],
  },
  {
    title: "Learning",
    items: [
      { label: "Learn Finance", route: "learn", icon: "learn" },
      { label: "Book summaries", route: "book-summaries", icon: "books" },
      { label: "Worked examples", route: "guides", icon: "guides" },
      { label: "Case studies", route: "blog", icon: "cases" },
      { label: "Blog", route: "home", hash: "#vlogs", icon: "blog" },
    ],
  },
];
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
const compact = () => window.matchMedia("(width < 1180px)");
function subscribe(listener: () => void) {
  const media = compact();
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

export function PlannerMenu({
  locationKey,
  drawer,
}: {
  locationKey: string;
  drawer: RefObject<HTMLDialogElement | null>;
}) {
  const mobile = useSyncExternalStore(
    subscribe,
    () => compact().matches,
    () => false,
  );
  const group = useId();
  const active = ({ route, hash }: Link) =>
    hash
      ? locationKey === plannerHref(route) + hash
      : locationKey.split("#")[0] === plannerHref(route) &&
        !locationKey.endsWith("#home-loan-emi");
  function link(item: Link, icon?: keyof typeof icons) {
    return (
      <a
        key={item.label}
        className={item.className}
        href={plannerHref(item.route) + (item.hash ?? "")}
        aria-current={active(item) ? "page" : undefined}
        onClick={() => drawer.current?.close()}
      >
        {icon && <Icon name={icon} />}
        {item.label}
      </a>
    );
  }
  const nav = (
    <nav className="site-menu" aria-label="Main navigation" key={locationKey}>
      {sections.map(({ title, items }) => (
        <div className="menu-section" key={title}>
          <span>{title}</span>
          {items.map((item) =>
            "children" in item ? (
              <details
                key={item.label}
                name={group}
                open={item.children.some(active)}
              >
                <summary>
                  <Icon name={item.icon} />
                  {item.label}
                </summary>
                {item.children.map((child) => link(child))}
              </details>
            ) : (
              link(item, item.icon)
            ),
          )}
        </div>
      ))}
    </nav>
  );
  return mobile ? (
    <dialog
      className="menu-drawer"
      ref={drawer}
      aria-label="Navigation"
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          event.clientX > event.currentTarget.getBoundingClientRect().right
        )
          event.currentTarget.close();
      }}
    >
      <div className="menu-heading">
        Financial AI Planner
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => drawer.current?.close()}
        >
          ×
        </button>
      </div>
      {nav}
    </dialog>
  ) : (
    <div className="journey-bottom">{nav}</div>
  );
}

const shortcuts = [
  ["Investment Planner", "growth", "growth", "growth-choice"],
  ["Salary Plan", "salary-budget", "salary", ""],
  ["Loan payoff planner", "loan-payoff", "loan", ""],
  ["Goal Planning", "custom-plan", "monthly", "custom-choice"],
] as const;
export function PopularTools() {
  return (
    <section id="explore" aria-labelledby="explore-title">
      <div className="tools-heading">
        <h2 id="explore-title">Popular tools</h2>
        <a
          className="home-guide-link"
          href={plannerHref("learn") + "#financial-planning"}
          title="Financial planning in 6 steps, including a 50/30/20 budget example"
        >
          <Icon name="learn" />
          6-step planning guide
          <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div id="planners">
        {shortcuts.map(([title, route, icon, cls]) => (
          <a
            key={route}
            aria-label={title}
            className={cls}
            href={plannerHref(route)}
            data-screen={route === "growth" ? route : undefined}
          >
            <Icon name={icon} />
            {title}
          </a>
        ))}
      </div>
    </section>
  );
}
