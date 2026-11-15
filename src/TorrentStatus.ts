import type { RencodableData } from 'python-rencode';

import type { Awaitable } from './utils/Awaitable.js';

/**
 * Deluge ^1.0.0 uses version 0 (default)
 * Deluge ^2.0.0 uses version 1
 */
export type ProtocolVersion = 0 | 1;

/** Values of the `state` status field in Deluge 1.x. */
export type TorrentStateV0 =
  | 'Allocating'
  | 'Checking'
  | 'Downloading'
  | 'Seeding'
  | 'Paused'
  | 'Error'
  | 'Queued';

/** Values of the `state` status field in Deluge 2.x. */
export type TorrentStateV1 = TorrentStateV0 | 'Moving';

/** One element of the `files` and `orig_files` status fields. */
export type TorrentFile = {
  index: number;
  path: string;
  /** Bytes */
  size: number;
  /** Byte offset of the file within the torrent */
  offset: number;
};

/** One element of the `peers` status field. */
export type TorrentPeer = {
  client: string;
  /** Two-letter country code, or `''` if unknown */
  country: string;
  /** Bytes per second */
  down_speed: number;
  /** `host:port` */
  ip: string;
  /** 0 to 1 */
  progress: number;
  /** libtorrent's seed flag bit: non-zero if the peer is a seed */
  seed: number;
  /** Bytes per second */
  up_speed: number;
};

/**
 * One element of the `trackers` status field.
 *
 * Deluge usually passes along libtorrent's whole announce entry (1.x with
 * libtorrent >= 0.15, and 2.x), so more keys than `url` and `tier` may be
 * present. Which ones depends on the libtorrent version. After trackers are
 * replaced with `set_torrent_trackers`, it holds the dicts that were sent.
 */
export type TorrentTracker = {
  url: string;
  tier: number;
  [key: string]: RencodableData;
};

// Field lists checked against `deluge/core/torrent.py` of every tag from
// deluge-1.3.0 to deluge-2.2.0. The 2.x list is the same in all 2.x releases.

/** Status fields present in both Deluge 1.x and 2.x. */
type TorrentStatusCommon = {
  /** Seconds */
  active_time: number;
  /** Bytes */
  all_time_download: number;
  comment: string;
  distributed_copies: number;
  /** Bytes per second */
  download_payload_rate: number;
  /**
   * Seconds; 0 when not downloading (or seeding towards a stop ratio).
   * Deluge 1.x may return a fraction; 2.x returns whole seconds, and -1 when
   * longer than a year.
   */
  eta: number;
  file_priorities: number[];
  /** Per-file progress, 0 to 1 */
  file_progress: number[];
  files: TorrentFile[];
  hash: string;
  is_auto_managed: boolean;
  is_finished: boolean;
  is_seed: boolean;
  max_connections: number;
  /** KiB per second; -1 means unlimited */
  max_download_speed: number;
  max_upload_slots: number;
  /** KiB per second; -1 means unlimited */
  max_upload_speed: number;
  message: string;
  /** Since Deluge 1.3.2 */
  move_completed: boolean;
  /** Since Deluge 1.3.2 */
  move_completed_path: string;
  /** @deprecated Use `move_completed` */
  move_on_completed: boolean;
  /** @deprecated Use `move_completed_path` */
  move_on_completed_path: string;
  name: string;
  /** Seconds */
  next_announce: number;
  num_files: number;
  num_peers: number;
  num_pieces: number;
  num_seeds: number;
  paused: boolean;
  peers: TorrentPeer[];
  /** Bytes */
  piece_length: number;
  prioritize_first_last: boolean;
  private: boolean;
  /** Percent, 0 to 100 */
  progress: number;
  /** Queue position; -1 when not queued */
  queue: number;
  /** -1 before anything was downloaded */
  ratio: number;
  remove_at_ratio: boolean;
  save_path: string;
  seed_rank: number;
  /** Seconds */
  seeding_time: number;
  /** -1 means infinity. Since Deluge 1.3.2 */
  seeds_peers_ratio: number;
  state: TorrentStateV0;
  stop_at_ratio: boolean;
  stop_ratio: number;
  /** Seconds since epoch */
  time_added: number;
  /** Bytes */
  total_done: number;
  /** Bytes */
  total_payload_download: number;
  /** Bytes */
  total_payload_upload: number;
  total_peers: number;
  total_seeds: number;
  /** Bytes */
  total_size: number;
  /** Bytes */
  total_uploaded: number;
  /** Bytes */
  total_wanted: number;
  tracker: string;
  tracker_host: string;
  /** Deluge 1.x prefixes it with the tracker host: `host: status` */
  tracker_status: string;
  trackers: TorrentTracker[];
  /** Bytes per second */
  upload_payload_rate: number;
};

/** Every torrent status field built into Deluge 1.x (protocol version 0). */
export type TorrentStatusV0 = TorrentStatusCommon & {
  /** Compact allocation */
  compact: boolean;
};

