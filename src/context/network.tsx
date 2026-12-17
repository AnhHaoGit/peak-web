"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";

const NetworkContext = React.createContext({ isConnected: true });
export const useNetwork = () => React.useContext(NetworkContext);

/** Same behaviour as the iOS app: go to /no-connection while offline, come back when online. */
export const NetworkProvider = ({ children }: { children: React.ReactNode }) => {
  const [isConnected, setIsConnected] = React.useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const wasDisconnected = React.useRef(false);

  React.useEffect(() => {
    const update = () => setIsConnected(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  React.useEffect(() => {
    const onNoConnection = pathname === "/no-connection";
    if (!isConnected && !onNoConnection) {
      wasDisconnected.current = true;
      router.push("/no-connection");
    }
    if (isConnected && onNoConnection && wasDisconnected.current) {
      wasDisconnected.current = false;
      router.back();
    }
  }, [isConnected, pathname, router]);

  return <NetworkContext.Provider value={{ isConnected }}>{children}</NetworkContext.Provider>;
};
