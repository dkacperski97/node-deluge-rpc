// Compile-time checks of the torrent status types. `bun run lint` (tsc) is what
// verifies them; the test below only makes sure the file is picked up by bun.

import { expect, test } from 'bun:test';
import { Socket } from 'net';

import DelugeRPC, { isRPCError } from './DelugeRPC.js';
import type {
  LabelPluginStatusFields,
  RequestResult,
  TorrentStatusV0,
  TorrentStatusV1,
} from './DelugeRPC.js';
import type { RencodableData } from 'python-rencode';

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
function assertType<_T extends true>() {}

type Unwrap<R> = R extends { result: Promise<RequestResult<infer T>> }
  ? T
  : never;

// Never called: only the types of these functions matter.
function typeChecks(socket: Socket) {
  const v0 = DelugeRPC(socket);
  const v1 = DelugeRPC(socket, { protocolVersion: 1 });
  const unknownVersion = DelugeRPC(socket, {
    protocolVersion: 1 as 0 | 1,
  });
  const withLabel = DelugeRPC<1, LabelPluginStatusFields>(socket, {
    protocolVersion: 1,
  });
  const anyPlugin = DelugeRPC<1, Record<string, RencodableData>>(socket, {
    protocolVersion: 1,
  });

  // Only the requested fields come back
  const picked = v1.core.getTorrentsStatus({}, ['name', 'state', 'progress']);
  assertType<
    Equal<
      Unwrap<typeof picked>,
      {
        [id: string]: {
          name: string;
          state:
            | 'Allocating'
            | 'Checking'
            | 'Downloading'
            | 'Seeding'
            | 'Paused'
            | 'Error'
            | 'Queued'
            | 'Moving';
          progress: number;
        };
      }
    >
  >();

  // An empty list of keys returns every field
  const all = v1.core.getTorrentStatus('id', []);
  assertType<Equal<Unwrap<typeof all>, Flat<TorrentStatusV1>>>();
  const all0 = v0.core.getTorrentStatus('id', []);
  assertType<Equal<Unwrap<typeof all0>, Flat<TorrentStatusV0>>>();

  // Fields depend on the protocol version
  v1.core.getTorrentStatus('id', ['download_location', 'time_since_transfer']);
  // @ts-expect-error Deluge 1.x has no download_location
  v0.core.getTorrentStatus('id', ['download_location']);
  v0.core.getTorrentStatus('id', ['compact']);
  // @ts-expect-error Deluge 2.x has no compact
  v1.core.getTorrentStatus('id', ['compact']);
  // @ts-expect-error Only fields of both versions when the version is unknown
  unknownVersion.core.getTorrentStatus('id', ['download_location']);
  unknownVersion.core.getTorrentStatus('id', ['save_path']);

  // @ts-expect-error Typo
  v1.core.getTorrentStatus('id', ['nmae']);

  // diff makes every field optional
  const diff = v1.core.getTorrentStatus('id', ['name'], { diff: true });
  assertType<Equal<Unwrap<typeof diff>, { name?: string }>>();
  const noDiff = v1.core.getTorrentStatus('id', ['name'], { diff: false });
  assertType<Equal<Unwrap<typeof noDiff>, { name: string }>>();

  // Plugin fields
  const label = withLabel.core.getTorrentStatus('id', ['name', 'label']);
  assertType<Equal<Unwrap<typeof label>, { name: string; label?: string }>>();
  const labelAll = withLabel.core.getTorrentStatus('id', []);
  assertType<
    Equal<Unwrap<typeof labelAll>, Flat<TorrentStatusV1 & { label?: string }>>
  >();
  // @ts-expect-error label needs the Label plugin's fields
  v1.core.getTorrentStatus('id', ['label']);
  const custom = anyPlugin.core.getTorrentStatus('id', ['name', 'whatever']);
  assertType<
    Equal<Unwrap<typeof custom>, { name: string; whatever?: RencodableData }>
  >();

  // Keys can be a readonly array and promises
  const keys = ['name', 'ratio'] as const;
  const fromConst = v1.core.getTorrentStatus('id', Promise.resolve(keys));
  assertType<
    Equal<Unwrap<typeof fromConst>, { name: string; ratio: number }>
  >();

  // Filters
  v1.core.getTorrentsStatus({ id: ['a', 'b'], state: 'Moving' }, ['name']);
  v1.core.getTorrentsStatus({ state: ['Active', 'Seeding'], label: 'x' }, []);
  // @ts-expect-error Deluge 1.x has no Moving state
  v0.core.getTorrentsStatus({ state: 'Moving' }, ['name']);
  // @ts-expect-error Not a state
  v1.core.getTorrentsStatus({ state: 'Stopped' }, ['name']);

  // Fields that are only in Deluge 2.x
  // @ts-expect-error
  v0.core.getTorrentStatus('id', ['owner']);
  // @ts-expect-error
  v0.core.getTorrentStatus('id', ['pieces']);
  // @ts-expect-error
  v0.core.getTorrentStatus('id', ['sequential_download']);
  // @ts-expect-error
  v0.core.getTorrentStatus('id', ['last_seen_complete']);

  // isRPCError narrows to the status
  return async () => {
    const res = await picked.result;
    if (!isRPCError(res)) {
      const name: string | undefined = res['some-id']?.name;
      return name;
    }
  };
}

