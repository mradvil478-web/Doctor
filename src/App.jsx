import { AppShell } from "./app/AppShell.jsx";
import { ToastProvider } from "./components/ui/Toast.jsx";

export const App = () => (
  <ToastProvider position="top-right" maxToasts={5}>
    <AppShell />
  </ToastProvider>
);
