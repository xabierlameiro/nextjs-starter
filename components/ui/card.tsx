import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type CardProps = HTMLAttributes<HTMLDivElement>;
type CardHeaderProps = HTMLAttributes<HTMLDivElement>;

type CardTitleProps = HTMLAttributes<HTMLHeadingElement> & {
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
};

type CardDescriptionProps = HTMLAttributes<HTMLParagraphElement>;
type CardContentProps = HTMLAttributes<HTMLDivElement>;
type CardFooterProps = HTMLAttributes<HTMLDivElement>;

export function Card({ className, ...props }: Readonly<CardProps>) {
  /* v8 ignore start */
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card text-card-foreground shadow-sm",
        className,
      )}
      {...props}
    />
  );
  /* v8 ignore stop */
}

export function CardHeader({ className, ...props }: Readonly<CardHeaderProps>) {
  /* v8 ignore start */
  return (
    <div className={cn("flex flex-col gap-1.5 p-6", className)} {...props} />
  );
  /* v8 ignore stop */
}

export function CardTitle({
  className,
  as: Tag = "h2",
  ...props
}: Readonly<CardTitleProps>) {
  /* v8 ignore start */
  return (
    <Tag
      className={cn(
        "text-lg font-semibold leading-none tracking-tight",
        className,
      )}
      {...props}
    />
  );
  /* v8 ignore stop */
}

export function CardDescription({
  className,
  ...props
}: Readonly<CardDescriptionProps>) {
  /* v8 ignore start */
  return (
    <p className={cn("text-sm text-muted-foreground", className)} {...props} />
  );
  /* v8 ignore stop */
}

export function CardContent({
  className,
  ...props
}: Readonly<CardContentProps>) {
  /* v8 ignore start */
  return <div className={cn("p-6 pt-0", className)} {...props} />;
  /* v8 ignore stop */
}

export function CardFooter({ className, ...props }: Readonly<CardFooterProps>) {
  /* v8 ignore start */
  return (
    <div className={cn("flex items-center p-6 pt-0", className)} {...props} />
  );
  /* v8 ignore stop */
}
