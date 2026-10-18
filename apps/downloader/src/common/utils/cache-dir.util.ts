import { homedir } from "os";
import { join } from "path";
import { isLinux, isWindows } from "./detect-os.util";
import { access } from "fs/promises";

export function getCacheDirByName(name: string) {
  const home = homedir();

  return isLinux()
    ? join(process.env.XDG_CACHE_HOME ?? join(home, ".cache"), name)
    : isWindows()
      ? join(process.env.LOCALAPPDATA ?? home, name, "cache")
      : join(home, ".cache", name);
}

export async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
