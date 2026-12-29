export function WorkspaceLoading() {
  return (
    <main className="workspace-loading" role="status">
      <span>Opening your palaces…</span>
      <div aria-hidden="true" className="card" />
      <div aria-hidden="true" className="card" />
    </main>
  )
}
