<?php
// SPDX-License-Identifier: GPL-3.0-only
// The Patchroom hub: the songs, racks and modules Patchroom players share on sodwave.com.
//
// It uses the same Sodwave account as the Kraken hub: the people, their sessions, their XP and the settings
// (config.php) come from kraken/api, through its lib.php. Nothing of the Kraken hub is changed: Patchroom keeps what
// is shared in its own tables (pr_*), made here by themselves on first use (no phpMyAdmin step).
//
// index.php?r=ROUTE, JSON in and out. The game sends its session as "Authorization: Bearer …".
// Reading needs no account: ping, items, item, data. Signing in: login (an email gets a 6-digit code and a link),
// login_code, login_wait, approve (the link's page), logout. Members: me (read, save), publish, edit, delete, like,
// unlike, report. Moderators (the Kraken hub's 'admins'): items?reported=1, admin (hide, restore, delete).
declare(strict_types=1);
define('KRAKEN_HUB', true);

// the Kraken hub's settings, wherever its install put them
if (!getenv('KRAKEN_HUB_CONFIG')) {
  foreach ([dirname(__DIR__, 2) . '/kraken-hub-config.php', dirname(__DIR__, 3) . '/kraken-hub-config.php', dirname(__DIR__, 2) . '/kraken/api/config.php'] as $p) {
    if (is_file($p)) { putenv('KRAKEN_HUB_CONFIG=' . $p); break; }
  }
}
$lib = getenv('PATCHROOM_HUB_LIB') ?: dirname(__DIR__, 2) . '/kraken/api/lib.php';
if (!is_file($lib)) {
  http_response_code(503);
  header('Content-Type: application/json; charset=utf-8');
  echo '{"error":"not_configured"}';
  exit;
}
require $lib;
hub_errors();

const PR_VERSION = 1;
const PR_KINDS = ['song', 'rack', 'module'];
const PR_MAX_MODULES = 4000;

const PR_GET = ['ping', 'items', 'item', 'data', 'me'];
const PR_POST = ['login', 'login_code', 'login_wait', 'approve', 'logout', 'me', 'publish', 'edit', 'delete', 'like', 'unlike', 'report', 'admin'];

// ------------------------------------------------------------------------------------------------- the tables ---
// made once, the first time anything asks (a missing table is the only thing that makes this run)
function pr_tables(): void {
  try { db()->query('SELECT 1 FROM pr_reports LIMIT 0'); return; } catch (PDOException $e) {}
  $t = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
  q("CREATE TABLE IF NOT EXISTS pr_items (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT, user_id INT UNSIGNED NOT NULL,
    kind VARCHAR(8) NOT NULL, title VARCHAR(80) NOT NULL, description TEXT NOT NULL, genre VARCHAR(40) NOT NULL DEFAULT '',
    tags VARCHAR(255) NOT NULL DEFAULT '', youtube CHAR(11) NULL, modules SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    size INT NOT NULL DEFAULT 0, data_hash CHAR(64) NOT NULL DEFAULT '', game VARCHAR(16) NOT NULL DEFAULT '',
    likes INT NOT NULL DEFAULT 0, downloads INT NOT NULL DEFAULT 0, reports INT NOT NULL DEFAULT 0,
    status VARCHAR(10) NOT NULL DEFAULT 'visible', hidden_reason VARCHAR(16) NULL, xp_given TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL,
    PRIMARY KEY (id), KEY k_status_created (status, created_at), KEY k_user (user_id, data_hash), KEY k_kind (kind), KEY k_likes (likes),
    CONSTRAINT fk_pr_item_user FOREIGN KEY (user_id) REFERENCES hub_users (id) ON DELETE CASCADE)$t");
  q("CREATE TABLE IF NOT EXISTS pr_item_data (
    item_id INT UNSIGNED NOT NULL, data MEDIUMTEXT NOT NULL, PRIMARY KEY (item_id),
    CONSTRAINT fk_pr_data_item FOREIGN KEY (item_id) REFERENCES pr_items (id) ON DELETE CASCADE)$t");
  q("CREATE TABLE IF NOT EXISTS pr_likes (
    user_id INT UNSIGNED NOT NULL, item_id INT UNSIGNED NOT NULL, xp_owner TINYINT(1) NOT NULL DEFAULT 0, xp_liker TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL, PRIMARY KEY (user_id, item_id), KEY k_item (item_id, created_at),
    CONSTRAINT fk_pr_like_user FOREIGN KEY (user_id) REFERENCES hub_users (id) ON DELETE CASCADE,
    CONSTRAINT fk_pr_like_item FOREIGN KEY (item_id) REFERENCES pr_items (id) ON DELETE CASCADE)$t");
  q("CREATE TABLE IF NOT EXISTS pr_downloads (
    item_id INT UNSIGNED NOT NULL, who CHAR(64) NOT NULL, day DATE NOT NULL, PRIMARY KEY (item_id, who, day),
    CONSTRAINT fk_pr_dl_item FOREIGN KEY (item_id) REFERENCES pr_items (id) ON DELETE CASCADE)$t");
  q("CREATE TABLE IF NOT EXISTS pr_reports (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT, item_id INT UNSIGNED NOT NULL, user_id INT UNSIGNED NOT NULL, reason VARCHAR(16) NOT NULL,
    note VARCHAR(300) NOT NULL DEFAULT '', resolved TINYINT(1) NOT NULL DEFAULT 0, created_at DATETIME NOT NULL,
    PRIMARY KEY (id), UNIQUE KEY uq_item_user (item_id, user_id), KEY k_resolved (resolved, created_at),
    CONSTRAINT fk_pr_rep_item FOREIGN KEY (item_id) REFERENCES pr_items (id) ON DELETE CASCADE,
    CONSTRAINT fk_pr_rep_user FOREIGN KEY (user_id) REFERENCES hub_users (id) ON DELETE CASCADE)$t");
  // (the Kraken hub makes this one on first use too: a hub installed before it may not have it yet)
  q("CREATE TABLE IF NOT EXISTS hub_login_waits (
    token_hash CHAR(64) NOT NULL, wait_hash CHAR(64) NOT NULL, code_hash CHAR(64) NOT NULL, email VARCHAR(190) NOT NULL,
    tries TINYINT UNSIGNED NOT NULL DEFAULT 0, approved TINYINT(1) NOT NULL DEFAULT 0, claimed TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL, expires_at DATETIME NOT NULL,
    PRIMARY KEY (token_hash), UNIQUE KEY uq_wait (wait_hash), KEY k_email (email), KEY k_expires (expires_at))$t");
}

