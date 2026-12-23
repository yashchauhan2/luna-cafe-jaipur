import { motion } from 'framer-motion';

export default function Button({ children, variant = 'primary', disabled, className = '', ...props }) {
  const baseStyles =
    "relative w-full rounded-lg px-4 py-3 font-medium text-center flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm transition-[background-color,color,border-color,opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  const variants = {
    primary: "bg-primary text-white hover:bg-[#b54423] border border-transparent",
    secondary: "bg-secondary text-text-main hover:bg-secondary/80 border border-border",
    soft: "bg-primary/10 text-primary hover:bg-primary/15 border border-primary/20",
    outline: "bg-transparent border border-border text-text-main hover:bg-secondary/50",
    ghost: "bg-transparent text-text-muted hover:text-text-main hover:bg-secondary/50",
  };

  return (
    <motion.button
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
