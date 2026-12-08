"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { BookingFlow } from "@/components/landing/BookingFlow";
import type { ServiceId } from "@/lib/booking";

type Ctx = { open: (service?: ServiceId) => void };
const BookingContext = createContext<Ctx>({ open: () => {} });

export function useBooking() {
  return useContext(BookingContext);
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ open: boolean; service?: ServiceId; key: number }>({
    open: false,
    key: 0,
  });

  const open = useCallback((service?: ServiceId) => {
    setState((s) => ({ open: true, service, key: s.key + 1 }));
  }, []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);

  useEffect(() => {
    if (!state.open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [state.open]);

  return (
    <BookingContext.Provider value={{ open }}>
      {children}
      {state.open ? (
        <BookingFlow key={state.key} initialService={state.service} onClose={close} />
      ) : null}
    </BookingContext.Provider>
  );
}

export function BookButton({
  service,
  className,
  children,
}: {
  service?: ServiceId;
  className?: string;
  children: React.ReactNode;
}) {
  const { open } = useBooking();
  return (
    <button type="button" onClick={() => open(service)} className={className}>
      {children}
    </button>
  );
}
