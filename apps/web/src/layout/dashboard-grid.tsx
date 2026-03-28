import { cn } from "@/lib/utils"
import * as React from "react"
import { motion, HTMLMotionProps, ForwardRefComponent } from "framer-motion"

interface DashboardGridProps extends HTMLMotionProps<"div"> {
  columns?: string // optional override for column classes
}

const DashboardGrid = React.forwardRef<HTMLDivElement, DashboardGridProps>(
  ({
    columns = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
    className,
    children,
    ...props
  }, ref) => {
    return (
      <motion.div
        ref={ref}
        className={cn("grid gap-4", columns, className)}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

DashboardGrid.displayName = "DashboardGrid"

export default DashboardGrid as ForwardRefComponent<
  HTMLDivElement,
  DashboardGridProps
> 