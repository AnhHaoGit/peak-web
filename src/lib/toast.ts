export type ToastType = "successToast" | "errorToast" | "infoToast";
export type ToastItem = { id: number; type: ToastType; text1: string; text2: string };

type Listener = (t: ToastItem | null) => void;
const listeners = new Set<Listener>();
let timer: ReturnType<typeof setTimeout> | undefined;
let nextId = 1;

export const subscribeToast = (l: Listener) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Same signature as the iOS app's utils/toast.ts */
const showToast = (type: string, text2: string) => {
  const t = type as ToastType;
  const item: ToastItem = {
    id: nextId++,
    type: t,
    text1: t === "successToast" ? "Success" : t === "infoToast" ? "Info" : "Error",
    text2,
  };
  listeners.forEach((l) => l(item));
  clearTimeout(timer);
  timer = setTimeout(() => listeners.forEach((l) => l(null)), 2000);
};

export default showToast;
