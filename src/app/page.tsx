import { listRooms } from "@/lib/gallery-repo";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rooms = await listRooms();
  return <HomeClient initialRooms={rooms} />;
}
