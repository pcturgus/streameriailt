// Projekte nėra @types/react-dom, todėl čia aprašomas tik tas, ko reikia (createPortal ženkliukų aprašymo kortelei)
declare module "react-dom" {
  import type { ReactNode, ReactPortal } from "react";
  export function createPortal(children: ReactNode, container: Element | DocumentFragment, key?: string | null): ReactPortal;
}
