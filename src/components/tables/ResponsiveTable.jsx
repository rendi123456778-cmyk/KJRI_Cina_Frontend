export default function ResponsiveTable({ children }) {
  return (
    <div className="max-w-full touch-pan-x overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
      {children}
    </div>
  );
}
