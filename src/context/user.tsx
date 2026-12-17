"use client";

import * as React from "react";
import type { UserData } from "@/lib/types";

type UserContextValue = {
  userData: UserData | null;
  updateUserData: (data: Partial<UserData>) => void;
};

const UserContext = React.createContext<UserContextValue>({
  userData: null,
  updateUserData: () => {},
});

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [userData, setUserData] = React.useState<UserData | null>(null);

  const updateUserData = React.useCallback((data: Partial<UserData>) => {
    setUserData((prev) => ({ ...(prev as UserData), ...data }));
  }, []);

  return (
    <UserContext.Provider value={{ userData, updateUserData }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => React.useContext(UserContext);
