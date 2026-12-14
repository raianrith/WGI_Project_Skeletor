import { PortalChooser } from "./chooser";

export const metadata = { title: "Choose a view" };

export default function EnterPage() {
  return (
    <main className="enter">
      <PortalChooser />
    </main>
  );
}
