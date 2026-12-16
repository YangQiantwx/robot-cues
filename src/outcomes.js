export function parseOutcomes(csv) {
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  // The bundled CSV has five unquoted columns. Reject HTML fallbacks and partial rows.
  if (
    header !== "measure,tablet,tablet_robot,eligible_tablet,eligible_robot" ||
    !rows.length
  )
    throw new Error("Unexpected outcomes format");
  return rows.map((row) => {
    const fields = row.split(",");
    if (fields.length !== 5 || fields.some((value) => !value.trim()))
      throw new Error("Incomplete outcomes row");
    return fields;
  });
}
