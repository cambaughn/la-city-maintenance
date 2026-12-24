import "@fontsource-variable/inter";
import "./style.css";
export const metadata = {
  title: "LA City Maintenance",
  description: "Monthly service requests and case closures across Los Angeles.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
