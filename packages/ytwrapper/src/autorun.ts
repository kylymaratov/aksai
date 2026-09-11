import { mkdir } from "fs/promises";
import { APPNAME } from "./common/constants/main.constant";
import { getCacheDirByName } from "./common/utils/cache-dir.util";

(async () => {
  try {
    const dir = getCacheDirByName(APPNAME);

    await mkdir(dir, { recursive: true });
  } catch (err) {
    console.error(`Error while create cache directory: ${err}`);
  }
})();
