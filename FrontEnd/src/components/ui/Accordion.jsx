import React from "react";
import { Accordion as RadixAccordion } from "radix-ui";
import { ChevronDown } from "lucide-react";
import { cn } from "../../utils/cn";

export const Accordion = ({ className = "", ...props }) => (
  <RadixAccordion.Root className={cn("divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] bg-[var(--surface-1)]", className)} {...props} />
);

export const AccordionItem = ({ className = "", ...props }) => (
  <RadixAccordion.Item className={cn("min-w-0", className)} {...props} />
);

export const AccordionTrigger = ({ className = "", children, ...props }) => (
  <RadixAccordion.Header className="flex">
    <RadixAccordion.Trigger
      className={cn(
        "flex flex-1 items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-2)]/60 transition-colors cursor-pointer [&[data-state=open]>svg]:rotate-180",
        className
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 break-words">{children}</span>
      <ChevronDown className="size-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200" aria-hidden="true" />
    </RadixAccordion.Trigger>
  </RadixAccordion.Header>
);

export const AccordionContent = ({ className = "", children, ...props }) => (
  <RadixAccordion.Content
    className={cn("overflow-hidden text-xs sm:text-sm text-[var(--text-secondary)] px-4 pb-3.5 pt-1", className)}
    {...props}
  >
    {children}
  </RadixAccordion.Content>
);