/** Every torrent status field built into Deluge 2.x (protocol version 1). */
export type TorrentStatusV1 = Omit<
  TorrentStatusCommon,
  'state' | 'save_path'
> & {
  auto_managed: boolean;
  /** Seconds since epoch */
  completed_time: number;
  creator: string;
  download_location: string;
  /** Seconds */
  finished_time: number;
  /** Seconds since epoch; 0 if never seen */
  last_seen_complete: number;
  orig_files: TorrentFile[];
  owner: string;
  /**
   * Per-piece state: 0 missing, 1 available from a peer, 2 downloading,
   * 3 completed. `null` without metadata or while seeding.
   */
  pieces: number[] | null;
  prioritize_first_last_pieces: boolean;
  /** @deprecated Use `download_location` */
  save_path: string;
  seed_mode: boolean;
  sequential_download: boolean;
  shared: boolean;
  state: TorrentStateV1;
  storage_mode: 'sparse' | 'allocate';
  super_seeding: boolean;
  /** Bytes */
  total_remaining: number;
  /** Seconds; -1 if never */
  time_since_download: number;
  /** Seconds; -1 if never */
  time_since_transfer: number;
  /** Seconds; -1 if never */
  time_since_upload: number;
};

/** Every torrent status field built into the Deluge version that speaks `V`. */
export type TorrentStatus<V extends ProtocolVersion> = V extends 1
  ? TorrentStatusV1
  : TorrentStatusV0;

/** Values of the `state` status field in the Deluge version that speaks `V`. */
export type TorrentState<V extends ProtocolVersion> = V extends 1
  ? TorrentStateV1
  : TorrentStateV0;

type FilterValue<T extends string> = Awaitable<T | readonly T[]>;

/**
 * `filter_dict` of `get_torrents_status`. Each value is one string or a list
 * of them; a torrent matches when its field equals any of them, and all
 * fields must match. An empty object matches every torrent.
 */
export type TorrentFilter<V extends ProtocolVersion> = {
  /** Torrent ids */
  id?: FilterValue<string>;
  /** `'Active'` matches torrents that are transferring data */
  state?: FilterValue<TorrentState<V> | 'Active'>;
  /** Other filters registered with the filter manager, e.g. `label` */
  [field: string]: FilterValue<string> | undefined;
};

/** A status field name built into the Deluge version that speaks `V`. */
export type TorrentStatusKey<V extends ProtocolVersion> =
  keyof TorrentStatus<V> & string;

/**
 * Status fields added by Deluge plugins, mapping field name to value type.
 *
 * Plugins add fields with `register_status_field`. Pass a map of the ones you
 * use as the second type argument of `DelugeRPC`. To accept any field name,
 * pass `Record<string, RencodableData>`.
 *
 * Plugin fields are optional in results: Deluge leaves out a requested
 * field that no enabled plugin registered, without an error.
 */
export type PluginStatusFields = { [field: string]: RencodableData };

/** Status field added by the Label plugin that ships with Deluge. */
export type LabelPluginStatusFields = {
  /** Label id, `''` when the torrent has no label */
  label: string;
};

/**
 * A status field name that can be requested: built into Deluge `V` or added
 * by a plugin in `P`.
 */
export type StatusKey<V extends ProtocolVersion, P extends PluginStatusFields> =
  TorrentStatusKey<V> | (keyof P & string);

// Requested fields: built-in ones as they are, plugin ones optional because
// Deluge omits them while their plugin is disabled. Built-in fields win over
// plugin fields of the same name, so a catch-all
// `Record<string, RencodableData>` does not erase their types.
type Fields<
  V extends ProtocolVersion,
  P extends PluginStatusFields,
  K extends PropertyKey,
> = Pick<TorrentStatus<V>, K & keyof TorrentStatus<V>> & {
  [F in Exclude<K, keyof TorrentStatus<V>>]?: P[F & keyof P];
};

type Flatten<T> = { [F in keyof T]: T[F] };

/**
 * Status of one torrent as returned for a request of the fields `K`.
 *
 * Deluge returns every field when the list of keys is empty, so `K = never`
 * gives every built-in field plus the plugin fields in `P`. Plugin fields are
 * optional, since Deluge leaves them out while their plugin is disabled. With
 * `diff`
 * Deluge only sends the fields that changed since the previous call, so every
 * field is optional.
 */
export type TorrentStatusResult<
  V extends ProtocolVersion,
  P extends PluginStatusFields,
  K extends StatusKey<V, P>,
  Diff extends boolean = false,
> = Flatten<
  (
    [K] extends [never]
      ? TorrentStatus<V> & Partial<Omit<P, keyof TorrentStatus<V>>>
      : Fields<V, P, K>
  ) extends infer S
    ? true extends Diff
      ? Partial<S>
      : S
    : never
>;

/** Keyword options of `get_torrent_status` and `get_torrents_status`. */
export type TorrentStatusOptions<Diff extends boolean> = {
  /** Only return fields that changed since the last call */
  diff?: Awaitable<Diff>;
};
