import { createContext, createElement, ReactNode, useContext } from 'react';

const SpecialPartnerContext = createContext<boolean>(false);

export function SpecialPartnerProvider({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  return createElement(SpecialPartnerContext.Provider, { value: active }, children);
}

export function useSpecialPartnerMode(): boolean {
  return useContext(SpecialPartnerContext);
}