// ------------------------------------------------------------------------------------------------- what is shown ---
// a person as others see them: the name they chose, else "Member #id" (never any part of an email)
function pr_person(array $r, string $p, ?array $me): array {
  $id = (int) $r[$p . 'id'];
  $mine = $me && ((int) $me['id'] === $id || is_admin($me));
  $lv = level_of((int) $r[$p . 'xp']);
  return ['id' => $id, 'name' => ((int) $r[$p . 'named'] || $mine) ? $r[$p . 'name'] : 'Member #' . $id, 'country' => $r[$p . 'country'],
    'level' => ['level' => $lv['level'], 'name' => $lv['name']]];
}
const PR_CARD = 'SELECT i.id, i.kind, i.title, i.description, i.genre, i.tags, i.youtube, i.modules, i.size, i.game, i.likes, i.downloads, i.reports,
  i.status, i.hidden_reason, i.created_at, i.updated_at, i.user_id, u.id AS u_id, u.name AS u_name, u.named AS u_named, u.country AS u_country,
  u.xp AS u_xp, u.banned AS u_banned FROM pr_items i JOIN hub_users u ON u.id = i.user_id';
function pr_card(array $r, ?array $me, bool $full = false): array {
  $desc = (string) $r['description'];
  $c = ['id' => (int) $r['id'], 'kind' => $r['kind'], 'title' => $r['title'],
    'description' => $full ? $desc : (mb_strlen($desc) > 220 ? rtrim(mb_substr($desc, 0, 217)) . '…' : $desc),
    'genre' => $r['genre'], 'tags' => array_values(array_filter(explode(',', $r['tags']))), 'youtube' => $r['youtube'],
    'modules' => (int) $r['modules'], 'size' => (int) $r['size'], 'game' => $r['game'], 'likes' => (int) $r['likes'], 'downloads' => (int) $r['downloads'],
    'created_at' => iso($r['created_at']), 'user' => pr_person($r, 'u_', $me), 'liked' => false,
    'mine' => $me !== null && (int) $r['user_id'] === (int) $me['id']];
  if ($me && ($c['mine'] || is_admin($me))) { $c['status'] = $r['status']; $c['hidden_reason'] = $r['hidden_reason']; }
  if ($me && is_admin($me)) $c['reports'] = (int) $r['reports'];
  return $c;
}
function pr_cards(array $rows, ?array $me): array {
  $out = array_map(fn ($r) => pr_card($r, $me), $rows);
  if ($me && $out) {
    $ids = array_column($out, 'id');
    $liked = array_flip(array_map('intval', array_column(all('SELECT item_id FROM pr_likes WHERE user_id = ? AND item_id IN ('
      . implode(',', array_fill(0, count($ids), '?')) . ')', array_merge([$me['id']], $ids)), 'item_id')));
    foreach ($out as &$c) $c['liked'] = isset($liked[$c['id']]);
  }
  return $out;
}
// an item this visitor may see: visible, or theirs, or any but a private one for a moderator
function pr_row(int $id, ?array $me): array {
  $r = one(PR_CARD . ' WHERE i.id = ?', [$id]);
  if (!$r) fail('not_found', 404);
  $mine = $me && (int) $r['user_id'] === (int) $me['id'];
  if ($r['status'] === 'private' && !$mine) fail('not_found', 404);
  if (!($r['status'] === 'visible' && !$r['u_banned']) && !($mine || is_admin($me))) fail('not_found', 404);
  return $r;
}
function pr_like_str(string $s): string { return str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $s); }

// ------------------------------------------------------------------------------------------------- reading ---
function pr_ping(): void {
  $url = fn ($k) => preg_match('~^https?://~', (string) cfg($k)) ? (string) cfg($k) : null;
  send_json(['ok' => true, 'hub' => 'patchroom', 'version' => PR_VERSION, 'kinds' => PR_KINDS, 'limits' => ['data' => MAX_DATA],
    'privacy_url' => $url('privacy_url'), 'terms_url' => $url('terms_url')]);
}

