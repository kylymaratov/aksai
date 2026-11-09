export const BASE_YT_URL = "https://www.youtube.com/watch?v=";

export const getYtPlaylistUrl = (eid: string) => {
  return `https://www.youtube.com/watch?v=${eid}&list=RD${eid}`;
};
