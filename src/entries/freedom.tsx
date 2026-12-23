import { normalizePlannerUrl } from "../runtime/routes";
import { createRoot } from "react-dom/client";
import { AppBoundary } from "../components/AppBoundary";
import { FreedomPage } from "../pages/FreedomPage";
import "../../bkp/custom-plan.css";
import "../../bkp/planner.css";
import "../../bkp/chart-hover.css";
import "../../bkp/freedom.css";
import "../../bkp/table-layout.css";
import "../../bkp/planner-header.css";
import "../styles/design-system.css";
import "../styles/money-studio.css";
import "../styles/freedom-tabs.css";
import "../styles/midnight.css";
normalizePlannerUrl();
createRoot(document.getElementById("root")!).render(
  <AppBoundary>
    <FreedomPage />
  </AppBoundary>,
);
