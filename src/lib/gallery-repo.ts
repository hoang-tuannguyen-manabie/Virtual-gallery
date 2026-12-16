import { createSalt, generateId, generateRoomCode, hashPin, verifyPin } from "./crypto";
import { DEMO_ROOM_CODE, getDemoExhibits, getDemoRoomRecord } from "./demo-data";
import {
  deleteByPrefix,
  deletePathname,
  getJsonByUrl,
  listByPrefix,
  putJson,
  StoredObjectSummary,
} from "./storage";
import {
  Exhibit,
  ExhibitComment,
  GalleryRoom,
  GalleryRoomRecord,
  RoomTheme,
} from "./types";

function roomPrefix(code: string): string {
  return `gallery/rooms/${code.toUpperCase()}/`;
}

function toPublicRoom(
  record: GalleryRoomRecord,
  exhibitCount: number
): GalleryRoom {
  return {
    code: record.code,
    title: record.title,
    teacherName: record.teacherName,
    description: record.description,
    theme: record.theme,
    submissionsOpen: record.submissionsOpen,
    createdAt: record.createdAt,
    exhibitCount,
    isDemo: record.isDemo,
  };
}

function pickLatestMetaBlob(
  blobs: StoredObjectSummary[],
  code: string
): StoredObjectSummary | null {
  const prefix = `${roomPrefix(code)}meta-`;
  const metas = blobs
    .filter((b) => b.pathname.startsWith(prefix) && b.pathname.endsWith(".json"))
    .sort((a, b) => b.pathname.localeCompare(a.pathname));
  return metas[0] ?? null;
}

async function getStoredRoomRecord(
  code: string
): Promise<{ record: GalleryRoomRecord; blobs: StoredObjectSummary[] } | null> {
  const upper = code.toUpperCase();
  const blobs = await listByPrefix(roomPrefix(upper));
  const latestMeta = pickLatestMetaBlob(blobs, upper);

  if (latestMeta) {
    const record = await getJsonByUrl<GalleryRoomRecord>(
      latestMeta.url,
      latestMeta.pathname
    );
    if (record) {
      return { record, blobs };
    }
  }

  if (upper === DEMO_ROOM_CODE) {
    return {
      record: getDemoRoomRecord(),
      blobs,
    };
  }

  return null;
}

function countByExhibitId(
  blobs: StoredObjectSummary[],
  subPrefix: string
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const b of blobs) {
    if (!b.pathname.startsWith(subPrefix)) continue;
    const filename = b.pathname.slice(subPrefix.length);
    const sepIdx = filename.lastIndexOf("-");
    if (sepIdx <= 0) continue;
    const exhibitId = filename.slice(0, sepIdx);
    counts.set(exhibitId, (counts.get(exhibitId) ?? 0) + 1);
  }
  return counts;
}

