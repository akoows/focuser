export default function InlineFeedback({ as: Element = 'p', role = 'status', className, children }) {
  if (!children) return null;
  return <Element role={role} className={className}>{children}</Element>;
}