// the feeds: kind, q (search), user, mine=1 (all of mine, private ones too), reported=1 (moderators); sort trending |
// new | top; page, limit
function pr_items(): void {
  $me = current_user();
  $where = [];
  $args = [];
  if (int_param('mine') === 1) {
    $me = need_user();
    $where[] = 'i.user_id = ?'; $args[] = $me['id'];
  } elseif (int_param('reported') === 1) {
    $me = need_admin();
    $where[] = "(i.reports > 0 OR i.status = 'hidden') AND i.status <> 'private'";
  } else {
    $where[] = "i.status = 'visible'"; $where[] = 'u.banned = 0';
  }
  $kind = str_param('kind', 8);
  if ($kind !== '') { if (!in_array($kind, PR_KINDS, true)) fail('bad_kind'); $where[] = 'i.kind = ?'; $args[] = $kind; }
  if (($uid = int_param('user')) > 0) { $where[] = 'i.user_id = ?'; $args[] = $uid; }
  if (($s = str_param('q', 80)) !== '') {
    $like = '%' . pr_like_str($s) . '%';
    $where[] = '(i.title LIKE ? OR i.description LIKE ? OR i.tags LIKE ? OR i.genre LIKE ? OR (u.named = 1 AND u.name LIKE ?))';
    array_push($args, $like, $like, $like, $like, $like);
  }
  $sort = str_param('sort', 10) ?: 'trending';
  $limit = max(1, min(48, int_param('limit', 24)));
  $offset = max(0, min(10000, int_param('page', 0) * $limit));
  $join = '';
  if ($sort === 'trending') {
    // each like weighs less as it gets older (half after about two days); a new item shines a little on its own
    $join = ' LEFT JOIN (SELECT item_id, SUM(EXP(-TIMESTAMPDIFF(MINUTE, created_at, UTC_TIMESTAMP()) / 4320)) AS s FROM pr_likes
      WHERE created_at > UTC_TIMESTAMP() - INTERVAL 30 DAY GROUP BY item_id) tr ON tr.item_id = i.id';
    $order = 'COALESCE(tr.s, 0) + 0.02 * LEAST(i.downloads, 100) * EXP(-TIMESTAMPDIFF(MINUTE, i.created_at, UTC_TIMESTAMP()) / 10080)
      + EXP(-TIMESTAMPDIFF(MINUTE, i.created_at, UTC_TIMESTAMP()) / 2880) DESC, i.id DESC';
  } elseif ($sort === 'new') $order = 'i.created_at DESC, i.id DESC';
  elseif ($sort === 'top') $order = 'i.likes DESC, i.downloads DESC, i.id DESC';
  else fail('bad_sort');
  $rows = all(PR_CARD . $join . ' WHERE ' . implode(' AND ', $where) . " ORDER BY $order LIMIT " . ($limit + 1) . " OFFSET $offset", $args);
  send_json(['items' => pr_cards(array_slice($rows, 0, $limit), $me), 'more' => count($rows) > $limit]);
}

function pr_item(): void {
  $me = current_user();
  $r = pr_row(int_param('id'), $me);
  $c = pr_cards([$r], $me)[0];
  $c['description'] = (string) $r['description'];
  $c['updated_at'] = iso($r['updated_at']);
  $c['more'] = pr_cards(all(PR_CARD . " WHERE i.user_id = ? AND i.id <> ? AND i.status = 'visible' ORDER BY i.likes DESC, i.created_at DESC LIMIT 4",
    [$r['user_id'], $r['id']]), $me);
  if ($me && is_admin($me)) $c['report_list'] = all('SELECT r.reason, r.note, r.resolved, r.created_at FROM pr_reports r WHERE r.item_id = ? ORDER BY r.id DESC LIMIT 50', [$r['id']]);
  send_json(['item' => $c]);
}

// the data itself, exactly as published (the game reads its numbers as they are); dl=1: a download, counted once a
// day per person or address, and worth a little XP to its creator
function pr_data(): void {
  $me = current_user();
  $r = pr_row(int_param('id'), $me);
  $id = (int) $r['id'];
  if (int_param('dl') === 1) {
    rate('download_ip', client_ip());
    if (q('INSERT IGNORE INTO pr_downloads (item_id, who, day) VALUES (?, ?, UTC_DATE())', [$id, blur($me ? 'u:' . $me['id'] : 'ip:' . client_ip())])->rowCount() === 1) {
      q('UPDATE pr_items SET downloads = downloads + 1 WHERE id = ?', [$id]);
      $owner = (int) $r['user_id'];
      if (!$me || (int) $me['id'] !== $owner) {
        $left = XP_DOWNLOAD_CAP - xp_today($owner, ['download']);
        if ($left > 0) award($owner, min(XP_DOWNLOAD, $left), 'download', null, $me['id'] ?? null);
      }
    }
  }
  $data = val('SELECT data FROM pr_item_data WHERE item_id = ?', [$id]);
  if ($data === null) fail('not_found', 404);
  header('X-Patchroom-Kind: ' . $r['kind']);
  send_json((string) $data);
}

