// A side panel clips the right of the landscape. Only resizing the workspace
// or changing its height should change the scale of the illustration.
export function landscapeFrame(workspaceWidth: number, height: number) {
  const width = Math.max(workspaceWidth, height * 1.5)
  return {width, left: (workspaceWidth - width) / 2}
}
