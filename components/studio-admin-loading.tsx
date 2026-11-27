export function AdminLoading({ label, progress }: { label: string; progress?: number | null }) {
  return <div className="admin-loading-screen">
    <div className="admin-loading-card" role="status">
      <span className="admin-spinner" aria-hidden="true" />
      <strong>{label}</strong>
      {progress !== undefined && <>
        <progress aria-label="Upload progress" max={100} value={progress ?? undefined} />
        {progress !== null && <span>{progress}%</span>}
      </>}
    </div>
  </div>;
}
