import { AppShell } from "@/components/app-shell";
import { MeetingList } from "./meeting-list";

export default function Home() {
  return (
    <AppShell>
      <MeetingList />
    </AppShell>
  );
}