// ------------------------------------------------------------------------------------------------- signing in ---
// the address of the page the email's link opens (from config.php's site_url, never from the request's Host)
function pr_page(string $file): string {
  $site = (string) cfg('site_url');
  $origin = preg_match('~^(https?://[^/]+)~i', $site, $m) ? $m[1] : '';
  $dir = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/patchroom/api/index.php'))), '/');
  return $origin . $dir . '/' . $file;
}
// an email gets a 6-digit code (typed in the game) and a link (opened anywhere, it signs the game in too); the answer
// is the same whether the address has an account or not
function pr_login(): void {
  $b = body();
  $email = strtolower(text($b->email ?? '', 190));
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('bad_email');
  rate('login_ip', client_ip());
  rate('login_email', $email);
  $token = bin2hex(random_bytes(32));
  $wait = bin2hex(random_bytes(32));
  $code = sprintf('%06d', random_int(0, 999999));
  q('INSERT INTO hub_login_tokens (email, token_hash, created_at, expires_at) VALUES (?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL 15 MINUTE)', [$email, hash('sha256', $token)]);
  q('INSERT INTO hub_login_waits (token_hash, wait_hash, code_hash, email, created_at, expires_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL 15 MINUTE)',
    [hash('sha256', $token), hash('sha256', $wait), hash('sha256', $email . '|' . $code), $email]);
  if (mt_rand(1, 50) === 1) {
    q('DELETE FROM hub_login_tokens WHERE expires_at < UTC_TIMESTAMP() - INTERVAL 1 DAY');
    q('DELETE FROM hub_login_waits WHERE expires_at < UTC_TIMESTAMP() - INTERVAL 1 DAY');
  }
  $link = pr_page('connect.html') . '#' . $token;          // (after #: never sent to any server, never in a log)
  $sp = substr($code, 0, 3) . ' ' . substr($code, 3);
  $fr = ($b->lang ?? '') === 'fr';
  $subject = $fr ? "Ton code Patchroom : $sp" : "Your Patchroom code: $sp";
  $text = $fr
    ? "Bonjour,\n\nTape ce code dans Patchroom pour te connecter à ton compte Sodwave :\n\n    $sp\n\nOu ouvre ce lien, sur n'importe quel appareil : Patchroom se connecte tout seul.\n\n$link\n\nLe code et le lien sont valables 15 minutes, une seule fois. C'est le même compte que le hub Kraken.\n\nSi tu n'as rien demandé, ignore ce message : personne ne peut se connecter sans ce code ou ce lien.\n\nPatchroom, par Sodwave"
    : "Hello,\n\nType this code in Patchroom to sign in to your Sodwave account:\n\n    $sp\n\nOr open this link, on any device: Patchroom signs in by itself.\n\n$link\n\nThe code and the link work for 15 minutes, once. It is the same account as the Kraken hub.\n\nIf you did not ask for it, ignore this message: nobody can sign in without this code or this link.\n\nPatchroom, by Sodwave";
  $sent = cfg('dev_return_link') ? true : pr_mail($email, $subject, $text);
  if (!$sent) fail('mail_failed', 502);
  $out = ['ok' => true, 'wait' => $wait];
  if (cfg('dev_return_link')) { $out['dev_link'] = $link; $out['dev_code'] = $code; }
  send_json($out);
}
// sent like the Kraken hub's emails (its SMTP settings), from "Patchroom" (the mailbox stays the hub's)
function pr_mail(string $to, string $subject, string $text): bool {
  $from = (string) cfg('mail_from');
  if (!filter_var($from, FILTER_VALIDATE_EMAIL)) { error_log('patchroom hub: mail_from is not set in config.php'); return false; }
  $subject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
  if ((string) cfg('smtp_host') !== '' && (string) cfg('smtp_pass') !== '') return pr_smtp($from, 'Patchroom', $to, $subject, $text);
  $headers = ['From' => "Patchroom <$from>", 'Reply-To' => $from, 'MIME-Version' => '1.0', 'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => '8bit', 'X-Mailer' => 'Patchroom hub'];
  try { return mail($to, $subject, $text, $headers, '-f' . $from); }
  catch (Throwable $e) { error_log('patchroom hub: mail: ' . $e->getMessage()); return false; }
}
// one message through the mailbox's SMTP server (465: TLS from the start; 587: STARTTLS), AUTH LOGIN; the log never
// gets the password
function pr_smtp(string $from, string $name, string $to, string $subject, string $text): bool {
  $host = (string) cfg('smtp_host');
  $port = (int) (cfg('smtp_port') ?: 465);
  $user = (string) (cfg('smtp_user') ?: $from);
  $tls_now = $port === 465;
  $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $host]]);
  $s = @stream_socket_client(($tls_now ? 'ssl://' : 'tcp://') . $host . ':' . $port, $errno, $err, 15, STREAM_CLIENT_CONNECT, $ctx);
  if (!$s) { error_log("patchroom hub: smtp: no connection to $host:$port ($err)"); return false; }
  stream_set_timeout($s, 20);
  $step = function (?string $line, array $want, string $what) use ($s): bool {
    if ($line !== null && fwrite($s, $line . "\r\n") === false) { error_log("patchroom hub: smtp: $what: write failed"); return false; }
    $code = 0; $msg = '';
    while (($l = fgets($s, 2048)) !== false) {
      $msg .= $l; $code = (int) substr($l, 0, 3);
      if (strlen($l) < 4 || $l[3] !== '-') break;
    }
    if (!in_array($code, $want, true)) { error_log("patchroom hub: smtp: $what: " . trim($msg ?: 'no answer')); return false; }
    return true;
  };
  $me = parse_url((string) cfg('site_url'), PHP_URL_HOST) ?: 'localhost';
  $ok = $step(null, [220], 'greeting') && $step("EHLO $me", [250], 'EHLO');
  if ($ok && !$tls_now) {
    $ok = $step('STARTTLS', [220], 'STARTTLS');
    if ($ok && !stream_socket_enable_crypto($s, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) { error_log('patchroom hub: smtp: STARTTLS failed'); $ok = false; }
    $ok = $ok && $step("EHLO $me", [250], 'EHLO');
  }
  $ok = $ok && $step('AUTH LOGIN', [334], 'AUTH') && $step(base64_encode($user), [334], 'AUTH user')
    && $step(base64_encode((string) cfg('smtp_pass')), [235], 'AUTH password')
    && $step("MAIL FROM:<$from>", [250], 'MAIL FROM') && $step("RCPT TO:<$to>", [250, 251], 'RCPT TO') && $step('DATA', [354], 'DATA');
  if ($ok) {
    $domain = substr((string) strrchr($from, '@'), 1);
    $head = 'Date: ' . date(DATE_RFC2822) . "\r\nFrom: $name <$from>\r\nTo: <$to>\r\nReply-To: $from\r\nSubject: $subject\r\n"
      . 'Message-ID: <' . bin2hex(random_bytes(12)) . "@$domain>\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\n"
      . "Content-Transfer-Encoding: base64\r\nX-Mailer: Patchroom hub\r\n";
    $ok = $step($head . "\r\n" . chunk_split(base64_encode($text), 76, "\r\n") . '.', [250], 'message');
  }
  @fwrite($s, "QUIT\r\n");
  fclose($s);
  return $ok;
}
// the account of an email (made at its first sign-in) and a new session for the game: what every way in answers
function pr_sign_in(string $email): void {
  $u = one('SELECT * FROM hub_users WHERE email = ?', [$email]);
  $created = false;
  if (!$u) {
    q('INSERT INTO hub_users (email, name, created_at) VALUES (?, ?, UTC_TIMESTAMP())', [$email, auto_name($email)]);
    $u = one('SELECT * FROM hub_users WHERE email = ?', [$email]);
    $created = true;
  }
  $session = bin2hex(random_bytes(32));
  q('INSERT INTO hub_sessions (user_id, token_hash, created_at, last_used, expires_at) VALUES (?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL 180 DAY)',
    [$u['id'], hash('sha256', $session)]);
  send_json(['token' => $session, 'created' => $created, 'me' => pr_me_of($u)]);
}
// the code of the email, typed in the game (5 tries, then a new email)
function pr_login_code(): void {
  rate('exchange_ip', client_ip());
  $b = body();
  $wait = $b->wait ?? '';
  $code = preg_replace('/\D+/', '', (string) ($b->code ?? ''));
  if (!is_string($wait) || !preg_match('/^[a-f0-9]{64}$/', $wait) || strlen($code) !== 6) fail('bad_code');
  $w = one('SELECT * FROM hub_login_waits WHERE wait_hash = ? AND claimed = 0 AND expires_at > UTC_TIMESTAMP()', [hash('sha256', $wait)]);
  if (!$w) fail('expired');
  if ((int) $w['tries'] >= 5) fail('code_tries', 429);
  if (!hash_equals($w['code_hash'], hash('sha256', $w['email'] . '|' . $code))) {
    q('UPDATE hub_login_waits SET tries = tries + 1 WHERE token_hash = ?', [$w['token_hash']]);
    fail('bad_code');
  }
  if (q('UPDATE hub_login_waits SET claimed = 1 WHERE token_hash = ? AND claimed = 0', [$w['token_hash']])->rowCount() !== 1) fail('expired');
  q('UPDATE hub_login_tokens SET used_at = COALESCE(used_at, UTC_TIMESTAMP()) WHERE token_hash = ?', [$w['token_hash']]);
  pr_sign_in($w['email']);
}
// the game, every few seconds while it waits: still waiting, or the link was opened (anywhere): signed in
function pr_login_wait(): void {
  rate('wait_ip', client_ip());
  $wait = body()->wait ?? '';
  if (!is_string($wait) || !preg_match('/^[a-f0-9]{64}$/', $wait)) fail('expired');
  $w = one('SELECT * FROM hub_login_waits WHERE wait_hash = ? AND claimed = 0 AND expires_at > UTC_TIMESTAMP() - INTERVAL 5 MINUTE', [hash('sha256', $wait)]);
  if (!$w) fail('expired');
  if (!$w['approved']) send_json(['waiting' => true]);
  if (q('UPDATE hub_login_waits SET claimed = 1 WHERE token_hash = ? AND claimed = 0', [$w['token_hash']])->rowCount() !== 1) fail('expired');
  pr_sign_in($w['email']);
}
// the email's link, opened in a browser (connect.html): the game that asked is let in; the browser itself is not
// signed in (nothing to keep there)
function pr_approve(): void {
  rate('exchange_ip', client_ip());
  $t = body()->token ?? '';
  if (!is_string($t) || !preg_match('/^[a-f0-9]{64}$/', $t)) fail('bad_token');
  $row = one('SELECT * FROM hub_login_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()', [hash('sha256', $t)]);
  if (!$row) fail('bad_token');
  if (q('UPDATE hub_login_tokens SET used_at = UTC_TIMESTAMP() WHERE id = ? AND used_at IS NULL', [$row['id']])->rowCount() !== 1) fail('bad_token');
  q('UPDATE hub_login_waits SET approved = 1 WHERE token_hash = ? AND claimed = 0', [hash('sha256', $t)]);
  send_json(['ok' => true]);
}
function pr_logout(): void {
  $t = bearer();
  if ($t) q('DELETE FROM hub_sessions WHERE token_hash = ?', [hash('sha256', $t)]);
  send_json(['ok' => true]);
}

