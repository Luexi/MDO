import * as React from "react";

import { cn } from "@/lib/utils";
import { buttonVariants, type ButtonVariantProps } from "@/components/ui/buttonVariants";

export interface ButtonLinkProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement>,
    ButtonVariantProps {
  /** Abre en pestaña nueva y lo anuncia a los lectores de pantalla. */
  externo?: boolean;
}

/**
 * Un enlace no es un boton: no responde a Espacio, si al Enter, y el menu
 * contextual del navegador ofrece "abrir en pestaña nueva". Envolverlo en
 * un boton confundia las dos semanticas.
 *
 * Un boton dentro de un enlace son dos controles para una sola accion, y los
 * lectores de pantalla anuncian los dos. Por eso el aviso "se abre en una
 * pestaña nueva" (`externo`) pertenece al enlace que navega y no a un boton
 * interior.
 *
 * Ver `README.md`, «Enlaces con apariencia de boton».
 */
export function ButtonLink({
  className,
  variant,
  size,
  externo = false,
  children,
  ...props
}: ButtonLinkProps) {
  const propsExternos = externo
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};

  return (
    <a
      className={cn(buttonVariants({ variant, size, className }))}
      {...propsExternos}
      {...props}
    >
      {children}
      {externo && <span className="sr-only">, se abre en una pestaña nueva</span>}
    </a>
  );
}
