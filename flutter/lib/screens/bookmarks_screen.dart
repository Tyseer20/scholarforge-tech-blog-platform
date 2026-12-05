import 'package:flutter/material.dart';
import '../state/app_state.dart';
import 'detail_screen.dart';

class BookmarksScreen extends StatelessWidget {
  final AppState state;
  const BookmarksScreen({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    final saved = state.publications.where((p) => p.bookmarked).toList();
    if (state.user == null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.bookmark_border, size: 56, color: Color(0xFF1D4ED8)),
              const SizedBox(height: 12),
              const Text('Sign in to access Bookmarks', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: () => state.switchDemoAuthor('yusuf_systems'),
                child: const Text('Demo Sign In (Dr. Yusuf)'),
              ),
            ],
          ),
        ),
      );
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Saved Reading List (${saved.length})', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const SizedBox(height: 10),
        ...saved.map((p) => Card(
              child: ListTile(
                title: Text(p.title, style: const TextStyle(fontWeight: FontWeight.bold)),
                subtitle: Text('${p.kind.toUpperCase()} · ${p.readingTimeMin} min read'),
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => DetailScreen(state: state, publication: p)),
                ),
              ),
            )),
        if (saved.isEmpty) const Text('No bookmarks yet. Tap the bookmark icon on any article or paper.'),
      ],
    );
  }
}
