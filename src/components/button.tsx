const BASE =
  "inline-flex min-h-13 items-center justify-center gap-2.5 rounded-full py-3 text-center font-semibold transition-colors disabled:opacity-60";

const VARIANTS = {
  primary: "bg-leaf px-6 text-white hover:bg-leaf-dark",
  secondary: "bg-white px-6 text-shito ring-2 ring-inset ring-shito hover:bg-steam",
  quiet: "text-leaf underline decoration-2 underline-offset-4 hover:text-leaf-dark",
};

type Variant = keyof typeof VARIANTS;

export const buttonClass = (variant: Variant, extra = "") =>
  `${BASE} ${VARIANTS[variant]} ${extra}`;

export function Button({
  variant = "primary",
  className = "",
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" {...props} className={buttonClass(variant, className)} />;
}
