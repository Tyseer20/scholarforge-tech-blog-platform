import crypto from 'node:crypto';
import fs from 'node:fs';
import type { AuthorProfile, CommentItem, PublicationItem } from './types';

interface StoredAuthor extends AuthorProfile {
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface StoreState {
  authors: StoredAuthor[];
  publications: PublicationItem[];
  comments: CommentItem[];
  bookmarks: { userId: string; pubId: string }[];
  upvotes: { userId: string; pubId: string }[];
}

const STORE_FILE = '/tmp/scholarforge-store.json';
const JWT_SECRET = process.env.JWT_SECRET || 'scholarforge-web-secret-2026';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function signToken(user: { id: string; email: string; role: string }): string {
  const h = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const b = b64url(JSON.stringify({ sub: user.id, email: user.email, role: user.role, exp: Math.floor(Date.now() / 1000) + 604800 }));
  const s = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${h}.${b}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${h}.${b}.${s}`;
}

export function verifyToken(token: string): { sub: string } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, b, s] = parts;
  const expSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${h}.${b}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  if (s.length !== expSig.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expSig))) return null;
  try {
    const pad = b.length % 4;
    const decoded = JSON.parse(
      Buffer.from(b + (pad ? '='.repeat(4 - pad) : '').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
    );
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function createSeed(): StoreState {
  const now = new Date().toISOString();
  const pass = hashPassword('DemoPass123!');

  const a1: StoredAuthor = {
    id: 'auth-1',
    name: 'Dr. Yusuf Al-Khatib',
    email: 'yusuf@scholarforge.org',
    passwordHash: pass,
    handle: 'yusuf_systems',
    affiliation: 'ETH Distributed Systems Lab',
    role: 'researcher',
    bio: 'Principal Systems Researcher studying deterministic consensus, disaggregated memory, and verifiable ML inference.',
    expertise: ['Distributed Systems', 'Consensus', 'Rust', 'Formal Verification'],
    orcid: '0000-0002-1825-0097',
    avatarInitials: 'YK',
    createdAt: now,
  };
  const a2: StoredAuthor = {
    id: 'auth-2',
    name: 'Claire Moreau',
    email: 'claire@scholarforge.org',
    passwordHash: pass,
    handle: 'claire_infra',
    affiliation: 'Vortex Cloud Engineering',
    role: 'engineer',
    bio: 'Staff Infrastructure Engineer writing deep dives on PostgreSQL internals, eBPF observability, and tail-latency reduction.',
    expertise: ['PostgreSQL', 'eBPF', 'Linux Kernel', 'Observability'],
    orcid: null,
    avatarInitials: 'CM',
    createdAt: now,
  };
  const a3: StoredAuthor = {
    id: 'auth-3',
    name: 'Prof. Kenji Sato',
    email: 'kenji@scholarforge.org',
    passwordHash: pass,
    handle: 'kenji_ml',
    affiliation: 'Kyoto Foundation Model Institute',
    role: 'researcher',
    bio: 'Lead AI Scientist focusing on sparse attention architectures, KV-cache quantization, and edge inference.',
    expertise: ['AI & ML', 'Transformers', 'Quantization', 'CUDA'],
    orcid: '0000-0003-4410-8812',
    avatarInitials: 'KS',
    createdAt: now,
  };

  return {
    authors: [a1, a2, a3],
    publications: [
      {
        id: 'pub-paper-1',
        slug: 'deterministic-raft-disaggregated-nvme',
        kind: 'paper',
        authorId: a1.id,
        title: 'Deterministic Raft Consensus over Disaggregated NVMe-oF Fabrics',
        subtitle: 'Bounded tail-latency state machine replication under asymmetric network partitions',
        category: 'Research',
        tags: ['Distributed Systems', 'Consensus', 'NVMe-oF', 'Formal Methods'],
        coverImage: '/images/systems-architecture.jpg',
        readingTimeMin: 14,
        contentMarkdown:
          '## 1. Introduction\nModern cloud storage planes decouple compute replicas from NVMe-oF targets. We introduce Epoch-Fenced Log Segments (EFLS), cutting p99.9 commit latency from 142ms to 11.4ms with TLA+ safety proofs.',
        blocks: [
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
        ],
        abstract:
          'We present Epoch-Fenced Log Segments (EFLS), a deterministic Raft extension for disaggregated NVMe-over-Fabrics storage clusters. By pushing monotonic epoch fencing into the storage target controller, EFLS eliminates split-brain write amplification during asymmetric partitions and cuts p99.9 commit latency by 12.4x.',
        coAuthors: ['Dr. Yusuf Al-Khatib (ETH)', 'Dr. Maya Lindqvist (KTH)', 'Tariq Nasser (EPFL)'],
        venue: 'USENIX OSDI 2026 Preprint',
        publishedYear: 2026,
        doiOrArxiv: 'arXiv:2604.01892 · DOI:10.48550/arXiv.2604.01892',
        bibtex:
          '@inproceedings{alkhatib2026efls,\n  title={Deterministic Raft Consensus over Disaggregated NVMe-oF Fabrics},\n  author={Al-Khatib, Yusuf and Lindqvist, Maya and Nasser, Tariq},\n  booktitle={Proceedings of USENIX OSDI},\n  year={2026}\n}',
        references: [
          'Ongaro, D. & Ousterhout, J. (2014). In Search of an Understandable Consensus Algorithm.',
          'Klimovic, A. et al. (2017). Reflex: Remote Flash = Local Flash.',
          'Lamport, L. (2002). Specifying Systems: The TLA+ Language.',
        ],
        upvotesCount: 148,
        viewsCount: 3820,
        commentsCount: 2,
        isFeatured: true,
        createdAt: now,
        author: a1,
      },
      {
        id: 'pub-paper-2',
        slug: 'sub-4bit-kv-cache-quantization-long-context',
        kind: 'paper',
        authorId: a3.id,
        title: 'Asymmetric Sub-4-Bit KV-Cache Quantization for 1M-Token Context Windows',
        subtitle: 'Outlier-preserving channel grouping with negligible perplexity degradation',
        category: 'Research',
        tags: ['AI & ML', 'LLM Inference', 'Quantization', 'CUDA'],
        coverImage: '/images/research-lab.jpg',
        readingTimeMin: 11,
        contentMarkdown:
          '## 1. Motivation\nServing million-token context windows is HBM-bandwidth bound on the KV cache. We isolate the top 1.5% outlier channels in FP16 and pack remaining keys at 3-bit and values at 2-bit granularity.',
        blocks: [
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
        ],
        abstract:
          'Long-context transformer serving is bottlenecked by HBM bandwidth consumed by the Key-Value cache. We propose Asymmetric Sub-4-Bit KV Packing (ASKP), combining per-channel outlier isolation with fused Triton dequantization kernels to achieve 5.8x memory reduction at 512k context lengths.',
        coAuthors: ['Prof. Kenji Sato (Kyoto FMI)', 'Amina Benali (MILA)'],
        venue: 'ICML 2026 Workshop on Efficient Systems',
        publishedYear: 2026,
        doiOrArxiv: 'arXiv:2605.10411 · DOI:10.48550/arXiv.2605.10411',
        bibtex:
          '@article{sato2026askp,\n  title={Asymmetric Sub-4-Bit KV-Cache Quantization for 1M-Token Context Windows},\n  author={Sato, Kenji and Benali, Amina},\n  journal={ICML Efficient Systems},\n  year={2026}\n}',
        references: [
          'Kwon, W. et al. (2023). Efficient Memory Management for LLM Serving with PagedAttention.',
          'Hooper, C. et al. (2024). KVQuant: Towards 10 Million Context Length LLM Inference.',
        ],
        upvotesCount: 112,
        viewsCount: 2910,
        commentsCount: 0,
        isFeatured: true,
        createdAt: now,
        author: a3,
      },
      {
        id: 'pub-art-1',
        slug: 'zero-overhead-postgres-ebpf-tracing',
        kind: 'article',
        authorId: a2.id,
        title: 'Zero-Overhead PostgreSQL Query Latency Attribution with eBPF',
        subtitle: 'Tracing lock contention, page cache misses, and WAL fsync stalls in production without sidecars',
        category: 'Engineering',
        tags: ['PostgreSQL', 'eBPF', 'Observability', 'Backend'],
        coverImage: '/images/systems-architecture.jpg',
        readingTimeMin: 8,
        contentMarkdown:
          '## Why pg_stat_statements Is Not Enough\nAggregate timers hide micro-bursts caused by WAL flush stalls and LWLock contention. Attaching lightweight eBPF uprobes correlates user-space query execution directly with kernel I/O wait queues.',
        blocks: [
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
        ],
        abstract: null,
        coAuthors: [],
        venue: 'ScholarForge Engineering Editorial',
        publishedYear: 2026,
        doiOrArxiv: null,
        bibtex: null,
        references: [],
        upvotesCount: 94,
        viewsCount: 2450,
        commentsCount: 1,
        isFeatured: true,
        createdAt: now,
        author: a2,
      },
      {
        id: 'pub-art-2',
        slug: 'designing-offline-first-flutter-sync-engines',
        kind: 'article',
        authorId: a2.id,
        title: 'Designing Deterministic Offline-First Sync Engines in Flutter',
        subtitle: 'Conflict-free replicated logs, optimistic UI mutations, and idempotent REST reconciliation',
        category: 'Engineering',
        tags: ['Flutter', 'Mobile Architecture', 'Offline-First', 'REST APIs'],
        coverImage: '/images/research-lab.jpg',
        readingTimeMin: 7,
        contentMarkdown:
          '## Outbox Queues + Hybrid Logical Clocks\nEvery local write appends to an atomic SQLite outbox table tagged with an idempotency key so background workers reconcile cleanly.',
        blocks: [
          { type: 'heading', text: 'Outbox Queues for Reliable Mobile Writes' },
          {
            type: 'paragraph',
            text: 'Separating optimistic local state from an ordered mutation outbox prevents race conditions across flaky mobile networks.',
          },
        ],
        abstract: null,
        coAuthors: [],
        venue: 'Mobile Architecture Dispatch',
        publishedYear: 2026,
        doiOrArxiv: null,
        bibtex: null,
        references: [],
        upvotesCount: 67,
        viewsCount: 1810,
        commentsCount: 0,
        isFeatured: false,
        createdAt: now,
        author: a2,
      },
      {
        id: 'pub-disc-1',
        slug: 'rust-vs-zig-new-systems-research-artifact',
        kind: 'discussion',
        authorId: a1.id,
        title: 'RFC Discussion: Rust vs. Zig for Reproducible Systems Research Artifacts in 2026',
        subtitle: 'Where does toolchain ergonomics vs. explicit allocator control win for OSDI/SOSP artifact evaluation?',
        category: 'Systems',
        tags: ['Rust', 'Systems', 'Research Artifacts', 'Community'],
        coverImage: '/images/tech-community.jpg',
        readingTimeMin: 4,
        contentMarkdown:
          'We are standardizing our lab artifact evaluation templates for upcoming systems conferences. Share your experience with Cargo reproducibility vs. Zig build.zig.',
        blocks: [
          {
            type: 'paragraph',
            text: 'We are standardizing our lab artifact evaluation starter templates. Share your experience with Cargo reproducibility vs. Zig cross-compilation in Dockerized AE environments.',
          },
        ],
        abstract: null,
        coAuthors: [],
        venue: 'Systems Community Thread',
        publishedYear: 2026,
        doiOrArxiv: null,
        bibtex: null,
        references: [],
        upvotesCount: 53,
        viewsCount: 1120,
        commentsCount: 1,
        isFeatured: false,
        createdAt: now,
        author: a1,
      },
    ],
    comments: [
      {
        id: 'cmt-1',
        publicationId: 'pub-paper-1',
        authorId: a2.id,
        parentId: null,
        body: 'The hardware epoch fencing mechanism at the NVMe namespace controller is super clean. Did you measure recovery time when a storage target reboots mid-epoch?',
        upvotesCount: 18,
        createdAt: now,
        authorName: a2.name,
        authorHandle: a2.handle,
        authorAffiliation: a2.affiliation,
        authorInitials: a2.avatarInitials,
      },
      {
        id: 'cmt-2',
        publicationId: 'pub-paper-1',
        authorId: a1.id,
        parentId: 'cmt-1',
        body: 'Great question! On target reboot, the controller persists the highest fenced epoch in controller-side NVRAM, so recovery completes in ~4.2ms before accepting new AppendEntries.',
        upvotesCount: 14,
        createdAt: now,
        authorName: a1.name,
        authorHandle: a1.handle,
        authorAffiliation: a1.affiliation,
        authorInitials: a1.avatarInitials,
      },
      {
        id: 'cmt-3',
        publicationId: 'pub-art-1',
        authorId: a3.id,
        parentId: null,
        body: 'Pairing LWLockAcquire uprobes with kernel I/O wait queues solved a mysterious checkpoint spike we chased for weeks.',
        upvotesCount: 11,
        createdAt: now,
        authorName: a3.name,
        authorHandle: a3.handle,
        authorAffiliation: a3.affiliation,
        authorInitials: a3.avatarInitials,
      },
      {
        id: 'cmt-4',
        publicationId: 'pub-disc-1',
        authorId: a2.id,
        parentId: null,
        body: 'Cargo + nix/rust-toolchain.toml gives deterministic builds for AE reviewers, while Zig shines when wrapping legacy C kernel headers.',
        upvotesCount: 22,
        createdAt: now,
        authorName: a2.name,
        authorHandle: a2.handle,
        authorAffiliation: a2.affiliation,
        authorInitials: a2.avatarInitials,
      },
    ],
    bookmarks: [
      { userId: a1.id, pubId: 'pub-paper-2' },
      { userId: a1.id, pubId: 'pub-art-1' },
    ],
    upvotes: [],
  };
}

let memoryStore: StoreState | null = null;

export function readStore(): StoreState {
  try {
    if (fs.existsSync(STORE_FILE)) {
      return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as StoreState;
    }
  } catch {
    // ignore
  }
  if (!memoryStore) {
    memoryStore = createSeed();
    writeStore(memoryStore);
  }
  return memoryStore;
}

export function writeStore(state: StoreState): void {
  memoryStore = state;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(state), 'utf8');
  } catch {
    // ignore
  }
}

export function sanitizeAuthor(a: StoredAuthor): AuthorProfile {
  const { passwordHash: _, ...rest } = a;
  return rest;
}

export function hashNewPassword(password: string): string {
  return hashPassword(password);
}

export function getAuthAuthor(authHeader: string | null): AuthorProfile | null {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const payload = verifyToken(authHeader.slice(7).trim());
  if (!payload) return null;
  const store = readStore();
  const found = store.authors.find((a) => a.id === payload.sub);
  return found ? sanitizeAuthor(found) : null;
}
