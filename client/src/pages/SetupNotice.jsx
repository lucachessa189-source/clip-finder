export default function SetupNotice() {
  return (
    <div className="center-screen">
      <div className="card narrow">
        <h1>Connect Supabase</h1>
        <p>Gen Studio needs your Supabase project details.</p>
        <ol>
          <li>Copy <code>client/.env.example</code> to <code>client/.env</code>.</li>
          <li>Fill in <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> from Project Settings → API.</li>
          <li>Restart <code>npm run dev</code>.</li>
        </ol>
      </div>
    </div>
  );
}
