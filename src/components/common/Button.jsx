import { forwardRef } from 'react';

export const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    type = 'button',
    className = '',
    ...props
  },
  ref
) {
  const variantClass = `btn-${variant}`;
  return (
    <button
      ref={ref}
      type={type}
      className={`btn ${variantClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
});
