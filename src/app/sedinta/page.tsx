import { AppShell } from "@/components/app-shell";
import { MeetingScreen } from "./meeting-screen";

// The Meeting's id is in the query (?id=...), so the page stays a static file.
export default function MeetingPage() {
  return (
    <AppShell>
      <MeetingScreen />
    </AppShell>
  );
}