// ------------------------------------------------------------------------------------------------- me ---
function pr_me_of(array $u): array {
  $lv = level_of((int) $u['xp']);
  $mine = (int) val("SELECT COUNT(*) FROM pr_items WHERE user_id = ?", [$u['id']]);
  return ['id' => (int) $u['id'], 'name' => $u['name'], 'named' => (bool) $u['named'], 'email' => $u['email'], 'level' => $lv,
    'admin' => is_admin($u), 'banned' => (bool) $u['banned'], 'items' => $mine,
    'today' => ['publishes' => count_today((int) $u['id'], 'publish'), 'publish_max' => XP_PUBLISH_PER_DAY]];
}
function pr_me(): void {
  $u = need_user();
  send_json(['me' => pr_me_of($u)]);
}
// the name others see (2 to 32 characters)
function pr_me_save(): void {
  $u = need_user();
  rate('profile_user', (string) $u['id']);
  $name = text(body()->name ?? '', 32);
  if (mb_strlen($name) < 2) fail('bad_name');
  q('UPDATE hub_users SET name = ?, named = 1 WHERE id = ?', [$name, $u['id']]);
  send_json(['me' => pr_me_of(one('SELECT * FROM hub_users WHERE id = ?', [$u['id']]))]);
}

// ------------------------------------------------------------------------------------------------- publishing ---
// what each kind must be (anything else is refused): a song or a rack is a Patchroom patch, a module is a module
// definition or a bundle of them
function pr_check(string $kind, $d): ?string {
  if (!is_object($d)) return 'bad_shape';
  if ($kind === 'song' || $kind === 'rack') {
    if (($d->format ?? '') !== 'modulaire-patch' || !is_int($d->version ?? null)) return 'bad_shape';
    if (!is_array($d->modules ?? null) || count($d->modules) < 1 || count($d->modules) > PR_MAX_MODULES) return 'bad_shape';
    if (!is_array($d->cables ?? null)) return 'bad_shape';
    foreach ($d->modules as $m) if (!is_object($m) || !is_string($m->type ?? null)) return 'bad_shape';
    return null;
  }
  if ($kind === 'module') {
    $f = $d->format ?? '';
    if ($f === 'modulaire-module') return is_string($d->id ?? null) ? null : 'bad_shape';
    if ($f === 'modulaire-bundle') {
      if (!is_array($d->modules ?? null) || !$d->modules || count($d->modules) > 64) return 'bad_shape';
      foreach ($d->modules as $m) if (!is_object($m) || ($m->format ?? '') !== 'modulaire-module') return 'bad_shape';
      return null;
    }
    return 'bad_shape';
  }
  return 'bad_kind';
}
function pr_modules_in(string $kind, object $d): int {
  if ($kind === 'module') return $d->format === 'modulaire-bundle' ? count($d->modules) : 1;
  return count($d->modules);
}
function pr_tag_field(array $tags): string { return $tags ? ',' . implode(',', $tags) . ',' : ''; }
// +50 the first time an item is shared with everyone, a few a day (the same count as the Kraken hub's)
function pr_publish_xp(array $u, int $id): array {
  if (count_today((int) $u['id'], 'publish') >= XP_PUBLISH_PER_DAY) return [];
  if (q('UPDATE pr_items SET xp_given = 1 WHERE id = ? AND xp_given = 0', [$id])->rowCount() !== 1) return [];
  return [['publish', award((int) $u['id'], XP_PUBLISH, 'publish', null, null, true)]];
}
function pr_respond(int $id, array $u, array $gained): void {
  $me = one('SELECT * FROM hub_users WHERE id = ?', [$u['id']]);
  $c = pr_card(one(PR_CARD . ' WHERE i.id = ?', [$id]), $me, true);
  send_json(['item' => $c, 'xp' => ['gained' => array_map(fn ($g) => ['reason' => $g[0], 'xp' => $g[1]], $gained),
    'total' => array_sum(array_column($gained, 1)), 'level' => level_of((int) $me['xp'])]]);
}
function pr_publish(): void {
  $u = need_member();
  rate('publish_user', (string) $u['id']);
  $b = body();
  $kind = is_string($b->kind ?? null) ? $b->kind : '';
  if (!in_array($kind, PR_KINDS, true)) fail('bad_kind');
  $data = $b->data ?? null;
  if (($err = pr_check($kind, $data))) fail($err);
  $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
  if ($json === false) fail('bad_json');
  if (strlen($json) > MAX_DATA) fail('too_large', 413, ['max' => MAX_DATA]);
  $title = text($b->title ?? '', 80);
  if (mb_strlen($title) < 1) fail('bad_title');
  $hash = hash('sha256', $kind . '|' . $json);
  if (val('SELECT id FROM pr_items WHERE user_id = ? AND data_hash = ?', [$u['id'], $hash])) fail('duplicate', 409);
  $yt = null;
  if (isset($b->youtube) && text($b->youtube, 300) !== '') { $yt = youtube_id(text($b->youtube, 300)); if (!$yt) fail('bad_youtube'); }
  $private = ($b->private ?? false) === true;
  $pdo = db();
  $pdo->beginTransaction();
  q('INSERT INTO pr_items (user_id, kind, title, description, genre, tags, youtube, modules, size, data_hash, game, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())',
    [$u['id'], $kind, $title, text($b->description ?? '', 2000, true), text($b->genre ?? '', 40), pr_tag_field(tags($b->tags ?? [])), $yt,
      min(pr_modules_in($kind, $data), 65535), strlen($json), $hash, text($b->game ?? '', 16), $private ? 'private' : 'visible']);
  $id = (int) $pdo->lastInsertId();
  q('INSERT INTO pr_item_data (item_id, data) VALUES (?, ?)', [$id, $json]);
  $gained = $private ? [] : pr_publish_xp($u, $id);
  $pdo->commit();
  pr_respond($id, $u, $gained);
}
// what is said about an item, and private or shared with everyone (its data stays as published)
function pr_edit(): void {
  $u = need_member();
  rate('edit_user', (string) $u['id']);
  $b = body();
  $r = one('SELECT * FROM pr_items WHERE id = ?', [id_of($b->id ?? 0)]);
  $mine = $r && (int) $r['user_id'] === (int) $u['id'];
  if (!$r || (!$mine && (!is_admin($u) || $r['status'] === 'private'))) fail('not_found', 404);
  $set = []; $args = []; $going = null;
  if (isset($b->private) && is_bool($b->private) && $mine) {
    if ($r['status'] === 'hidden') fail('hidden', 403);
    $going = $b->private ? 'private' : 'visible';
    if ($going !== $r['status']) { $set[] = 'status = ?'; $args[] = $going; } else $going = null;
  }
  if (isset($b->title)) { $t = text($b->title, 80); if ($t === '') fail('bad_title'); $set[] = 'title = ?'; $args[] = $t; }
  if (isset($b->description)) { $set[] = 'description = ?'; $args[] = text($b->description, 2000, true); }
  if (isset($b->genre)) { $set[] = 'genre = ?'; $args[] = text($b->genre, 40); }
  if (isset($b->tags)) { $set[] = 'tags = ?'; $args[] = pr_tag_field(tags($b->tags)); }
  if (property_exists($b, 'youtube')) {
    $raw = text($b->youtube ?? '', 300);
    $yt = $raw === '' ? null : youtube_id($raw);
    if ($raw !== '' && !$yt) fail('bad_youtube');
    $set[] = 'youtube = ?'; $args[] = $yt;
  }
  $gained = [];
  if ($set) {
    q('UPDATE pr_items SET ' . implode(', ', $set) . ', updated_at = UTC_TIMESTAMP() WHERE id = ?', array_merge($args, [$r['id']]));
    if ($mine && $going === 'visible') $gained = pr_publish_xp($u, (int) $r['id']);
  }
  pr_respond((int) $r['id'], $u, $gained);
}
function pr_delete(): void {
  $u = need_user();
  $r = one('SELECT * FROM pr_items WHERE id = ?', [id_of(body()->id ?? 0)]);
  if (!$r || ((int) $r['user_id'] !== (int) $u['id'] && (!is_admin($u) || $r['status'] === 'private'))) fail('not_found', 404);
  q('DELETE FROM pr_items WHERE id = ?', [$r['id']]);
  send_json(['ok' => true]);
}

