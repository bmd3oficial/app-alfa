import * as React from "react";
import { cn } from "@/lib/utils";

type SeparatorProps = React.HTMLAttributes<HTMLDivElement>

export function Separator({ className, ...props }: SeparatorProps) {
  return (
    <div
      className={cn("bg-border h-px w-full", className)}
      {...props}
    />
  );
}

export default Separator;
