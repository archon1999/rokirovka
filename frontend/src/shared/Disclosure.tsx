import { useId, type ReactNode } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  type AccordionProps,
} from "@mui/material";
import { Icon } from "./Icon";

export function Disclosure({
  title,
  children,
  className = "",
  ...props
}: Omit<AccordionProps, "children" | "title"> & {
  title: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <Accordion
      disableGutters
      elevation={0}
      className={`mui-disclosure ${className}`}
      {...props}
    >
      <AccordionSummary
        id={`${id}-summary`}
        aria-controls={`${id}-content`}
        expandIcon={<Icon name="ChevronDown" size={16} />}
      >
        {title}
      </AccordionSummary>
      <AccordionDetails>{children}</AccordionDetails>
    </Accordion>
  );
}
