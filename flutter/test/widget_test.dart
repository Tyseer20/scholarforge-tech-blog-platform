import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scholarforge_mobile/main.dart';
import 'package:scholarforge_mobile/models/models.dart';
import 'package:scholarforge_mobile/state/app_state.dart';

void main() {
  testWidgets('ScholarForge shell renders feeds and seeded research paper', (WidgetTester tester) async {
    final state = AppState();
    state.publications = [
      PublicationItem(
        id: 'pub-1',
        slug: 'deterministic-raft',
        kind: 'paper',
        title: 'Deterministic Raft over Disaggregated NVMe',
        subtitle: 'Bounded tail-latency consensus',
        category: 'Research',
        tags: const ['Consensus', 'Systems'],
        readingTimeMin: 12,
        contentMarkdown: 'Paper body',
        abstractText: 'Epoch-fenced log segments cut p99.9 latency.',
        coAuthors: const ['Dr. Yusuf Al-Khatib'],
        venue: 'OSDI 2026',
        doiOrArxiv: 'arXiv:2604.01892',
        bibtex: '@inproceedings{test}',
        references: const ['Raft 2014'],
        upvotesCount: 148,
        commentsCount: 2,
        bookmarked: false,
        upvoted: false,
        author: const AuthorProfile(
          id: 'auth-1',
          name: 'Dr. Yusuf Al-Khatib',
          handle: 'yusuf_systems',
          affiliation: 'ETH Lab',
          role: 'researcher',
          avatarInitials: 'YK',
        ),
      ),
    ];

    await tester.pumpWidget(
      MaterialApp(home: ScholarForgeShell(injectedState: state, autoLoad: false)),
    );

    expect(find.text('ScholarForge'), findsOneWidget);
    expect(find.text('Deterministic Raft over Disaggregated NVMe'), findsOneWidget);
    expect(find.text('Papers'), findsOneWidget);
    expect(find.text('Community'), findsOneWidget);
    expect(find.text('Bookmarks'), findsOneWidget);
  });
}
