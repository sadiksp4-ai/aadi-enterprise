import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/editorial.css";
import App from "./App.tsx";
import { ThemeProvider } from "./lib/theme.tsx";
import { captureUtms } from "./lib/leads";

// Snapshot first-touch campaign UTMs for the session before rendering.
captureUtms();

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<ThemeProvider>
			<App />
		</ThemeProvider>
	</StrictMode>,
);
