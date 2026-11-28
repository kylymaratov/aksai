export const parsedOutputData = (stdout: any) => {
  const lines: string[] = stdout.trim().split("\n").filter(Boolean);

  const parsedOutputs = lines
    .map((line: string) => {
      try {
        return JSON.parse(line);
      } catch (e) {
        return null;
      }
    })
    .filter(Boolean);

  return parsedOutputs;
};
