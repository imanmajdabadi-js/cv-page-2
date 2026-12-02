import type { ElementType, ReactNode } from 'react';

/** Content available to assistive tech and crawlers, invisible on screen. */
export function VisuallyHidden({
  as: Tag = 'span',
  id,
  children,
}: {
  as?: ElementType;
  id?: string;
  children: ReactNode;
}) {
  return (
    <Tag id={id} className="sr-only">
      {children}
    </Tag>
  );
}
