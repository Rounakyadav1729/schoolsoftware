import { createContext, useContext, useMemo, useRef } from 'react';
import { Toast } from 'primereact/toast';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const ref = useRef(null);

  const api = useMemo(() => {
    const show = (severity, summary, detail) =>
      ref.current?.show({ severity, summary, detail, life: 3500 });
    return {
      success: (msg) => show('success', 'Success', msg),
      error: (msg) => show('error', 'Error', msg),
      info: (msg) => show('info', 'Info', msg),
      warn: (msg) => show('warn', 'Warning', msg),
    };
  }, []);

  return (
    <ToastContext.Provider value={api}>
      <Toast ref={ref} position="top-right" />
      {children}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
