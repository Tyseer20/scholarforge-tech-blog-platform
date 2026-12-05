import { db } from './db';
import { hashPassword } from './auth';

export function ensureSeeded(force = false) {
  const count = (db.prepare('SELECT COUNT(*) as cnt FROM authors').get() as { cnt: number }).cnt;
  if (count > 0 && !force) return;

  if (force) {
    db.exec(`
      DELETE FROM bookmarks;
      DELETE FROM reactions;
      DELETE FROM comments;
      DELETE FROM publications;
      DELETE FROM authors;
    `);
  }

  const now = new Date().toISOString();
  const pass = hashPassword('DemoPass123!');

  const insertAuthor = db.prepare(`
    INSERT INTO authors (id, name, email, password_hash, handle, affiliation, role, bio, expertise_json, orcid, avatar_initials, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertAuthor.run(
    'auth-1',
    'Dr. Yusuf Al-Khatib',
    'yusuf@scholarforge.org',
    pass,
    'yusuf_systems',
    'ETH Distributed Systems Lab',
    'researcher',
    'Principal Systems Researcher studying deterministic consensus, disaggregated memory, and verifiable ML inference.',
    JSON.stringify(['Distributed Systems', 'Consensus', 'Rust', 'Formal Verification']),
    '0000-0002-1825-0097',
    'YK',
    now
  );

  insertAuthor.run(
    'auth-2',
    'Claire Moreau',
    'claire@scholarforge.org',
    pass,
    'claire_infra',
    'Vortex Cloud Engineering',
    'engineer',
    'Staff Infrastructure Engineer writing deep dives on PostgreSQL internals, eBPF observability, and tail-latency reduction.',
    JSON.stringify(['PostgreSQL', 'eBPF', 'Linux Kernel', 'Observability']),
    null,
    'CM',
    now
  );

  insertAuthor.run(
    'auth-3',
    'Prof. Kenji Sato',
    'kenji@scholarforge.org',
    pass,
    'kenji_ml',
    'Kyoto Foundation Model Institute',
    'researcher',
    'Lead AI Scientist focusing on sparse attention architectures, KV-cache quantization, and edge inference.',
    JSON.stringify(['AI & ML', 'Transformers', 'Quantization', 'CUDA']),
    '0000-0003-4410-8812',
    'KS',
    now
  );

  const insertPub = db.prepare(`
    INSERT INTO publications (
      id, slug, kind, author_id, title, subtitle, category, tags_json, cover_image,
      reading_time_min, content_markdown, blocks_json, abstract, co_authors_json,
      venue, published_year, doi_or_arxiv, bibtex, references_json,
      upvotes_count, views_count, is_featured, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
  `);

  // 1. Formal Research Paper
  insertPub.run(
    'pub-paper-1',
    'deterministic-raft-disaggregated-nvme',
    'paper',
    'auth-1',
    'Deterministic Raft Consensus over Disaggregated NVMe-oF Fabrics',
    'Bounded tail-latency state machine replication under asymmetric network partitions',
    'Research',
    JSON.stringify(['Distributed Systems', 'Consensus', 'NVMe-oF', 'Formal Methods']),
    '/images/systems-architecture.jpg',
    14,
    `## 1. Introduction\nModern cloud storage planes increasingly decouple compute replicas from NVMe-oF storage targets. Classic Raft implementations assume local POSIX fsync semantics, causing cascading leader stalls when fabric links experience asymmetric jitter.\n\n## 2. Lease-Bounded Deterministic Append\nWe introduce Epoch-Fenced Log Segments (EFLS), where each AppendEntries RPC carries a monotonically verified hardware epoch token. Stale leaders are fenced in hardware at the NVMe namespace controller before committing conflicting entries.\n\n\`\`\`rust\npub struct EpochWrite {\n    pub term: u64,\n    pub epoch_fence: u64,\n    pub payload_crc32: u32,\n}\n\`\`\`\n\n## 3. Evaluation & Findings\nAcross a 5-node cluster under 15ms injected asymmetric packet delay, p99.9 commit latency drops from 142ms to 11.4ms with zero safety violations verified in TLA+.`,
    JSON.stringify([
      { type: 'heading', text: '1. Introduction & Problem Statement' },
      {
        type: 'paragraph',
        text: 'Disaggregated NVMe-oF fabrics separate consensus compute from durable flash targets. Traditional Raft assumes local fsync failure domains, leading to tail-latency amplification under asymmetric link degradation.',
      },
      { type: 'heading', text: '2. Epoch-Fenced Log Segments (EFLS)' },
      {
        type: 'code',
        language: 'rust',
        text: 'pub struct EpochWrite {\n    pub term: u64,\n    pub epoch_fence: u64,\n    pub payload_crc32: u32,\n}',
      },
      {
        type: 'callout',
        text: 'Key Result: p99.9 commit latency improves 12.4x (142ms -> 11.4ms) with TLA+ model-checked linearizability.',
      },
    ]),
    'We present Epoch-Fenced Log Segments (EFLS), a deterministic Raft extension for disaggregated NVMe-over-Fabrics storage clusters. By pushing monotonic epoch fencing into the storage target controller, EFLS eliminates split-brain write amplification during asymmetric partitions and cuts p99.9 commit latency by 12.4x.',
    JSON.stringify(['Dr. Yusuf Al-Khatib (ETH)', 'Dr. Maya Lindqvist (KTH)', 'Tariq Nasser (EPFL)']),
    'USENIX OSDI 2026 Preprint',
    2026,
    'arXiv:2604.01892 · DOI:10.48550/arXiv.2604.01892',
    '@inproceedings{alkhatib2026efls,\n  title={Deterministic Raft Consensus over Disaggregated NVMe-oF Fabrics},\n  author={Al-Khatib, Yusuf and Lindqvist, Maya and Nasser, Tariq},\n  booktitle={Proceedings of USENIX OSDI},\n  year={2026}\n}',
    JSON.stringify([
      'Ongaro, D. & Ousterhout, J. (2014). In Search of an Understandable Consensus Algorithm.',
      'Klimovic, A. et al. (2017). Reflex: Remote Flash = Local Flash.',
      'Lamport, L. (2002). Specifying Systems: The TLA+ Language.',
    ]),
    148,
    3820,
    1,
    now,
    now
  );

  // 2. Formal Research Paper 2
  insertPub.run(
    'pub-paper-2',
    'sub-4bit-kv-cache-quantization-long-context',
    'paper',
    'auth-3',
    'Asymmetric Sub-4-Bit KV-Cache Quantization for 1M-Token Context Windows',
    'Outlier-preserving channel grouping with negligible perplexity degradation',
    'Research',
    JSON.stringify(['AI & ML', 'LLM Inference', 'Quantization', 'CUDA']),
    '/images/research-lab.jpg',
    11,
    `## 1. Motivation\nServing million-token context windows is memory-bandwidth bound on the key-value (KV) cache rather than compute bound on attention FLOPs.\n\n## 2. Outlier-Isolated Mixed-Precision Packing\nWe isolate the top 1.5% activation channels in FP16 while packing remaining keys at 3-bit and values at 2-bit granularity per attention head.\n\n\`\`\`python\ndef pack_kv_tile(k_tensor, bits=3):\n    scale = k_tensor.abs().amax(dim=-1, keepdim=True) / ((1 << (bits - 1)) - 1)\n    return torch.round(k_tensor / scale).clamp(-4, 3), scale\n\`\`\`\n\n## 3. Benchmarks\nOn LongBench and Needle-in-a-Haystack at 512k tokens, memory footprint shrinks by 5.8x while retaining 99.3% of FP16 retrieval accuracy.`,
    JSON.stringify([
      { type: 'heading', text: '1. Memory Wall in Long-Context Decoding' },
      {
        type: 'paragraph',
        text: 'At 512k–1M tokens, KV-cache footprint exceeds model weights by 6x–14x on modern GPUs, saturating HBM bandwidth.',
      },
      { type: 'heading', text: '2. Mixed-Precision Kernel Design' },
      {
        type: 'code',
        language: 'python',
        text: 'def pack_kv_tile(k_tensor, bits=3):\n    scale = k_tensor.abs().amax(dim=-1, keepdim=True) / ((1 << (bits - 1)) - 1)\n    return torch.round(k_tensor / scale).clamp(-4, 3), scale',
      },
      {
        type: 'callout',
        text: 'Benchmark: 5.8x KV-cache compression with 99.3% FP16 Needle-in-a-Haystack accuracy.',
      },
    ]),
    'Long-context transformer serving is bottlenecked by HBM bandwidth consumed by the Key-Value cache. We propose Asymmetric Sub-4-Bit KV Packing (ASKP), combining per-channel outlier isolation with fused Triton dequantization kernels to achieve 5.8x memory reduction at 512k context lengths.',
    JSON.stringify(['Prof. Kenji Sato (Kyoto FMI)', 'Amina Benali (MILA)']),
    'ICML 2026 Workshop on Efficient Systems',
    2026,
    'arXiv:2605.10411 · DOI:10.48550/arXiv.2605.10411',
    '@article{sato2026askp,\n  title={Asymmetric Sub-4-Bit KV-Cache Quantization for 1M-Token Context Windows},\n  author={Sato, Kenji and Benali, Amina},\n  journal={ICML Efficient Systems},\n  year={2026}\n}',
    JSON.stringify([
      'Kwon, W. et al. (2023). Efficient Memory Management for LLM Serving with PagedAttention.',
      'Hooper, C. et al. (2024). KVQuant: Towards 10 Million Context Length LLM Inference.',
    ]),
    112,
    2910,
    1,
    now,
    now
  );

  // 3. Engineering Editorial Article
  insertPub.run(
    'pub-art-1',
    'zero-overhead-postgres-ebpf-tracing',
    'article',
    'auth-2',
    'Zero-Overhead PostgreSQL Query Latency Attribution with eBPF',
    'Tracing lock contention, page cache misses, and WAL fsync stalls in production without sidecars',
    'Engineering',
    JSON.stringify(['PostgreSQL', 'eBPF', 'Observability', 'Backend']),
    '/images/systems-architecture.jpg',
    8,
    `## Why pg_stat_statements Isn't Enough\nAggregate query timers tell you *which* SQL digest slowed down, not *why* a specific 400ms spike happened at 09:42 UTC.\n\n## Attaching uprobes to Postgres Lock Acquisition\nBy attaching lightweight eBPF uprobes to \`LWLockAcquire\` and kernel kprobes to \`ext4_sync_file\`, we correlate user-space query execution directly with kernel I/O wait queues.\n\n\`\`\`sql\n-- Pair eBPF correlation IDs with active backend PIDs\nSELECT pid, wait_event_type, wait_event, state\nFROM pg_stat_activity\nWHERE state <> 'idle';\n\`\`\`\n\n## Lessons from 18 Months in Production\nRing-buffer sampling keeps CPU overhead under 0.7% even at 45,000 TPS.`,
    JSON.stringify([
      { type: 'heading', text: 'Why Aggregate Timers Hide Tail Contention' },
      {
        type: 'paragraph',
        text: 'pg_stat_statements excels at mean and total query duration, but hides micro-bursts caused by WAL flush stalls and LWLock contention.',
      },
      { type: 'heading', text: 'Correlating Kernel I/O with Postgres PIDs' },
      {
        type: 'code',
        language: 'sql',
        text: "SELECT pid, wait_event_type, wait_event, state\nFROM pg_stat_activity\nWHERE state <> 'idle';",
      },
    ]),
    null,
    JSON.stringify([]),
    'ScholarForge Engineering Editorial',
    2026,
    null,
    null,
    JSON.stringify([]),
    94,
    2450,
    1,
    now,
    now
  );

  // 4. Engineering Editorial Article 2
  insertPub.run(
    'pub-art-2',
    'designing-offline-first-flutter-sync-engines',
    'article',
    'auth-2',
    'Designing Deterministic Offline-First Sync Engines in Flutter',
    'Conflict-free replicated logs, optimistic UI mutations, and idempotent REST reconciliation',
    'Engineering',
    JSON.stringify(['Flutter', 'Mobile Architecture', 'Offline-First', 'REST APIs']),
    '/images/research-lab.jpg',
    7,
    `## The Myth of "Just Cache the JSON"\nMobile apps used in transit or field environments fail silently when offline caching ignores mutation ordering.\n\n## Outbox Queues + Hybrid Logical Clocks\nEvery local write appends to an atomic SQLite outbox table tagged with an idempotency key. Background workers drain the queue with exponential backoff.`,
    JSON.stringify([
      { type: 'heading', text: 'Outbox Queues for Reliable Mobile Writes' },
      {
        type: 'paragraph',
        text: 'Separating optimistic local state from an ordered mutation outbox prevents race conditions across flaky mobile networks.',
      },
    ]),
    null,
    JSON.stringify([]),
    'Mobile Architecture Dispatch',
    2026,
    null,
    null,
    JSON.stringify([]),
    67,
    1810,
    0,
    now,
    now
  );

  // 5. Community Discussion Thread
  insertPub.run(
    'pub-disc-1',
    'rust-vs-zig-new-systems-research-artifact',
    'discussion',
    'auth-1',
    'RFC Discussion: Rust vs. Zig for Reproducible Systems Research Artifacts in 2026',
    'Where does toolchain ergonomics vs. explicit allocator control win for OSDI/SOSP artifact evaluation?',
    'Systems',
    JSON.stringify(['Rust', 'Systems', 'Research Artifacts', 'Community']),
    '/images/tech-community.jpg',
    4,
    `We are standardizing our lab's artifact evaluation starter templates for upcoming systems conferences. For evaluators spinning up reproducible benchmarks in containers, do you prefer Cargo workspaces with pinned toolchains or Zig's cross-compilation build.zig?`,
    JSON.stringify([
      {
        type: 'paragraph',
        text: "We are standardizing our lab's artifact evaluation starter templates. Share your experience with Cargo reproducibility vs. Zig cross-compilation in Dockerized AE environments.",
      },
    ]),
    null,
    JSON.stringify([]),
    'Systems Community Thread',
    2026,
    null,
    null,
    JSON.stringify([]),
    53,
    1120,
    0,
    now,
    now
  );

  const insertComment = db.prepare(`
    INSERT INTO comments (id, publication_id, author_id, parent_id, body, upvotes_count, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertComment.run(
    'cmt-1',
    'pub-paper-1',
    'auth-2',
    null,
    'The hardware epoch fencing mechanism at the NVMe namespace controller is super clean. Did you measure recovery time when a storage target reboots mid-epoch?',
    18,
    now
  );
  insertComment.run(
    'cmt-2',
    'pub-paper-1',
    'auth-1',
    'cmt-1',
    'Great question! On target reboot, the controller persists the highest fenced epoch in controller-side NVRAM, so recovery completes in ~4.2ms before accepting new AppendEntries.',
    14,
    now
  );
  insertComment.run(
    'cmt-3',
    'pub-art-1',
    'auth-3',
    null,
    'Pairing LWLockAcquire uprobes with kernel I/O wait queues solved a mysterious checkpoint spike we chased for weeks.',
    11,
    now
  );
  insertComment.run(
    'cmt-4',
    'pub-disc-1',
    'auth-2',
    null,
    'Cargo + nix/rust-toolchain.toml gives deterministic builds for AE reviewers, while Zig shines when wrapping legacy C kernel headers.',
    22,
    now
  );

  db.prepare('INSERT INTO bookmarks (user_id, publication_id, created_at) VALUES (?, ?, ?)').run(
    'auth-1',
    'pub-paper-2',
    now
  );
  db.prepare('INSERT INTO bookmarks (user_id, publication_id, created_at) VALUES (?, ?, ?)').run(
    'auth-1',
    'pub-art-1',
    now
  );
}

if (require.main === module) {
  ensureSeeded(true);
  console.log('ScholarForge database seeded successfully.');
}
