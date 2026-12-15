/**
 * Posts queued clips to linked TikTok and Instagram accounts.
 *
 * Takes one publication at a time from claim_next_publication() (only ones whose clip has
 * rendered), posts it, and logs the result in clip_posts so it shows in the campaign tracker.
 */
import { configured, freshToken, publish, PLATFORMS } from './social.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function startPublisher({ supabase, log, isStopping, pollMs = 5000 }) {
  const update = async (id, fields) => {
    const { error } = await supabase.from('publications').update(fields).eq('id', id);
    if (error) log(`Could not update post ${id}:`, error.message);
  };

  async function handle(pub) {
    const [{ data: account }, { data: tok }, { data: clip }] = await Promise.all([
      supabase.from('social_accounts').select('*').eq('id', pub.account_id).maybeSingle(),
      supabase.from('social_tokens').select('*').eq('account_id', pub.account_id).maybeSingle(),
      supabase.from('clips').select('id, title, storage_path, workspace_id').eq('id', pub.clip_id).maybeSingle(),
    ]);
    if (!account || !tok) throw new Error('The account is no longer linked.');
    if (account.status !== 'connected') throw new Error(`${account.username} needs to be connected again.`);
    if (!clip?.storage_path) throw new Error('The clip file is missing.');
    if (!configured()[account.platform]) throw new Error(`${PLATFORMS[account.platform].name} posting is not set up on the server.`);

    let token;
    try {
      token = await freshToken(account.platform, tok, async (t) => {
        await supabase.from('social_tokens').update({ ...t, updated_at: new Date().toISOString() }).eq('account_id', account.id);
      });
    } catch (err) {
      if (err.expired) await supabase.from('social_accounts').update({ status: 'expired' }).eq('id', account.id);
      throw err;
    }

    const { data: signed, error: sErr } = await supabase.storage.from('clips').createSignedUrl(clip.storage_path, 60 * 60);
    if (sErr) throw new Error(`Could not open the clip: ${sErr.message}`);

    let file = null;
    if (account.platform === 'tiktok') {
      const res = await fetch(signed.signedUrl);
      if (!res.ok) throw new Error(`Could not read the clip (${res.status}).`);
      file = { bytes: Buffer.from(await res.arrayBuffer()) };
    }

    const caption = pub.caption?.trim() || clip.title;
    const result = await publish(account.platform, {
      token, accountId: account.external_id, caption, privacy: pub.privacy,
      file, fileUrl: signed.signedUrl, log: (m) => log(`[post ${pub.id}] ${m}`),
    });

    // Log it in the campaign tracker. A TikTok draft is not posted yet, so it is not logged.
    let postId = null;
    if (pub.privacy !== 'draft') {
      const { data: post, error: pErr } = await supabase.from('clip_posts').insert({
        workspace_id: pub.workspace_id, clip_id: pub.clip_id, platform: account.platform,
        account: account.username.slice(0, 100), url: result.url?.slice(0, 500) ?? null,
        status: 'posted', created_by: pub.created_by,
      }).select('id').single();
      if (pErr) log(`[post ${pub.id}] posted, but could not log it:`, pErr.message);
      postId = post?.id ?? null;
    }

    await update(pub.id, {
      status: 'published', result_url: result.url?.slice(0, 1000) ?? null,
      message: result.message?.slice(0, 500) ?? null, post_id: postId, error: null,
    });
  }

  async function loop() {
    let lastPrune = 0;
    while (!isStopping()) {
      if (Date.now() - lastPrune > 10 * 60_000) {
        lastPrune = Date.now();
        await supabase.rpc('prune_oauth_states');
      }
      const { data, error } = await supabase.rpc('claim_next_publication');
      if (error) { log('claim_next_publication failed:', error.message); await sleep(pollMs * 3); continue; }
      const pub = data?.[0];
      if (!pub) { await sleep(pollMs); continue; }
      log(`[post ${pub.id}] posting clip ${pub.clip_id}`);
      try {
        await handle(pub);
        log(`[post ${pub.id}] done`);
      } catch (err) {
        log(`[post ${pub.id}] failed:`, err.message);
        await update(pub.id, { status: 'failed', error: err.message.slice(0, 1000) });
      }
    }
  }

  return loop();
}
