import { mkdir } from "fs/promises";
import { getCacheDirByName } from "./common/utils/cache-dir.util";
import { APPNAME } from "./common/constants/global.constant";

(async () => {
  try {
    const dir = getCacheDirByName(APPNAME);

    await mkdir(dir, { recursive: true });
  } catch (err) {
    console.error(`Error while create cache directory: ${err}`);
  }
})();