type Flat<T> = { [K in keyof T]: T[K] };

// Keys of `full_status` and `fns` in `Torrent.get_status`, deluge-1.3.15
type Deluge13Keys =
  | 'active_time'
  | 'all_time_download'
  | 'comment'
  | 'compact'
  | 'distributed_copies'
  | 'download_payload_rate'
  | 'eta'
  | 'file_priorities'
  | 'file_progress'
  | 'files'
  | 'hash'
  | 'is_auto_managed'
  | 'is_finished'
  | 'is_seed'
  | 'max_connections'
  | 'max_download_speed'
  | 'max_upload_slots'
  | 'max_upload_speed'
  | 'message'
  | 'move_completed'
  | 'move_completed_path'
  | 'move_on_completed'
  | 'move_on_completed_path'
  | 'name'
  | 'next_announce'
  | 'num_files'
  | 'num_peers'
  | 'num_pieces'
  | 'num_seeds'
  | 'paused'
  | 'peers'
  | 'piece_length'
  | 'prioritize_first_last'
  | 'private'
  | 'progress'
  | 'queue'
  | 'ratio'
  | 'remove_at_ratio'
  | 'save_path'
  | 'seed_rank'
  | 'seeding_time'
  | 'seeds_peers_ratio'
  | 'state'
  | 'stop_at_ratio'
  | 'stop_ratio'
  | 'time_added'
  | 'total_done'
  | 'total_payload_download'
  | 'total_payload_upload'
  | 'total_peers'
  | 'total_seeds'
  | 'total_size'
  | 'total_uploaded'
  | 'total_wanted'
  | 'tracker'
  | 'tracker_host'
  | 'tracker_status'
  | 'trackers'
  | 'upload_payload_rate';
// Keys of `Torrent.status_funcs`, deluge-2.0.0 to deluge-2.2.0
type Deluge2Keys =
  | 'active_time'
  | 'all_time_download'
  | 'auto_managed'
  | 'comment'
  | 'completed_time'
  | 'creator'
  | 'distributed_copies'
  | 'download_location'
  | 'download_payload_rate'
  | 'eta'
  | 'file_priorities'
  | 'file_progress'
  | 'files'
  | 'finished_time'
  | 'hash'
  | 'is_auto_managed'
  | 'is_finished'
  | 'is_seed'
  | 'last_seen_complete'
  | 'max_connections'
  | 'max_download_speed'
  | 'max_upload_slots'
  | 'max_upload_speed'
  | 'message'
  | 'move_completed'
  | 'move_completed_path'
  | 'move_on_completed'
  | 'move_on_completed_path'
  | 'name'
  | 'next_announce'
  | 'num_files'
  | 'num_peers'
  | 'num_pieces'
  | 'num_seeds'
  | 'orig_files'
  | 'owner'
  | 'paused'
  | 'peers'
  | 'piece_length'
  | 'pieces'
  | 'prioritize_first_last'
  | 'prioritize_first_last_pieces'
  | 'private'
  | 'progress'
  | 'queue'
  | 'ratio'
  | 'remove_at_ratio'
  | 'save_path'
  | 'seed_mode'
  | 'seed_rank'
  | 'seeding_time'
  | 'seeds_peers_ratio'
  | 'sequential_download'
  | 'shared'
  | 'state'
  | 'stop_at_ratio'
  | 'stop_ratio'
  | 'storage_mode'
  | 'super_seeding'
  | 'time_added'
  | 'time_since_download'
  | 'time_since_transfer'
  | 'time_since_upload'
  | 'total_done'
  | 'total_payload_download'
  | 'total_payload_upload'
  | 'total_peers'
  | 'total_remaining'
  | 'total_seeds'
  | 'total_size'
  | 'total_uploaded'
  | 'total_wanted'
  | 'tracker'
  | 'tracker_host'
  | 'tracker_status'
  | 'trackers'
  | 'upload_payload_rate';
assertType<Equal<keyof TorrentStatusV0, Deluge13Keys>>();
assertType<Equal<keyof TorrentStatusV1, Deluge2Keys>>();

test('torrent status types compile', () => {
  expect(typeof typeChecks).toBe('function');
});
