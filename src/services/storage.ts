import {
  AppSettings,
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS,
  RecordingItem,
  Script,
} from "../types";

const DB_NAME = "teleprompt-studio-db";
const DB_VERSION = 1;

const STORE_SCRIPTS = "scripts";
const STORE_RECORDINGS = "recordings";
const STORE_META = "meta";

const SETTINGS_KEY = "app-settings";
const INITIALIZED_KEY = "db-initialized";

const STARTER_SCRIPTS: Omit<Script, "id" | "createdAt" | "updatedAt" | "lastOpenedAt">[] = [
  {
    title: "Product Launch Keynote",
    content: `Welcome everyone, and thank you for joining today's session.

Over the past few months, we've been focused on solving one clear problem: helping creators and presenters speak naturally to the camera without losing eye contact or breaking their flow.

With Teleprompt Studio, your script floats transparently right over your live camera feed. You can see yourself clearly, keep your eyes near the lens, and deliver every line with confidence.

Let's walk through the three core workflows:
First, importing or writing your script in seconds.
Second, reading hands-free with fixed-speed or voice-follow scrolling.
Third, recording crisp video directly in your browser with local-first privacy.

Let's get started.`,
  },
  {
    title: "Weekly Team Update",
    content: `Hi team, here is a quick rundown of our progress this week.

First, we shipped the new onboarding flow and saw completion rates climb steadily over the last three days.

Second, performance optimization on the media pipeline is complete, cutting memory usage during long recording sessions.

Next week, our focus shifts to accessibility polish, mobile responsiveness, and user feedback from our beta testers.

Thanks for all the great work—see you at Monday's sync.`,
  },
];

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_SCRIPTS)) {
        const scriptStore = db.createObjectStore(STORE_SCRIPTS, { keyPath: "id" });
        scriptStore.createIndex("updatedAt", "updatedAt", { unique: false });
        scriptStore.createIndex("lastOpenedAt", "lastOpenedAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_RECORDINGS)) {
        const recStore = db.createObjectStore(STORE_RECORDINGS, { keyPath: "id" });
        recStore.createIndex("createdAt", "createdAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

function txPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB error"));
  });
}

export async function initializeDatabaseIfNeeded(): Promise<void> {
  const db = await openDB();
  try {
    const metaTx = db.transaction(STORE_META, "readonly");
    const initRecord = await txPromise<{ key: string; value: boolean } | undefined>(
      metaTx.objectStore(STORE_META).get(INITIALIZED_KEY)
    );

    if (!initRecord?.value) {
      const now = Date.now();
      const writeTx = db.transaction([STORE_SCRIPTS, STORE_META], "readwrite");
      const scriptStore = writeTx.objectStore(STORE_SCRIPTS);

      STARTER_SCRIPTS.forEach((starter, index) => {
        const script: Script = {
          id: crypto.randomUUID(),
          title: starter.title,
          content: starter.content,
          createdAt: now - index * 60000,
          updatedAt: now - index * 60000,
          lastOpenedAt: now - index * 60000,
        };
        scriptStore.put(script);
      });

      writeTx.objectStore(STORE_META).put({ key: INITIALIZED_KEY, value: true });
      await new Promise<void>((resolve, reject) => {
        writeTx.oncomplete = () => resolve();
        writeTx.onerror = () => reject(writeTx.error);
      });
    }
  } finally {
    db.close();
  }
}

export async function getAllScripts(): Promise<Script[]> {
  await initializeDatabaseIfNeeded();
  const db = await openDB();
  try {
    const tx = db.transaction(STORE_SCRIPTS, "readonly");
    const scripts = await txPromise<Script[]>(tx.objectStore(STORE_SCRIPTS).getAll());
    return scripts.sort((a, b) => b.updatedAt - a.updatedAt);
  } finally {
    db.close();
  }
}

export async function saveScript(script: Script): Promise<Script> {
  const db = await openDB();
  try {
    const updated: Script = {
      ...script,
      updatedAt: Date.now(),
    };
    const tx = db.transaction(STORE_SCRIPTS, "readwrite");
    await txPromise(tx.objectStore(STORE_SCRIPTS).put(updated));
    return updated;
  } finally {
    db.close();
  }
}

export async function createScript(
  title = "Untitled Script",
  content = ""
): Promise<Script> {
  const now = Date.now();
  const script: Script = {
    id: crypto.randomUUID(),
    title: title.trim() || "Untitled Script",
    content,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
  await saveScript(script);
  return script;
}

export async function touchScriptOpened(script: Script): Promise<Script> {
  const db = await openDB();
  try {
    const updated: Script = {
      ...script,
      lastOpenedAt: Date.now(),
    };
    const tx = db.transaction(STORE_SCRIPTS, "readwrite");
    await txPromise(tx.objectStore(STORE_SCRIPTS).put(updated));
    return updated;
  } finally {
    db.close();
  }
}

export async function deleteScript(id: string): Promise<void> {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE_SCRIPTS, "readwrite");
    await txPromise(tx.objectStore(STORE_SCRIPTS).delete(id));
  } finally {
    db.close();
  }
}

export async function duplicateScript(script: Script): Promise<Script> {
  const now = Date.now();
  const copy: Script = {
    id: crypto.randomUUID(),
    title: `${script.title} (Copy)`,
    content: script.content,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
  await saveScript(copy);
  return copy;
}

export async function getAllRecordings(): Promise<RecordingItem[]> {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE_RECORDINGS, "readonly");
    const items = await txPromise<RecordingItem[]>(
      tx.objectStore(STORE_RECORDINGS).getAll()
    );
    return items.sort((a, b) => b.createdAt - a.createdAt);
  } finally {
    db.close();
  }
}

export async function saveRecording(item: RecordingItem): Promise<RecordingItem> {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE_RECORDINGS, "readwrite");
    await txPromise(tx.objectStore(STORE_RECORDINGS).put(item));
    return item;
  } finally {
    db.close();
  }
}

export async function deleteRecording(id: string): Promise<void> {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE_RECORDINGS, "readwrite");
    await txPromise(tx.objectStore(STORE_RECORDINGS).delete(id));
  } finally {
    db.close();
  }
}

export async function getSettings(): Promise<AppSettings> {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE_META, "readonly");
    const record = await txPromise<{ key: string; value: Partial<AppSettings> } | undefined>(
      tx.objectStore(STORE_META).get(SETTINGS_KEY)
    );
    if (!record?.value) return DEFAULT_SETTINGS;
    return {
      ...DEFAULT_SETTINGS,
      ...record.value,
      shortcuts: {
        ...DEFAULT_SHORTCUTS,
        ...(record.value.shortcuts ?? {}),
      },
    };
  } finally {
    db.close();
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await openDB();
  try {
    const tx = db.transaction(STORE_META, "readwrite");
    await txPromise(
      tx.objectStore(STORE_META).put({ key: SETTINGS_KEY, value: settings })
    );
  } finally {
    db.close();
  }
}

export async function clearAllData(): Promise<void> {
  const db = await openDB();
  try {
    const tx = db.transaction(
      [STORE_SCRIPTS, STORE_RECORDINGS, STORE_META],
      "readwrite"
    );
    tx.objectStore(STORE_SCRIPTS).clear();
    tx.objectStore(STORE_RECORDINGS).clear();
    tx.objectStore(STORE_META).clear();
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
