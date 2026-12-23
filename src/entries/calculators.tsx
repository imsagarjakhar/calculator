import { mountPage } from "../runtime/mountPage";
import { CalculatorsPage } from "../pages/CalculatorsPage";
import "../styles/design-system.css";
import "../styles/calculators.css";
import "../styles/money-studio.css";
import "../styles/midnight.css";

import { calculatorRoutes } from "../content/search.mjs";
import { plannerHref } from "../runtime/routes";

const route = calculatorRoutes.find(
  key => location.pathname.replace(/index\.html$/, "") === plannerHref(key),
);
mountPage(<CalculatorsPage route={route} />);
