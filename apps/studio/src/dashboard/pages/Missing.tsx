import { Page } from "./Page";
import { to } from "../places";

export const Missing = () => (
  <Page
    title="Not here any more"
    act={
      <a className="sheet-go" href={to("next")}>
        Pick what is next
      </a>
    }
  >
    <p>It was closed or renamed.</p>
  </Page>
);