// ------------------------------------------------------------------------------------------------- likes ---
// one like per person per item, never your own: +10 to its creator (from an account at least an hour old), +1 to the
// liker (20 a day at most); unliking takes back what the like gave
function pr_like(): void {
  $u = need_member();
  rate('like_user', (string) $u['id']);
  $r = one("SELECT i.* FROM pr_items i JOIN hub_users o ON o.id = i.user_id WHERE i.id = ? AND i.status = 'visible' AND o.banned = 0", [id_of(body()->id ?? 0)]);
  if (!$r) fail('not_found', 404);
  $owner = (int) $r['user_id'];
  if ($owner === (int) $u['id']) fail('self_like');
  $pdo = db();
  $pdo->beginTransaction();
  if (q('INSERT IGNORE INTO pr_likes (user_id, item_id, created_at) VALUES (?, ?, UTC_TIMESTAMP())', [$u['id'], $r['id']])->rowCount() === 1) {
    q('UPDATE pr_items SET likes = likes + 1 WHERE id = ?', [$r['id']]);
    $xo = old_enough($u) ? award($owner, XP_LIKE, 'like', null, (int) $u['id']) : 0;
    $xl = xp_today((int) $u['id'], ['like_given', 'like_given_back']) < XP_LIKE_GIVEN_CAP ? award((int) $u['id'], XP_LIKE_GIVEN, 'like_given', null, null, true) : 0;
    q('UPDATE pr_likes SET xp_owner = ?, xp_liker = ? WHERE user_id = ? AND item_id = ?', [$xo ? 1 : 0, $xl ? 1 : 0, $u['id'], $r['id']]);
  }
  $pdo->commit();
  send_json(['liked' => true, 'likes' => (int) val('SELECT likes FROM pr_items WHERE id = ?', [$r['id']])]);
}
function pr_unlike(): void {
  $u = need_member();
  rate('like_user', (string) $u['id']);
  $id = id_of(body()->id ?? 0);
  $pdo = db();
  $pdo->beginTransaction();
  $l = one('SELECT l.*, i.user_id AS owner FROM pr_likes l JOIN pr_items i ON i.id = l.item_id WHERE l.user_id = ? AND l.item_id = ? FOR UPDATE', [$u['id'], $id]);
  if ($l) {
    q('DELETE FROM pr_likes WHERE user_id = ? AND item_id = ?', [$u['id'], $id]);
    q('UPDATE pr_items SET likes = GREATEST(0, likes - 1) WHERE id = ?', [$id]);
    if ($l['xp_owner']) award((int) $l['owner'], -XP_LIKE, 'like_back', null, (int) $u['id']);
    if ($l['xp_liker']) award((int) $u['id'], -XP_LIKE_GIVEN, 'like_given_back', null, null, true);
  }
  $pdo->commit();
  send_json(['liked' => false, 'likes' => (int) (val('SELECT likes FROM pr_items WHERE id = ?', [$id]) ?? 0)]);
}

