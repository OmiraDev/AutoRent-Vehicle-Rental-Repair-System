import { createRoot } from "react-dom/client";
import Payments from "./Payments";
import { startWorkspace } from "./demo/workspace";

startWorkspace((container, props) => {
  const root = createRoot(container);
  root.render(<Payments {...props} />);
  return () => root.unmount();
});