export async function listRooms(): Promise<GalleryRoom[]> {
  const allBlobs = await listByPrefix("gallery/rooms/");
  const byRoom = new Map<string, StoredObjectSummary[]>();

  for (const b of allBlobs) {
    const rest = b.pathname.slice("gallery/rooms/".length);
    const slash = rest.indexOf("/");
    if (slash <= 0) continue;
    const code = rest.slice(0, slash).toUpperCase();
    const arr = byRoom.get(code) ?? [];
    arr.push(b);
    byRoom.set(code, arr);
  }

  const rooms: GalleryRoom[] = [];
  let hasDemoMeta = false;

  const entries = Array.from(byRoom.entries());
  const resolved = await Promise.all(
    entries.map(async ([code, blobs]) => {
      const latestMeta = pickLatestMetaBlob(blobs, code);
      if (!latestMeta) return null;
      const record = await getJsonByUrl<GalleryRoomRecord>(
        latestMeta.url,
        latestMeta.pathname
      );
      if (!record) return null;

      const exhibitBlobs = blobs.filter((b) =>
        b.pathname.startsWith(`${roomPrefix(code)}exhibits/`)
      );
      const count =
        code === DEMO_ROOM_CODE
          ? getDemoExhibits().length + exhibitBlobs.length
          : exhibitBlobs.length;

      if (code === DEMO_ROOM_CODE) hasDemoMeta = true;
      return toPublicRoom(record, count);
    })
  );

  for (const r of resolved) {
    if (r) rooms.push(r);
  }

  if (!hasDemoMeta) {
    const demoBlobs = byRoom.get(DEMO_ROOM_CODE) ?? [];
    const extraExhibits = demoBlobs.filter((b) =>
      b.pathname.startsWith(`${roomPrefix(DEMO_ROOM_CODE)}exhibits/`)
    ).length;
    rooms.push(
      toPublicRoom(
        getDemoRoomRecord(),
        getDemoExhibits().length + extraExhibits
      )
    );
  }

  rooms.sort((a, b) => {
    if (a.code === DEMO_ROOM_CODE && b.code !== DEMO_ROOM_CODE) return -1;
    if (b.code === DEMO_ROOM_CODE && a.code !== DEMO_ROOM_CODE) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return rooms;
}

export async function getRoomWithExhibits(
  code: string
): Promise<{ room: GalleryRoom; exhibits: Exhibit[] } | null> {
  const upper = code.toUpperCase();
  const found = await getStoredRoomRecord(upper);
  if (!found) return null;

  const { record, blobs } = found;
  const exPrefix = `${roomPrefix(upper)}exhibits/`;
  const likePrefix = `${roomPrefix(upper)}likes/`;
  const commentPrefix = `${roomPrefix(upper)}comments/`;

  const likeCounts = countByExhibitId(blobs, likePrefix);
  const commentCounts = countByExhibitId(blobs, commentPrefix);

  const exhibitBlobs = blobs.filter(
    (b) => b.pathname.startsWith(exPrefix) && b.pathname.endsWith(".json")
  );

  const loadedExhibits = (
    await Promise.all(
      exhibitBlobs.map((b) => getJsonByUrl<Exhibit>(b.url, b.pathname))
    )
  ).filter((e): e is Exhibit => Boolean(e));

  const baseExhibits = upper === DEMO_ROOM_CODE ? getDemoExhibits() : [];
  const merged = [...baseExhibits, ...loadedExhibits].map((ex) => ({
    ...ex,
    likes: (ex.likes ?? 0) + (likeCounts.get(ex.id) ?? 0),
    commentsCount: (ex.commentsCount ?? 0) + (commentCounts.get(ex.id) ?? 0),
  }));

  merged.sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  return {
    room: toPublicRoom(record, merged.length),
    exhibits: merged,
  };
}

export async function createRoom(input: {
  title: string;
  teacherName: string;
  description: string;
  theme: RoomTheme;
  pin: string;
}): Promise<GalleryRoom> {
  let code = generateRoomCode(6);
  for (let i = 0; i < 6; i++) {
    const existing = await getStoredRoomRecord(code);
    if (!existing) break;
    code = generateRoomCode(6);
  }

  const salt = createSalt();
  const record: GalleryRoomRecord = {
    code,
    title: input.title.trim(),
    teacherName: input.teacherName.trim(),
    description: input.description.trim(),
    theme: input.theme,
    submissionsOpen: true,
    createdAt: new Date().toISOString(),
    pinSalt: salt,
    pinHash: hashPin(input.pin, salt),
  };

  const metaPath = `${roomPrefix(code)}meta-${Date.now()}.json`;
  await putJson(metaPath, record);
  return toPublicRoom(record, 0);
}

export async function updateRoom(
  code: string,
  pin: string,
  patch: {
    title?: string;
    description?: string;
    theme?: RoomTheme;
    submissionsOpen?: boolean;
  }
): Promise<{ status: "ok"; room: GalleryRoom } | { status: "not_found" } | { status: "forbidden" }> {
  const upper = code.toUpperCase();
  const found = await getStoredRoomRecord(upper);
  if (!found) return { status: "not_found" };

  const { record, blobs } = found;
  if (!verifyPin(pin, record.pinSalt, record.pinHash)) {
    return { status: "forbidden" };
  }

  const updated: GalleryRoomRecord = {
    ...record,
    title: patch.title !== undefined ? patch.title.trim() || record.title : record.title,
    description:
      patch.description !== undefined ? patch.description.trim() : record.description,
    theme: patch.theme ?? record.theme,
    submissionsOpen:
      patch.submissionsOpen !== undefined
        ? patch.submissionsOpen
        : record.submissionsOpen,
  };

  const newMetaPath = `${roomPrefix(upper)}meta-${Date.now()}.json`;
  await putJson(newMetaPath, updated);

  // Clean up older meta blobs
  const oldMetas = blobs.filter(
    (b) =>
      b.pathname.startsWith(`${roomPrefix(upper)}meta-`) &&
      b.pathname !== newMetaPath
  );
  await Promise.all(oldMetas.map((m) => deletePathname(m.pathname)));

  const exhibitCount =
    blobs.filter((b) => b.pathname.startsWith(`${roomPrefix(upper)}exhibits/`))
      .length + (upper === DEMO_ROOM_CODE ? getDemoExhibits().length : 0);

  return { status: "ok", room: toPublicRoom(updated, exhibitCount) };
}

export async function checkRoomAcceptsSubmissions(
  code: string
): Promise<"ok" | "not_found" | "closed"> {
  const found = await getStoredRoomRecord(code.toUpperCase());
  if (!found) return "not_found";
  if (!found.record.submissionsOpen) return "closed";
  return "ok";
}

export async function saveExhibit(exhibit: Exhibit): Promise<Exhibit> {
  const upper = exhibit.roomCode.toUpperCase();
  const path = `${roomPrefix(upper)}exhibits/${exhibit.id}.json`;
  await putJson(path, exhibit);
  return exhibit;
}

export async function deleteExhibitByTeacher(
  code: string,
  exhibitId: string,
  pin: string
): Promise<"ok" | "not_found" | "forbidden" | "demo_protected"> {
  const upper = code.toUpperCase();
  const found = await getStoredRoomRecord(upper);
  if (!found) return "not_found";

  if (!verifyPin(pin, found.record.pinSalt, found.record.pinHash)) {
    return "forbidden";
  }

  if (exhibitId.startsWith("demo-")) {
    return "demo_protected";
  }

  const exPath = `${roomPrefix(upper)}exhibits/${exhibitId}.json`;
  await deletePathname(exPath);
  await Promise.all([
    deleteByPrefix(`gallery/media/${exhibitId}/`),
    deleteByPrefix(`gallery/sites/${exhibitId}/`),
  ]);

  return "ok";
}

export async function addExhibitLike(
  code: string,
  exhibitId: string
): Promise<{ likes: number } | null> {
  const upper = code.toUpperCase();
  const roomData = await getRoomWithExhibits(upper);
  if (!roomData) return null;

  const target = roomData.exhibits.find((e) => e.id === exhibitId);
  if (!target) return null;

  const likeId = `${Date.now()}_${generateId(4)}`;
  await putJson(`${roomPrefix(upper)}likes/${exhibitId}-${likeId}.json`, {
    exhibitId,
    createdAt: new Date().toISOString(),
  });

  return { likes: target.likes + 1 };
}

export async function listExhibitComments(
  code: string,
  exhibitId: string
): Promise<ExhibitComment[]> {
  const upper = code.toUpperCase();
  const prefix = `${roomPrefix(upper)}comments/${exhibitId}-`;
  const blobs = await listByPrefix(prefix);
  const loaded = (
    await Promise.all(
      blobs.map((b) => getJsonByUrl<ExhibitComment>(b.url, b.pathname))
    )
  ).filter((c): c is ExhibitComment => Boolean(c));

  if (upper === DEMO_ROOM_CODE) {
    const seeded = getDemoSeedComments(exhibitId);
    loaded.unshift(...seeded);
  }

  loaded.sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  return loaded;
}

export async function addExhibitComment(
  code: string,
  exhibitId: string,
  authorName: string,
  message: string
): Promise<ExhibitComment | null> {
  const upper = code.toUpperCase();
  const found = await getStoredRoomRecord(upper);
  if (!found) return null;

  const comment: ExhibitComment = {
    id: `${Date.now()}_${generateId(4)}`,
    exhibitId,
    authorName: authorName.trim() || "Khách tham quan",
    message: message.trim().slice(0, 400),
    createdAt: new Date().toISOString(),
  };

  await putJson(
    `${roomPrefix(upper)}comments/${exhibitId}-${comment.id}.json`,
    comment
  );
  return comment;
}

function getDemoSeedComments(exhibitId: string): ExhibitComment[] {
  if (exhibitId === "demo-solar") {
    return [
      {
        id: "seed-1",
        exhibitId,
        authorName: "Cô Minh Anh",
        message: "Quỹ đạo hành tinh mượt và rất trực quan, phần click chọn hành tinh rất hay!",
        createdAt: "2026-12-03T07:30:00.000Z",
      },
      {
        id: "seed-2",
        exhibitId,
        authorName: "Hoàng Minh (10A1)",
        message: "Mình thích nhất phần chỉnh tốc độ thời gian.",
        createdAt: "2026-12-03T08:10:00.000Z",
      },
    ];
  }
  if (exhibitId === "demo-art-neon") {
    return [
      {
        id: "seed-3",
        exhibitId,
        authorName: "Cô Minh Anh",
        message: "Phối màu synthwave và ánh sáng đường chân trời rất ấn tượng!",
        createdAt: "2026-12-05T15:00:00.000Z",
      },
    ];
  }
  return [];
}
