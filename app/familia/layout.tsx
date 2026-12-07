export default function FamiliaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="flex min-h-screen min-w-[900px] bg-cream">{children}</div>;
}
