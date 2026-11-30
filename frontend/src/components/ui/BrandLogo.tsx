export function BrandLogo({
  size = 'md',
  variant = 'icon',
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'icon' | 'wide';
}) {
  if (variant === 'wide') {
    const wideDims =
      size === 'xl'
        ? 'h-24 w-auto rounded-2xl'
        : size === 'lg'
        ? 'h-16 w-auto rounded-2xl'
        : 'h-11 w-auto rounded-xl';
    return (
      <img
        src="/logo-tenangin.jpg"
        alt="Logo TENANGIN.ID — Temukan Ketenangan, Kelola Tekanan"
        className={`${wideDims} shrink-0 border border-brand-200/80 bg-[#faf9f5] object-contain p-1 shadow-sm`}
      />
    );
  }

  const dims =
    size === 'xl'
      ? 'h-20 w-20 rounded-2xl'
      : size === 'lg'
      ? 'h-16 w-16 rounded-2xl'
      : size === 'sm'
      ? 'h-9 w-9 rounded-xl'
      : 'h-11 w-11 rounded-xl';

  return (
    <img
      src="/logo-tenangin.jpg"
      alt="Logo TENANGIN.ID — Temukan Ketenangan, Kelola Tekanan"
      className={`${dims} shrink-0 border border-brand-200/80 bg-[#faf9f5] object-contain p-0.5 shadow-sm`}
    />
  );
}
