import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { Alert, Snackbar } from "@mui/material";
import type { AlertColor } from "@mui/material";

type Notify = (message: string, severity?: AlertColor) => void;
const ToastContext = createContext<Notify | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const sequence = useRef(0);
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    severity: AlertColor;
  } | null>(null);
  const notify = useCallback<Notify>((message, severity = "error") => {
    if (message) setToast({ id: ++sequence.current, message, severity });
  }, []);
  const close = () => setToast(null);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <Snackbar
        key={toast?.id}
        open={!!toast}
        autoHideDuration={4500}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        onClose={(_, reason) => {
          if (reason !== "clickaway") close();
        }}
        className="app-toast"
      >
        <Alert
          severity={toast?.severity || "info"}
          onClose={close}
          role={toast?.severity === "error" ? "alert" : "status"}
          variant="standard"
          className="app-toast-content"
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error("ToastProvider topilmadi");
  return notify;
}