// ------------------------------------------------------------------------------------------------- moderation ---
// one report per person per item; reported by the hub's report_threshold people, an item is hidden until reviewed
function pr_report(): void {
  $u = need_member();
  rate('report_user', (string) $u['id']);
  $b = body();
  $reason = is_string($b->reason ?? null) && in_array($b->reason, REPORT_REASONS, true) ? $b->reason : fail('bad_reason');
  $r = one('SELECT * FROM pr_items WHERE id = ?', [id_of($b->id ?? 0)]);
  if (!$r || $r['status'] !== 'visible') fail('not_found', 404);
  if ((int) $r['user_id'] === (int) $u['id']) fail('self_report');
  if (q('INSERT IGNORE INTO pr_reports (item_id, user_id, reason, note, created_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())',
    [$r['id'], $u['id'], $reason, text($b->note ?? '', 300, true)])->rowCount() === 1) {
    q('UPDATE pr_items SET reports = reports + 1 WHERE id = ?', [$r['id']]);
    q("UPDATE pr_items SET status = 'hidden', hidden_reason = 'reports' WHERE id = ? AND status = 'visible' AND reports >= ?", [$r['id'], max(1, (int) cfg('report_threshold'))]);
  }
  send_json(['ok' => true]);
}
function pr_admin(): void {
  $me = need_admin();
  rate('admin_user', (string) $me['id']);
  $b = body();
  $act = is_string($b->action ?? null) ? $b->action : '';
  $id = id_of($b->id ?? 0);
  if (!val("SELECT id FROM pr_items WHERE id = ? AND status <> 'private'", [$id])) fail('not_found', 404);
  if ($act === 'hide') q("UPDATE pr_items SET status = 'hidden', hidden_reason = 'admin' WHERE id = ?", [$id]);
  elseif ($act === 'restore') {                                 // (reviewed: its reports closed)
    q("UPDATE pr_items SET status = 'visible', hidden_reason = NULL, reports = 0 WHERE id = ?", [$id]);
    q('UPDATE pr_reports SET resolved = 1 WHERE item_id = ?', [$id]);
  } elseif ($act === 'delete') q('DELETE FROM pr_items WHERE id = ?', [$id]);
  else fail('bad_action');
  send_json(['ok' => true]);
}

// ------------------------------------------------------------------------------------------------- the route ---
// (last: every constant above is defined by then)
$route = is_string($_GET['r'] ?? null) ? $_GET['r'] : '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') { http_response_code(204); exit; }
$routes = $method === 'POST' ? PR_POST : ($method === 'GET' ? PR_GET : []);
if (!in_array($route, $routes, true)) fail(in_array($route, array_merge(PR_GET, PR_POST), true) ? 'bad_method' : 'not_found', $routes ? 404 : 405);
pr_tables();
if ($method === 'GET') rate('read_ip', client_ip());
$fn = 'pr_' . $route . ($method === 'POST' && $route === 'me' ? '_save' : '');
$fn();
